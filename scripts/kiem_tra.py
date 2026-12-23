"""Kiểm tra nội dung bài học và bài tập trước khi đưa lên."""
import json, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
L = json.loads((ROOT / "content/lessons.json").read_text(encoding="utf-8"))["lessons"]
P = json.loads((ROOT / "content/practice.json").read_text(encoding="utf-8"))
bad = []
FIELDS = {"p": "x", "h": "x", "ul": "x", "key": "x", "trap": "x", "fi": "fi", "table": "hr"}


def need(ok, text):
    if not ok:
        bad.append(text)


def unique(rows, name):
    ids = [r["id"] for r in rows]
    need(len(ids) == len(set(ids)), f"{name}: trùng id")


unique(L, "lessons")
ids = {l["id"] for l in L}
for l in L:
    for k in ("title", "lead", "blocks"):
        need(l.get(k), f"{l['id']}: thiếu {k}")
    if "photo" in l:
        need((ROOT / l["photo"]["src"]).is_file(), f"{l['id']}: không thấy ảnh")
    for b in l["blocks"]:
        need(b["t"] in FIELDS and all(k in b for k in FIELDS.get(b["t"], "")), f"{l['id']}: khối sai {b['t']}")
        if b["t"] == "table":
            need(all(len(r) == len(b["h"]) for r in b["r"]), f"{l['id']}: bảng lệch cột")
for name in ("quiz", "write", "boxes", "challenges"):
    unique(P[name], name)
for q in P["quiz"]:
    need(q["lesson"] in ids, f"{q['id']}: bài không tồn tại")
    need(len(q["o"]) >= 2 and len(set(q["o"])) == len(q["o"]) and q["why"], f"{q['id']}: lựa chọn hoặc giải thích sai")
for q in P["write"]:
    need(q["lesson"] in ids and q["a"], f"{q['id']}: sai bài hoặc thiếu ý chính")
for q in P["boxes"]:
    need(set(q["a"]) <= {"res", "tga", "rrp", "for", "oth"} and set(q["a"].values()) <= {1, -1}, f"{q['id']}: ô sai")
for c in P["challenges"]:
    need(all(i["m"] in ("tgcr", "rrp", "sofr", "tga") and i["dir"] in ("up", "flat", "down") for i in c["items"]), f"{c['id']}: sai chỉ số hoặc hướng")

print("\n".join(bad) or f"Ổn: {len(L)} bài, {len(P['quiz'])} trắc nghiệm, {len(P['write'])} tự viết, {len(P['boxes'])} tình huống")
sys.exit(bool(bad))
