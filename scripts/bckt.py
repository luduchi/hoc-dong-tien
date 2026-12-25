"""Đưa báo cáo kinh tế hằng ngày vào mục Báo Cáo Kinh Tế của app theo dõi.

  python3 scripts/bckt.py them my|vn NGÀY FILE.html --tieu-de "..." --tom "..."
  python3 scripts/bckt.py kiem            kiểm tra toàn bộ
  python3 scripts/bckt.py co my|vn        in các ngày đã có

NGÀY dạng YYYY-MM-DD, là ngày phát hành theo giờ Việt Nam. Thêm lại cùng ngày thì ghi đè.
Mỗi nước giữ GIU bản mới nhất. Hai nước có danh mục riêng để không đụng nhau khi đẩy lên.
"""
import argparse, datetime as dt, html, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "theo-doi/data/bckt"
NUOC, GIU = ("my", "vn"), 60
CSP = ("<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline' https://fonts.googleapis.com; "
       "font-src https://fonts.gstatic.com; img-src data:; base-uri 'none'; form-action 'none'\">")


def doc(n):
    f = ROOT / f"{n}.json"
    return json.loads(f.read_text(encoding="utf-8")) if f.is_file() else []


def sach(s):
    """Bỏ script và nút đổi màu: app hiện báo cáo ở dạng chỉ đọc."""
    s = re.sub(r"<script\b.*?</script\s*>", "", s, flags=re.S | re.I)
    s = re.sub(r"<(iframe|object|embed|form)\b.*?</\1\s*>", "", s, flags=re.S | re.I)
    s = re.sub(r"<button\b.*?</button\s*>", "", s, flags=re.S | re.I)
    s = re.sub(r"<meta[^>]+http-equiv[^>]*>", "", s, flags=re.I)
    s, k = re.subn(r"(<head\b[^>]*>)", lambda m: m[1] + "\n" + CSP, s, count=1, flags=re.I)
    if not k:
        sys.exit("LỖI: file không có thẻ <head>, không phải trang HTML đầy đủ")
    return s


def chu(s):
    s = re.sub(r"<(style|title)\b.*?</\1>|<!--.*?-->", " ", s, flags=re.S | re.I)
    return html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s))).strip()


def them(a):
    dt.date.fromisoformat(a.ngay)
    tho = Path(a.file).read_text(encoding="utf-8")
    s = sach(tho)
    if len(chu(s)) < 1500 or "</html>" not in s.lower():
        sys.exit("LỖI: báo cáo quá ngắn hoặc bị cắt cụt")
    if not (10 <= len(a.tieu_de) <= 200 and 10 <= len(a.tom) <= 300):
        sys.exit("LỖI: tiêu đề cần 10–200 ký tự, tóm tắt 10–300 ký tự")
    (ROOT / a.nuoc).mkdir(parents=True, exist_ok=True)
    (ROOT / a.nuoc / f"{a.ngay}.html").write_text(s, encoding="utf-8")
    l = [x for x in doc(a.nuoc) if x["date"] != a.ngay] + [{"date": a.ngay, "title": a.tieu_de, "lead": a.tom, "min": max(1, round(len(chu(s).split()) / 220))}]
    l.sort(key=lambda x: x["date"], reverse=True)
    for x in l[GIU:]:
        (ROOT / a.nuoc / f"{x['date']}.html").unlink(missing_ok=True)
    (ROOT / f"{a.nuoc}.json").write_text(json.dumps(l[:GIU], ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
    kiem()


def kiem():
    loi = []
    for n in NUOC:
        l = doc(n)
        co = {f.stem for f in (ROOT / n).glob("*.html")}
        if co != {x["date"] for x in l}:
            loi.append(f"{n}: danh mục và file không khớp")
        for f in (ROOT / n).glob("*.html"):
            if re.search(r"<script\b", f.read_text(encoding="utf-8"), re.I):
                loi.append(f"{n}/{f.name}: còn script")
    print("\n".join("LỖI " + x for x in loi) or "Ổn: " + ", ".join(f"{n} {len(doc(n))} bản" for n in NUOC))
    sys.exit(bool(loi))


p = argparse.ArgumentParser()
q = p.add_subparsers(dest="lenh", required=True)
t = q.add_parser("them")
t.add_argument("nuoc", choices=NUOC); t.add_argument("ngay"); t.add_argument("file")
t.add_argument("--tieu-de", required=True); t.add_argument("--tom", required=True)
q.add_parser("kiem")
c = q.add_parser("co"); c.add_argument("nuoc", choices=NUOC)
a = p.parse_args()
if a.lenh == "them": them(a)
elif a.lenh == "kiem": kiem()
else: print("\n".join(x["date"] for x in doc(a.nuoc)))
