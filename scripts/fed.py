"""Ghép bản dịch với nguyên văn của Fed.

  python3 scripts/fed.py moi            liệt kê tài liệu chưa dịch
  python3 scripts/fed.py cau ID [n m]   in nguyên văn đã đánh số đoạn và tách câu
  python3 scripts/fed.py dung           kiểm tra rồi tạo theo-doi/data/fed/*.json
  python3 scripts/fed.py xong           ghi giờ kiểm tra để app hiện ra

Cách viết file dịch: xem fed-dich/HUONG_DAN.md
"""
import json, re, sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW, SRC, OUT = ROOT / "fed-goc", ROOT / "fed-dich", ROOT / "theo-doi" / "data" / "fed"
KINDS = {"thong-cao", "thuc-thi", "du-phong", "bien-ban", "phat-bieu", "dieu-tran", "chinh-sach", "quy-dinh", "khac"}
QUANT = r"(?:almost all|nearly all|all|the vast majority|the majority|a majority|most|many|a number|some|several|a few|a couple|various|one|two|\d+)"
WHO = re.compile(rf"\b{QUANT}(?: other)?(?: of)?(?: these)? (?:participants?|members?)\b", re.I)
STOP = re.compile(r"\b(?:U\.S|Mr|Ms|Dr|vs|No|St|p\.m|a\.m|[A-Z])\.$")


def sentences(x):
    out = []
    for part in re.split(r"(?<=[.?!])\s+(?=[\"“A-Z])|(?<=[.?!][\"”])\s+(?=[\"“A-Z])", x):
        if out and STOP.search(out[-1]): out[-1] += " " + part
        else: out.append(part)
    return out


def raw(i):
    return json.loads((RAW / f"{i}.json").read_text(encoding="utf-8"))


def nums(x, vi):
    x = re.sub(r"(\d)[-–](\d)/([248])(?!\d)", lambda m: str(int(m[1]) + int(m[2]) / int(m[3])), x)
    x = re.sub(r"(?<![\d/])(\d)/(\d)(?![\d/])", lambda m: m[0] if vi else str(int(m[1]) / int(m[2])), x)
    x = re.sub(r"(?<=\d)\.(?=\d{3}\b)", "", x).replace(",", ".") if vi else re.sub(r"(?<=\d),(?=\d{3}\b)", "", x)
    return {float(n) for n in re.findall(r"\d+(?:\.\d+)?", x)}


def parse(path):
    i, r, bad, warn = path.stem, None, [], []
    lines = [l.rstrip() for l in path.read_text(encoding="utf-8").splitlines()]
    cut = lines.index("---")
    meta = dict(l.split(": ", 1) for l in lines[:cut] if l)
    r = raw(i)
    for k in ("tieu_de", "tom_tat", "cau_hoi", "goi_y", "them"):
        if not meta.get(k): bad.append(f"thiếu {k}")
    if r["kind"] not in KINDS: bad.append("loại lạ " + r["kind"])
    parts, cur, en, n = [], None, [], 0

    def close():
        if cur and cur["t"] == "s" and len(cur["s"]) != len(en):
            bad.append(f"đoạn {cur['n']}: {len(cur['s'])} câu dịch, {len(en)} câu gốc")

    for l in lines[cut + 1:]:
        if not l: continue
        if l.startswith("## "): close(); cur = None; parts.append({"t": "h", "x": l[3:]}); continue
        if l.startswith("~ "): close(); cur = None; parts.append({"t": "tom", "x": l[2:]}); continue
        if l.startswith("| "):
            row = [c.strip() for c in l.strip("| ").split("|")]
            if not (parts and parts[-1]["t"] == "bang"): close(); cur = None; parts.append({"t": "bang", "r": []})
            parts[-1]["r"].append(row); continue
        m = re.match(r"@(\d+)(?: \^(.+?))?(?: \$(.+))?$", l)
        if m:
            close(); x = r["body"][int(m[1])][1]
            if m[2]:
                if m[2] not in x: bad.append(f"đoạn {m[1]}: không thấy chỗ bắt đầu"); continue
                x = x[x.index(m[2]):]
            if m[3]:
                if m[3] not in x: bad.append(f"đoạn {m[1]}: không thấy chỗ kết thúc"); continue
                x = x[:x.index(m[3]) + len(m[3])]
            en, cur = sentences(x), {"t": "s", "n": int(m[1]), "s": []}; parts.append(cur); continue
        if cur is None or cur["t"] != "s": bad.append("dòng lạc: " + l[:50]); continue
        k = len(cur["s"]); e = en[k] if k < len(en) else ""
        cur["s"].append([l, e])
        if not e: continue
        marks = [b for _, b in re.findall(r"\[\[([^|\]]+)\|([^\]]+)\]\]", l)]
        for b in marks:
            if b.lower() not in e.lower(): bad.append(f"đoạn {cur['n']} câu {k+1}: gốc không có “{b}”")
        if r["kind"] == "bien-ban":
            for w in WHO.findall(e):
                if not any(b.lower().split()[0] in w.lower() for b in marks): bad.append(f"đoạn {cur['n']} câu {k+1}: chưa đánh dấu “{w}”")
        miss = nums(e, 0) - nums(re.sub(r"\|[^\]]+\]\]", "]]", l), 1)
        if miss: warn.append(f"đoạn {cur['n']} câu {k+1}: kiểm tra số {sorted(miss)}")
    close()
    for p in parts: p.pop("n", None)
    return {"id": i, "kind": r["kind"], "date": r["date"], "title": meta.get("tieu_de"), "en": r["title"], "who": meta.get("nguoi", ""), "note": meta.get("ghi_chu", ""), "url": r["url"],
            "added": meta.get("them"), "sum": [x.strip() for x in meta.get("tom_tat", "").split(" // ")], "q": meta.get("cau_hoi"),
            "hint": [x.strip() for x in meta.get("goi_y", "").split(" // ")], "parts": parts}, bad, warn


def skipped():
    f = SRC / "BO_QUA.txt"
    return {l.split()[0] for l in f.read_text(encoding="utf-8").splitlines() if l.strip()} if f.exists() else set()


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "moi":
        done = {p.stem for p in SRC.glob("*.txt")} | skipped()
        for p in sorted(RAW.glob("*.json")):
            d = json.loads(p.read_text(encoding="utf-8"))
            if "body" in d and d["id"] not in done: print(d["id"], d["kind"], d["date"], d["who"], "|", d["title"])
    elif cmd == "cau":
        d = raw(sys.argv[2]); a = int(sys.argv[3]) if len(sys.argv) > 3 else 0; b = int(sys.argv[4]) if len(sys.argv) > 4 else 10**6
        for n, (k, x) in enumerate(d["body"]):
            if a <= n <= b:
                print(f"@{n} ({k})" + (" " + " | ".join(x) if k == "tr" else ""))
                if k != "tr": [print(f"   {j}. {s}") for j, s in enumerate(sentences(x), 1)]
    elif cmd == "dung":
        OUT.mkdir(parents=True, exist_ok=True); docs, fail = [], 0
        for p in sorted(SRC.glob("*.txt")):
            if p.stem == "BO_QUA": continue
            d, bad, warn = parse(p)
            for x in bad: print("LỖI ", p.stem, x)
            for x in warn: print("SOÁT", p.stem, x)
            fail += len(bad); docs.append(d)
        if fail: sys.exit(1)
        for d in docs: (OUT / f"{d['id']}.json").write_text(json.dumps(d, ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
        docs.sort(key=lambda d: (d["date"], d["added"]), reverse=True)
        (OUT / "index.json").write_text(json.dumps([{k: d[k] for k in ("id", "kind", "date", "title", "who", "note", "added")} | {"lead": d["sum"][0]} for d in docs], ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
        print("Ổn:", len(docs), "bài")
    elif cmd == "xong":
        (OUT / "kiem-tra.json").write_text(json.dumps({"checked": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")}) + "\n", encoding="utf-8")
    else: print(__doc__)


if __name__ == "__main__":
    main()
