"""Lấy số liệu công khai và gộp vào data/market.json.

Nguồn nào lỗi thì giữ nguyên số cũ và ghi tên vào "errors".
Chỉ dùng thư viện chuẩn của Python.
"""
import csv, io, json, sys, time, urllib.parse, urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

PATH = Path(__file__).resolve().parent.parent / "data" / "market.json"
KEEP = 400
STEPS = ("onrrp", "iorb", "ceiling")
NYFED = "https://markets.newyorkfed.org/api"
START = (datetime.now(timezone.utc) - timedelta(days=75)).strftime("%Y-%m-%d")


def get(url):
    err = None
    for attempt in range(3):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "hoc-dong-tien/1.0 (+https://github.com/luduchi/hoc-dong-tien)"})
            with urllib.request.urlopen(req, timeout=20) as r:
                return r.read().decode("utf-8-sig")
        except Exception as e:
            err = e
            time.sleep(3 * (attempt + 1))
    raise err


def fred(series, scale=1.0):
    text = get(f"https://fred.stlouisfed.org/graph/fredgraph.csv?id={series}&cosd={START}")
    rows = list(csv.reader(io.StringIO(text)))[1:]
    return [[r[0], round(float(r[1]) * scale, 3)] for r in rows if len(r) > 1 and r[1] not in ("", ".")]


def nyfed_rate(name):
    data = json.loads(get(f"{NYFED}/rates/secured/{name}/last/45.json"))
    return [[r["effectiveDate"], float(r["percentRate"])] for r in data["refRates"]]


def nyfed_rrp():
    data = json.loads(get(f"{NYFED}/rp/reverserepo/all/results/last/45.json"))
    out = {}
    for op in data["repo"]["operations"]:
        day = op["operationDate"]
        out[day] = out.get(day, 0) + float(op["totalAmtAccepted"]) / 1e9
    return [[k, round(v, 3)] for k, v in out.items()]


def onrrp_rate():
    data = json.loads(get(f"{NYFED}/rp/reverserepo/all/results/last/45.json"))
    return sorted([op["operationDate"], float(d["percentOfferingRate"])]
                  for op in data["repo"]["operations"] for d in op["details"] if d.get("percentOfferingRate"))


def target_top():
    data = json.loads(get(f"{NYFED}/rates/unsecured/effr/last/45.json"))
    return [[r["effectiveDate"], float(r["targetRateTo"])] for r in data["refRates"]]


def treasury_bill():
    year = datetime.now(timezone.utc).year
    out = []
    for y in (year - 1, year):
        text = get("https://home.treasury.gov/resource-center/data-chart-center/interest-rates/daily-treasury-rates.csv/"
                   f"{y}/all?type=daily_treasury_bill_rates&field_tdr_date_value={y}&page&_format=csv")
        for r in csv.DictReader(io.StringIO(text)):
            m, d, yy = r["Date"].split("/")
            day = f"{yy}-{m}-{d}"
            if day >= START and r["4 WEEKS BANK DISCOUNT"]:
                out.append([day, float(r["4 WEEKS BANK DISCOUNT"])])
    return out


def tga():
    query = urllib.parse.urlencode({"filter": f"record_date:gte:{START}", "page[size]": 1000})
    data = json.loads(get(
        "https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v1/accounting/dts/operating_cash_balance?" + query))
    return [[r["record_date"], round(float(r["open_today_bal"]) / 1000, 1)]
            for r in data["data"] if "Closing Balance" in r["account_type"]]


def reserves():
    rows = fred("WRESBAL")
    return [[d, round(v / 1000 if v > 20000 else v, 1)] for d, v in rows]


SOURCES = {
    "tgcr": [lambda: nyfed_rate("tgcr"), lambda: fred("TGCRRATE")],
    "sofr": [lambda: nyfed_rate("sofr"), lambda: fred("SOFR")],
    "rrp": [nyfed_rrp, lambda: fred("RRPONTSYD")],
    "tga": [tga],
    "reserves": [reserves],
    "bill4w": [treasury_bill, lambda: fred("DTB4WK")],
    "onrrp": [onrrp_rate, lambda: fred("RRPONTSYAWARD")],
    "iorb": [lambda: fred("IORB")],
    "ceiling": [target_top, lambda: fred("DFEDTARU")],
}


def merge(name, old, new):
    rows = {d: v for d, v in old}
    rows.update({d: v for d, v in new})
    merged = [[d, rows[d]] for d in sorted(rows)]
    if name in STEPS:
        out = []
        for row in merged:
            if not out or out[-1][1] != row[1]:
                out.append(row)
        return out
    return merged[-KEEP:]


def main():
    store = json.loads(PATH.read_text())
    errors = []
    for name, options in SOURCES.items():
        for option in options:
            try:
                rows = option()
                if not rows:
                    raise ValueError("không có dòng nào")
                store["series"][name] = merge(name, store["series"].get(name, []), rows)
                print(f"{name}: {store['series'][name][-1]}")
                break
            except Exception as e:
                print(f"{name}: lỗi {type(e).__name__}: {e}", file=sys.stderr)
        else:
            errors.append(name)
    store["errors"] = errors
    store["checked"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    PATH.write_text(json.dumps(store, indent=0) + "\n")
    print("Nguồn lỗi:", errors or "không có")


if __name__ == "__main__":
    main()
