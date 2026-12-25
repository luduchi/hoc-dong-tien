"""Tải nguyên văn tài liệu mới từ trang chủ Fed vào fed-goc/ (không đưa lên app).

Mỗi tài liệu một file JSON. File đã có thì không tải lại. Chỉ dùng thư viện chuẩn.
"""
import json, re, sys
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from html.parser import HTMLParser
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from fetch_data import get

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "fed-goc"
SITE = "https://www.federalreserve.gov"
FROM = "2026-12-01"
# Biên bản cũ dùng để luyện đọc
EXTRA = ["/monetarypolicy/fomcminutes20261028.htm", "/monetarypolicy/fomcminutes20260617.htm"]
# Tin cũ hơn FROM nhưng sát phần dự trữ: khảo sát ngân hàng về quản lý dự trữ
EXTRA_KHAC = [("/newsevents/pressreleases/other20261120a.htm", "khac", "2026-11-20", "Survey of senior financial officers on reserve balance management")]
FEEDS = {"press_monetary": "chinh-sach", "speeches": "phat-bieu", "testimony": "dieu-tran", "press_all": ""}
# Từ press_all chỉ lấy hai nhóm này. Bỏ tin xử phạt (enforcement) và duyệt hồ sơ (orders)
NHOM = {"bcreg": "quy-dinh", "other": "khac"}


class Article(HTMLParser):
    """Lấy tiêu đề, đoạn văn, gạch đầu dòng và bảng trong khối nội dung chính."""
    VOID = {"br", "img", "hr", "input", "meta", "link", "source", "wbr", "col"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.depth = 0; self.skip = 0; self.out = []; self.buf = ""; self.kind = None
        self.row = None; self.cell = None; self.links = []

    def flush(self):
        x = re.sub(r"\s+", " ", self.buf).strip()
        if x and self.kind:
            self.out.append([self.kind, x])
        self.buf = ""

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "a" and a.get("href"):
            self.links.append(a["href"])
        if not self.depth:
            if a.get("id") in ("article", "content") or "col-md-8" in (a.get("class") or ""):
                self.depth = 1
            return
        if tag not in self.VOID:
            self.depth += 1
        if self.skip:
            if tag not in self.VOID: self.skip += 1
            return
        if tag in ("script", "style", "sup", "nav", "button") or re.search(r"\b(share|panel-related|footnotes?|breadcrumb)\b", a.get("class") or ""):
            self.skip = 1
            return
        if tag == "tr": self.row = []
        elif tag in ("td", "th") and self.row is not None: self.cell = ""
        elif self.cell is None and tag in ("p", "li", "h1", "h2", "h3", "h4", "h5", "div"):
            self.flush(); self.kind = "h" if tag[0] == "h" else "li" if tag == "li" else "p"
        elif tag == "br":
            if self.cell is None: self.buf += " "
            else: self.cell += " "

    def handle_endtag(self, tag):
        if not self.depth or tag in self.VOID: return
        self.depth -= 1
        if self.skip:
            self.skip -= 1
            return
        if tag in ("td", "th") and self.cell is not None and self.row is not None:
            self.row.append(re.sub(r"\s+", " ", self.cell).strip()); self.cell = None
        elif tag == "tr" and self.row is not None:
            if any(self.row): self.out.append(["tr", self.row])
            self.row = None
        elif self.cell is None and tag in ("p", "li", "h1", "h2", "h3", "h4", "h5", "div"):
            self.flush()
            if tag != "div": self.kind = "p"
        if not self.depth: self.flush()

    def handle_data(self, d):
        if self.depth and not self.skip:
            if self.cell is not None: self.cell += d
            elif self.row is None: self.buf += d


def article(url):
    p = Article(); p.feed(get(url)); p.close()
    return p


def save(url, kind, date, title, who=""):
    name = re.sub(r"\.htm$", "", url.split("/")[-1])
    path = OUT / f"{name}.json"
    if path.exists():
        return None
    p = article(url)
    if sum(len(x) if isinstance(x, str) else 9 for _, x in p.out) < 200:
        raise ValueError(f"{name}: nội dung quá ngắn")
    path.write_text(json.dumps({"id": name, "kind": kind, "date": date, "title": title, "who": who, "url": url, "body": p.out},
                               ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
    print("mới:", name, kind, date, title)
    return p


def related(p, date):
    """Từ trang thông cáo, đi tới ghi chú thực thi, dự phóng và biên bản."""
    for h in dict.fromkeys(p.links):
        full = h if h.startswith("http") else SITE + h
        if re.search(r"/fomcminutes\d{8}\.htm$", full): save(full, "bien-ban", date, "Minutes of the Federal Open Market Committee")
        elif re.search(r"/fomcprojtabl\d{8}\.htm$", full): save(full, "du-phong", date, "Summary of Economic Projections")
        elif re.search(r"/monetary\d{8}a1\.htm$", full): save(full, "thuc-thi", date, "Implementation Note")


def main():
    OUT.mkdir(exist_ok=True)
    bad = []
    for feed, kind in FEEDS.items():
        try:
            items = list(ET.fromstring(get(f"{SITE}/feeds/{feed}.xml").encode()).iter("item"))
        except Exception as e:
            bad.append(feed); print(feed, "lỗi", e); continue
        for it in items:
            t = lambda k: (it.findtext(k) or "").strip()
            date, url, title = parsedate_to_datetime(t("pubDate")).strftime("%Y-%m-%d"), t("link"), t("title")
            if date < FROM or not re.match(r"https://www\.federalreserve\.gov/.+\.htm$", url):
                continue
            if feed == "press_all":
                m = re.search(r"/pressreleases/([a-z]+)\d{8}[a-z]\d*\.htm$", url)
                if not m or m[1] not in NHOM: continue
                who, rest, k = "", title, NHOM[m[1]]
            else:
                who, _, rest = title.partition(", ") if kind != "chinh-sach" else ("", "", title)
                k = "thong-cao" if "issues FOMC statement" in title else kind
            try:
                p = save(url, k, date, rest or title, who)
                if p and kind == "chinh-sach": related(p, date)
            except Exception as e:
                bad.append(url); print(url, "lỗi", type(e).__name__, e)
    for u in EXTRA:
        try: save(SITE + u, "bien-ban", re.sub(r".*?(\d{4})(\d\d)(\d\d)\.htm", r"\1-\2-\3", u), "Minutes of the Federal Open Market Committee")
        except Exception as e: bad.append(u); print(u, "lỗi", e)
    for u, k, date, title in EXTRA_KHAC:
        try: save(SITE + u, k, date, title)
        except Exception as e: bad.append(u); print(u, "lỗi", e)
    (OUT / "trang-thai.json").write_text(json.dumps({"errors": bad}, ensure_ascii=False) + "\n", encoding="utf-8")
    print("Lỗi:", bad or "không có")


if __name__ == "__main__":
    main()
