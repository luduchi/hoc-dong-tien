"""Lấy số liệu cho app Theo dõi dòng tiền, ghi vào theo-doi/data/flow.json.

Nguồn nào lỗi thì giữ số cũ và ghi tên vào "errors". Chỉ dùng thư viện chuẩn.
Đơn vị: tỷ USD hoặc %. Lần đầu tải từ 1/6/2022, các lần sau tải 90 ngày gần nhất.
"""
import csv, io, json, sys, urllib.parse
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from fetch_data import get, NYFED  # dùng chung hàm tải có thử lại

PATH = Path(__file__).resolve().parent.parent / "theo-doi" / "data" / "flow.json"
FIRST = "2022-06-01"
FISCAL = "https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/dts/"
TODAY = datetime.now(timezone.utc).strftime("%Y-%m-%d")


def fred(series, scale=1.0):
    def run(start):
        rows = list(csv.reader(io.StringIO(get(f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={series}&cosd={start}"))))[1:]
        return [[r[0], round(float(r[1]) * scale, 3)] for r in rows if len(r) > 1 and r[1] not in ("", ".")]
    return run


def rate(kind, name, field="percentRate"):
    def run(start):
        d = json.loads(get(f"{NYFED}/rates/{kind}/{name}/search.json?startDate={start}&endDate={TODAY}"))
        return [[r["effectiveDate"], float(r[field])] for r in d["refRates"] if r.get(field) not in (None, "NA", "")]
    return run


def rrp_recent(start):
    d = json.loads(get(f"{NYFED}/rp/reverserepo/all/results/last/30.json"))
    out = {}
    for op in d["repo"]["operations"]:
        out[op["operationDate"]] = out.get(op["operationDate"], 0) + float(op["totalAmtAccepted"]) / 1e9
    return [[k, round(v, 3)] for k, v in out.items()]


def fiscal(table, start, extra=""):
    out, page = [], 1
    while True:
        q = urllib.parse.urlencode({"filter": f"record_date:gte:{start}{extra}", "page[size]": 10000, "page[number]": page})
        d = json.loads(get(FISCAL + table + "?" + q))
        out += d["data"]
        if page >= d["meta"]["total-pages"]:
            return out
        page += 1


def tga(start):
    return [[r["record_date"], round(float(r["open_today_bal"]) / 1000, 1)] for r in fiscal("operating_cash_balance", start)
            if "TGA" in r["account_type"] and "Closing Balance" in r["account_type"]]


_debt = {}


def net_issue(bills):
    """Phát hành trừ đáo hạn mỗi ngày, chỉ tính chứng khoán bán ra thị trường."""
    def run(start):
        if start not in _debt:
            _debt[start] = fiscal("public_debt_transactions", start, ",security_market:eq:Marketable")
        out = {}
        for r in _debt[start]:
            if r["transaction_type"] not in ("Issues", "Redemptions") or r["transaction_today_amt"] in ("null", None):
                continue
            sign = 1 if r["transaction_type"] == "Issues" else -1
            out.setdefault(r["record_date"], 0)
            if (r["security_type"] == "Bills") == bills:
                out[r["record_date"]] += sign * float(r["transaction_today_amt"]) / 1000
        return [[k, round(v, 3)] for k, v in sorted(out.items())]
    return run


def bill(start):
    out = []
    for y in range(int(start[:4]), int(TODAY[:4]) + 1):
        text = get("https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/"
                   f"{y}/all?type=daily_treasury_bill_rates&field_tdr_date_value={y}&page&_format=csv")
        for r in csv.DictReader(io.StringIO(text)):
            m, d, yy = r["Date"].split("/")
            if f"{yy}-{m}-{d}" >= start and r["4 WEEKS BANK DISCOUNT"]:
                out.append([f"{yy}-{m}-{d}", float(r["4 WEEKS BANK DISCOUNT"])])
    return out


def dealer(start):
    d = json.loads(get(f"{NYFED}/pd/get/PDPOSGST-TOT.json"))
    return [[r["asofdate"], round(float(r["value"]) / 1000, 3)] for r in d["pd"]["timeseries"]
            if r["asofdate"] >= start and r["value"] not in ("*", "", None)]


def ofr(name):
    def run(start):
        d = json.loads(get(f"https://data.financialresearch.gov/v1/series/timeseries?mnemonic={name}&start_date={start}"))
        return [[a, round(float(b) / 1e9, 3)] for a, b in d if b is not None]
    return run


SOURCES = {
    # Số ngày thứ Tư, báo cáo H.4.1 (triệu USD đổi ra tỷ)
    "total": [fred("WALCL", .001)],
    "res_w": [fred("WRBWFRBL", .001)],
    "tga_w": [fred("WDTGAL", .001)],
    "rrp_w": [fred("WLRRAOL", .001)],
    "for_w": [fred("WLRRAFOIAL", .001)],
    "cash_w": [fred("WLFN", .001)],
    "ust_w": [fred("TREAST", .001)],
    "bills_w": [fred("WSHOBL", .001)],
    "mbs_w": [fred("WSHOMCB", .001)],
    # Theo ngày
    "rrp": [fred("RRPONTSYD"), rrp_recent],
    "srf": [fred("RPTTLD"), fred("RPONTSYD")],
    "tga": [tga],
    "net_bill": [net_issue(True)],
    "net_coupon": [net_issue(False)],
    # Lãi suất, %
    "tgcr": [rate("secured", "tgcr"), fred("TGCRRATE")],
    "bgcr": [rate("secured", "bgcr"), fred("BGCRRATE")],
    "sofr": [rate("secured", "sofr"), fred("SOFR")],
    "sofr99": [rate("secured", "sofr", "percentPercentile99"), fred("SOFR99")],
    "effr": [rate("unsecured", "effr"), fred("EFFR")],
    "bill4w": [bill, fred("DTB4WK")],
    "onrrp": [fred("RRPONTSYAWARD")],
    "iorb": [fred("IORB")],
    "ceiling": [fred("DFEDTARU")],
    # Tần suất thưa
    "dealer": [dealer],
    "mmf_total": [ofr("MMF-MMF_TOT-M")],
    "mmf_repo": [ofr("MMF-MMF_RP_TOT-M")],
    "mmf_fed": [ofr("MMF-MMF_RP_wFR-M")],
    "mmf_ust": [ofr("MMF-MMF_T_TOT-M")],
    "mmf_agency": [ofr("MMF-MMF_AG_TOT-M")],
    "mmf_bank": [ofr("MMF-MMF_BRA_TOT-M")],
    "mmf_other": [ofr("MMF-MMF_OA_TOT-M")],
}
STEPS = ("onrrp", "iorb", "ceiling")


def main():
    store = json.loads(PATH.read_text()) if PATH.exists() else {"series": {}}
    errors, recent = [], (datetime.now(timezone.utc) - timedelta(days=90)).strftime("%Y-%m-%d")
    for name, options in SOURCES.items():
        old = store["series"].get(name, [])
        start = recent if old else FIRST
        for i, option in enumerate(options):
            try:
                rows = option(start)
                if not rows and start == FIRST:
                    raise ValueError("không có dòng nào")
                merged = {d: v for d, v in old}
                merged.update({d: v for d, v in rows})
                out = [[d, merged[d]] for d in sorted(merged) if d <= TODAY]
                if name in STEPS:  # chỉ giữ ngày đổi mức
                    out = [r for k, r in enumerate(out) if k == 0 or out[k - 1][1] != r[1]]
                store["series"][name] = out
                print(f"{name}: {len(out)} dòng, {out[0]} … {out[-1]}")
                break
            except Exception as e:
                print(f"{name}: lỗi {type(e).__name__}: {e}")
        else:
            errors.append(name)
    # RRP: bổ sung số mới nhất từ New York Fed nếu FRED chậm
    try:
        m = dict(map(tuple, store["series"].get("rrp", [])))
        for d, v in rrp_recent(recent):
            m.setdefault(d, v)
        store["series"]["rrp"] = [[d, m[d]] for d in sorted(m)]
    except Exception as e:
        print("rrp bổ sung: lỗi", e)
    store["errors"] = errors
    store["checked"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    body = ",\n".join(f'"{k}":{json.dumps(v, separators=(",", ":"))}' for k, v in store["series"].items())
    PATH.parent.mkdir(parents=True, exist_ok=True)
    PATH.write_text(f'{{"checked":"{store["checked"]}","errors":{json.dumps(errors)},"series":{{\n{body}\n}}}}\n')
    print("Nguồn lỗi:", errors or "không có")


if __name__ == "__main__":
    main()
