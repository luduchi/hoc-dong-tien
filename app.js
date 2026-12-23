"use strict";
const app = document.getElementById("app");
const KEY = "hoc-dong-tien";
let C, P, M;
let mem = { read: {}, quiz: {}, write: {}, box: {}, pred: [] };
try { mem = Object.assign(mem, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch (e) {} };

const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>");
const day = d => d.split("-").reverse().join("/");
const nf = (v, n) => v.toLocaleString("vi-VN", { minimumFractionDigits: n, maximumFractionDigits: n });
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const $ = s => app.querySelector(s);
const $$ = s => [...app.querySelectorAll(s)];
const lesson = id => C.lessons.find(l => l.id === id);

const METRIC = {
  tgcr: { n: "TGCR", u: "%", d: 2, flat: 0.005 },
  rrp: { n: "ON RRP (lượng tiền)", u: " tỷ", d: 1, flat: 1 },
  sofr: { n: "SOFR", u: "%", d: 2, flat: 0.005 },
  tga: { n: "TGA", u: " tỷ", d: 1, flat: 1 },
};
const DIR = { up: "Tăng", flat: "Đi ngang", down: "Giảm" };
const BOX = { res: "Dự trữ", tga: "TGA", rrp: "ON RRP", for: "Nước ngoài", oth: "Khác" };
const last = k => (M.series[k] || []).slice(-1)[0];
const rateAt = (k, d) => { const r = (M.series[k] || []).filter(x => x[0] <= d).pop(); return r && r[1]; };
const val = (k, v) => nf(v, METRIC[k].d) + METRIC[k].u;

function view(html) { app.innerHTML = html; }
const back = (to, text) => `<a class="back" href="#/${to}">‹ ${text}</a>`;

/* ---------- Học ---------- */
function block(b) {
  switch (b.t) {
    case "h": return `<h2>${md(b.x)}</h2>`;
    case "ul": return `<ul>${b.x.map(i => `<li>${md(i)}</li>`).join("")}</ul>`;
    case "key": return `<div class="key">${md(b.x)}</div>`;
    case "trap": return `<div class="trap"><b class="t">Dễ nhầm</b>${md(b.x)}</div>`;
    case "fi": return `<dl><dt>Số liệu cho thấy</dt><dd>${md(b.f)}</dd><dt>Mình suy ra</dt><dd>${md(b.i)}</dd>${b.u ? `<dt>Chưa biết</dt><dd>${md(b.u)}</dd>` : ""}</dl>`;
    case "table": return `<div class="tw"><table><thead><tr>${b.h.map(x => `<th>${md(x)}</th>`).join("")}</tr></thead><tbody>${b.r.map(r => `<tr>${r.map(x => `<td>${md(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    default: return `<p>${md(b.x)}</p>`;
  }
}
function gauge() {
  const t = last("tgcr"); if (!t) return "";
  const lo = rateAt("onrrp", t[0]), mid = rateAt("iorb", t[0]), hi = rateAt("ceiling", t[0]);
  if (!(lo < mid && mid < hi)) return "";
  const a = Math.min(lo, t[1]) , z = Math.max(hi, t[1]);
  const pos = v => (v - a) / (z - a) * 100;
  const x = pos(t[1]);
  return `<div class="card"><b>TGCR ngày ${day(t[0])}</b><div class="gauge" role="img" aria-label="TGCR ${nf(t[1], 2)}%, sàn ${nf(lo, 2)}%, IORB ${nf(mid, 2)}%, trần ${nf(hi, 2)}%">
<div class="v" style="left:${x}%;transform:translateX(-${x}%)">${nf(t[1], 2)}%</div><div class="bar"></div>
${[lo, mid, hi].map(v => `<i class="m" style="left:${pos(v)}%"></i>`).join("")}<i class="p" style="left:${x}%"></i>
<div class="l a" style="left:${pos(lo)}%">Sàn<br>ON RRP ${nf(lo, 2)}</div><div class="l" style="left:${pos(mid)}%">IORB<br>${nf(mid, 2)}</div><div class="l z" style="left:${pos(hi)}%">Trần<br>${nf(hi, 2)}</div></div></div>`;
}
function learn() {
  const done = C.lessons.filter(l => mem.read[l.id]).length;
  const next = C.lessons.find(l => !mem.read[l.id]);
  view(`<h1>Học dòng tiền</h1><p class="muted">Đã học ${done} trên ${C.lessons.length} bài. Bài mới nhất ngày ${day(C.updated)}.</p>${gauge()}
${next ? `<a class="btn" href="#/hoc/${next.id}">${done ? "Học tiếp" : "Bắt đầu"}: ${esc(next.title)}</a>` : `<a class="btn" href="#/tap">Đã học hết, sang thực hành</a>`}
<div class="list">${C.lessons.map((l, i) => `<a class="row" href="#/hoc/${l.id}"><span class="num ${mem.read[l.id] ? "done" : ""}">${mem.read[l.id] ? "✓" : i + 1}</span><div><b>${esc(l.title)}</b><span>${esc(l.lead)}</span></div></a>`).join("")}</div>
<details class="small muted"><summary>Sao lưu tiến độ</summary><p>Tiến độ chỉ lưu trên máy này. Chép đoạn mã dưới đây để chuyển sang máy khác, hoặc dán mã cũ vào rồi bấm Khôi phục.</p><label for="bk">Mã tiến độ</label><textarea id="bk"></textarea><button class="btn alt" id="rs">Khôi phục</button><p id="msg" role="status"></p></details>`);
  $("#bk").value = JSON.stringify(mem);
  $("#rs").onclick = () => {
    try {
      const m = JSON.parse($("#bk").value);
      if (!m || typeof m.read !== "object" || !Array.isArray(m.pred)) throw 0;
      mem = Object.assign({ read: {}, quiz: {}, write: {}, box: {}, pred: [] }, m); save(); learn();
    } catch (e) { $("#msg").textContent = "Mã không đúng. Hãy chép lại toàn bộ đoạn mã."; }
  };
}
function lessonView(id) {
  const i = C.lessons.findIndex(l => l.id === id), l = C.lessons[i];
  if (!l) return learn();
  const next = C.lessons[i + 1];
  const hasQ = P.quiz.some(q => q.lesson === id);
  view(`${back("hoc", "Tất cả bài học")}<h1>${esc(l.title)}</h1><p class="lead">${esc(l.lead)}</p>
${l.photo ? `<figure><button aria-label="Phóng to ảnh ghi chép"><img src="${esc(l.photo.src)}" alt="Ảnh ghi chép tay. ${esc(l.photo.cap)}" loading="lazy"></button><figcaption>${esc(l.photo.cap)}. Chạm để phóng to.</figcaption></figure>` : ""}
${l.blocks.map(block).join("")}
<div class="btns"><button class="btn" id="ok">${next ? "Đã hiểu, bài tiếp" : "Đã hiểu"}</button>${hasQ ? `<a class="btn alt" href="#/tap/quiz/${id}">Làm câu hỏi bài này</a>` : ""}</div>
${l.photo ? `<dialog><img src="${esc(l.photo.src)}" alt="Ảnh ghi chép tay phóng to"><button class="btn">Đóng</button></dialog>` : ""}`);
  $("#ok").onclick = () => { mem.read[id] = 1; save(); location.hash = next ? "#/hoc/" + next.id : "#/hoc"; };
  if (l.photo) {
    const d = $("dialog");
    $("figure button").onclick = () => d.showModal();
    d.querySelector("button").onclick = () => d.close();
  }
}

/* ---------- Thực hành ---------- */
function practice() {
  const right = P.quiz.filter(q => mem.quiz[q.id] === 1).length;
  const wrong = P.quiz.filter(q => mem.quiz[q.id] === 0).length;
  const w = P.write.filter(q => mem.write[q.id] && mem.write[q.id].s === 2).length;
  const b = P.boxes.filter(q => mem.box[q.id] === 1).length;
  const wait = mem.pred.filter(x => grade(x).s === "wait").length;
  const row = (to, n, t, s) => `<a class="row" href="#/tap/${to}"><span class="num">${n}</span><div><b>${t}</b><span>${s}</span></div></a>`;
  view(`<h1>Thực hành</h1><p class="muted">Tự trả lời trước, xem đáp án sau.</p><div class="list">
${row("quiz", "?", "Trắc nghiệm", `Đúng ${right} trên ${P.quiz.length} câu${wrong ? `, ${wrong} câu cần ôn lại` : ""}`)}
${row("viet", "✎", "Tự viết", `Nắm chắc ${w} trên ${P.write.length} câu`)}
${row("o", "±", "Năm ô tiền tại Fed", `Đúng ${b} trên ${P.boxes.length} tình huống`)}
${row("so", "%", "Đọc số thật và dự đoán", wait ? `${wait} dự đoán đang chờ số` : `Số TGCR mới nhất: ${day(last("tgcr")[0])}`)}</div>`);
}
const rank = (store, id) => store[id] === 0 ? 0 : store[id] === undefined ? 1 : 2;

function quiz(les) {
  let pool = P.quiz.filter(q => !les || q.lesson === les);
  pool = shuffle([...pool]).sort((a, b) => rank(mem.quiz, a.id) - rank(mem.quiz, b.id)).slice(0, 8);
  let i = 0, score = 0;
  const show = () => {
    if (i >= pool.length) {
      view(`${back("tap", "Thực hành")}<h1>Đúng ${score} trên ${pool.length} câu</h1><p>${score === pool.length ? "Bạn trả lời đúng hết." : "Câu sai sẽ được hỏi lại trước ở lượt sau."}</p><div class="btns"><button class="btn" id="again">Làm lượt nữa</button><a class="btn alt" href="#/hoc">Về bài học</a></div>`);
      $("#again").onclick = () => quiz(les); return;
    }
    const q = pool[i], order = shuffle(q.o.map((_, k) => k));
    view(`${back("tap", "Thực hành")}<p class="muted">Câu ${i + 1} trên ${pool.length}</p><h1 style="font-size:22px">${esc(q.q)}</h1>${order.map(k => `<button class="opt" data-k="${k}">${esc(q.o[k])}</button>`).join("")}<div id="fb" role="status"></div>`);
    $$(".opt").forEach(b => b.onclick = () => {
      const ok = b.dataset.k === "0"; score += ok; mem.quiz[q.id] = ok ? 1 : 0; save();
      $$(".opt").forEach(x => { x.disabled = true; if (x.dataset.k === "0") x.classList.add("right"); });
      if (!ok) b.classList.add("wrong");
      $("#fb").innerHTML = `<div class="${ok ? "yes" : "no"}"><b class="t">${ok ? "Đúng" : "Chưa đúng"}</b>${esc(q.why)}</div><div class="btns"><button class="btn" id="nx">${i + 1 < pool.length ? "Câu tiếp" : "Xem kết quả"}</button>${ok ? "" : `<a class="btn alt" href="#/hoc/${q.lesson}">Đọc lại bài</a>`}</div>`;
      $("#nx").onclick = () => { i++; show(); window.scrollTo(0, 0); };
      $("#nx").focus({ preventScroll: true }); $("#fb").scrollIntoView({ block: "nearest" });
    });
  };
  show();
}

const GR = ["Chưa nắm", "Gần đúng", "Nắm chắc"];
function writeList() {
  view(`${back("tap", "Thực hành")}<h1>Tự viết</h1><p class="muted">Viết bằng lời của mình, rồi so với ý chính.</p><div class="list">${P.write.map((q, i) => `<a class="row" href="#/tap/viet/${q.id}"><span class="num ${(mem.write[q.id] || {}).s === 2 ? "done" : ""}">${i + 1}</span><div><b>${esc(q.q)}</b>${mem.write[q.id] && mem.write[q.id].s !== undefined ? `<span>${GR[mem.write[q.id].s]}</span>` : ""}</div></a>`).join("")}</div>`);
}
function writeOne(id) {
  const q = P.write.find(x => x.id === id); if (!q) return writeList();
  const m = mem.write[id] || {};
  view(`${back("tap/viet", "Các câu tự viết")}<h1 style="font-size:22px">${esc(q.q)}</h1><label for="ta">Câu trả lời của bạn</label><textarea id="ta"></textarea><p id="er" class="small" role="alert" style="color:var(--pen)"></p><button class="btn" id="sh">Xem ý chính</button><div id="an"></div>`);
  const ta = $("#ta"); ta.value = m.t || "";
  ta.oninput = () => { mem.write[id] = Object.assign(mem.write[id] || {}, { t: ta.value }); save(); $("#er").textContent = ""; };
  $("#sh").onclick = () => {
    if (!ta.value.trim()) { $("#er").textContent = "Viết vài chữ trước đã, sai cũng được."; ta.focus(); return; }
    $("#sh").hidden = true;
    $("#an").innerHTML = `<h2>Ý chính</h2><ul>${q.a.map(x => `<li>${esc(x)}</li>`).join("")}</ul><p>Bạn tự chấm thế nào?</p><div class="btns">${GR.map((g, k) => `<button class="btn alt" data-s="${k}">${g}</button>`).join("")}</div><a href="#/hoc/${q.lesson}">Đọc lại bài liên quan</a>`;
    $$("[data-s]").forEach(b => b.onclick = () => { mem.write[id].s = +b.dataset.s; save(); location.hash = "#/tap/viet"; });
  };
}

function boxes() {
  const pool = shuffle([...P.boxes]).sort((a, b) => rank(mem.box, a.id) - rank(mem.box, b.id));
  let i = 0;
  const show = () => {
    const q = pool[i % pool.length], pick = {};
    view(`${back("tap", "Thực hành")}<p class="muted">Ô nào tăng, ô nào giảm?</p><h1 style="font-size:22px">${esc(q.q)}</h1><div class="card">${Object.keys(BOX).map(k => `<div class="box"><span class="n">${BOX[k]}</span><div class="seg" role="group" aria-label="${BOX[k]}">${[[-1, "Giảm"], [0, "Giữ"], [1, "Tăng"]].map(([v, t]) => `<button data-b="${k}" data-v="${v}" aria-pressed="${v === 0}">${t}</button>`).join("")}</div></div>`).join("")}</div><button class="btn" id="ck">Kiểm tra</button><div id="fb" role="status"></div>`);
    $$("[data-b]").forEach(b => b.onclick = () => {
      pick[b.dataset.b] = +b.dataset.v;
      $$(`[data-b=${b.dataset.b}]`).forEach(x => x.setAttribute("aria-pressed", x === b));
    });
    $("#ck").onclick = () => {
      const bad = Object.keys(BOX).filter(k => (pick[k] || 0) !== (q.a[k] || 0));
      const sum = Object.values(q.a).reduce((a, c) => a + c, 0);
      mem.box[q.id] = bad.length ? 0 : 1; save();
      $$("[data-b]").forEach(x => { x.disabled = true; if (+x.dataset.v === (q.a[x.dataset.b] || 0)) x.classList.add("r"); });
      $("#ck").hidden = true;
      $("#fb").innerHTML = `<div class="${bad.length ? "no" : "yes"}"><b class="t">${bad.length ? "Xem lại ô: " + bad.map(k => BOX[k]).join(", ") : "Đúng"}</b>${esc(q.why)}<br><b>Tổng năm ô: ${sum > 0 ? "tăng" : sum < 0 ? "giảm" : "không đổi"}.</b></div><button class="btn" id="nx">Tình huống khác</button>`;
      $("#nx").onclick = () => { i++; show(); window.scrollTo(0, 0); };
      $("#nx").scrollIntoView({ block: "nearest" });
    };
  };
  show();
}

/* ---------- Số thật và dự đoán ---------- */
function grade(p) {
  const s = M.series[p.m] || [], k = s.findIndex(r => r[0] === p.date);
  if (k < 1) return { s: s.length && s[s.length - 1][0] > p.date ? "none" : "wait" };
  const a = s[k - 1][1], b = s[k][1], diff = b - a, f = METRIC[p.m].flat;
  const real = Math.abs(diff) < f ? "flat" : diff > 0 ? "up" : "down";
  return { s: real === p.dir ? "ok" : "bad", real, a, b, prev: s[k - 1][0] };
}
function hint() {
  const t = last("tgcr"), io = rateAt("iorb", t[0]), lo = rateAt("onrrp", t[0]), r = last("rrp"), g = t[1] - io;
  const where = t[1] <= lo + 0.005 ? "sát hoặc dưới sàn, dấu hiệu tiền thừa" : g > 0.005 ? "trên IORB, dấu hiệu tiền đang căng hơn" : g > -0.035 ? "sát IORB, tiền đủ dùng nhưng đệm mỏng" : "dưới IORB một khoảng, chưa thấy căng";
  return [`TGCR ${nf(t[1], 2)}% so với IORB ${nf(io, 2)}%: ${where}.`,
    r[1] < 20 ? `ON RRP còn ${nf(r[1], 1)} tỷ: đệm gần cạn, TGA tăng dễ lấy thẳng từ dự trữ.` : `ON RRP có ${nf(r[1], 1)} tỷ. Nếu sát cuối quý hay cuối năm, có thể chỉ là hiệu ứng sổ sách.`,
    "Đây là quy ước đọc nhanh của app, không phải kết luận. Một ngày riêng lẻ chưa đủ để nói về xu hướng."];
}
function real() {
  const rows = [["TGCR", "tgcr", "%", 2], ["SOFR", "sofr", "%", 2], ["T-bill 4 tuần (chiết khấu)", "bill4w", "%", 2], ["ON RRP, lượng tiền", "rrp", " tỷ", 1], ["TGA cuối ngày", "tga", " tỷ", 1], ["Dự trữ, bình quân tuần", "reserves", " tỷ", 0]]
    .filter(r => last(r[1])).map(([n, k, u, d]) => {
      const s = M.series[k], b = s[s.length - 1], a = s[s.length - 2], df = a ? b[1] - a[1] : 0;
      const show = nf(Math.abs(df), d);
      return `<tr><td>${n}<br><span class="muted small">${day(b[0])}</span></td><td>${nf(b[1], d)}${u}</td><td>${!a ? "" : /[1-9]/.test(show) ? (df > 0 ? "+" : "−") + show : "0"}</td></tr>`;
    }).join("");
  const ch = P.challenges.filter(c => !(last("tgcr")[0] >= c.date) && c.items.some(it => !mem.pred.some(p => p.date === c.date && p.m === it.m)));
  view(`${back("tap", "Thực hành")}<h1>Đọc số thật</h1>${gauge()}<div class="tw"><table><thead><tr><th>Chỉ số</th><th>Mới nhất</th><th>So với kỳ trước</th></tr></thead><tbody>${rows}</tbody></table></div>
<p class="small muted">Kiểm tra nguồn lần cuối ${new Date(M.checked).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}.${M.errors.length ? " Một số nguồn chưa lấy được, đang dùng số cũ: " + esc(M.errors.join(", ")) + "." : ""} Nguồn: New York Fed, Kho bạc Mỹ, FRED.</p>
<label for="nt">Bạn đọc bảng này thế nào? Tiền thừa, vừa hay căng?</label><textarea id="nt"></textarea><div class="btns"><button class="btn alt" id="ht">Xem gợi ý đọc</button></div><div id="hb" role="status"></div>
<h2>Dự đoán</h2>${ch.map(c => `<div class="card"><b>Thử thách ngày ${day(c.date)}</b><p>${esc(c.note)}</p><ul>${c.items.map(it => `<li><b>${METRIC[it.m].n}: ${DIR[it.dir].toLowerCase()}.</b> ${esc(it.why)}</li>`).join("")}</ul><p class="small muted">Đây là dự đoán đã chốt trong buổi học.</p><button class="btn" data-c="${c.id}">Ghi vào sổ dự đoán</button></div>`).join("")}
<div id="log"></div>
<details class="card"><summary><b>Thêm dự đoán mới</b></summary><label for="pm">Chỉ số</label><select id="pm">${Object.keys(METRIC).map(k => `<option value="${k}">${METRIC[k].n}</option>`).join("")}</select><label for="pd">Ngày</label><input type="date" id="pd"><label for="pr">So với phiên trước</label><select id="pr">${Object.keys(DIR).map(k => `<option value="${k}">${DIR[k]}</option>`).join("")}</select><label for="pg">Con số bạn đoán (không bắt buộc)</label><input id="pg" inputmode="decimal" placeholder="Ví dụ 4,25"><label for="pw">Lý do</label><textarea id="pw" style="min-height:90px"></textarea><p id="pe" class="small" role="alert" style="color:var(--pen)"></p><button class="btn" id="pa">Lưu dự đoán</button></details>`);
  $("#nt").value = mem.note || "";
  $("#nt").oninput = e => { mem.note = e.target.value; save(); };
  $("#ht").onclick = () => { $("#hb").innerHTML = `<div class="card"><ul>${hint().map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`; };
  $$("[data-c]").forEach(b => b.onclick = () => {
    const c = P.challenges.find(x => x.id === b.dataset.c);
    c.items.forEach(it => { if (!mem.pred.some(p => p.date === c.date && p.m === it.m)) mem.pred.push({ m: it.m, date: c.date, dir: it.dir, why: it.why, g: null }); });
    save(); real();
  });
  $("#pa").onclick = () => {
    const date = $("#pd").value, raw = $("#pg").value.trim(), g = raw ? Number(raw.replace(/\s/g, "").replace(",", ".")) : null, m = $("#pm").value;
    const newest = last(m)[0];
    const err = !date ? "Chọn ngày bạn muốn dự đoán." : date <= newest ? `Chọn ngày sau ${day(newest)}, vì số ngày đó đã có rồi.` : [0, 6].includes(new Date(date + "T12:00").getDay()) ? "Cuối tuần không có số liệu. Chọn ngày khác." : raw && !isFinite(g) ? "Con số chưa đúng. Ví dụ: 4,25" : "";
    if (err) { $("#pe").textContent = err; return; }
    mem.pred.push({ m, date, dir: $("#pr").value, g, why: $("#pw").value.trim() }); save(); real();
  };
  $("#log").innerHTML = mem.pred.length ? [...mem.pred].map((p, i) => [p, i]).sort((a, b) => b[0].date < a[0].date ? -1 : 1).map(([p, i]) => {
    const r = grade(p), M1 = METRIC[p.m];
    const res = r.s === "wait" ? `<p class="muted">Đang chờ số.</p>` : r.s === "none" ? `<p class="muted">Ngày này không có số liệu.</p>` : `<div class="${r.s === "ok" ? "yes" : "no"}"><b class="t">${r.s === "ok" ? "Đúng hướng" : "Sai hướng"}</b>Thực tế ${val(p.m, r.a)} → ${val(p.m, r.b)}: ${DIR[r.real].toLowerCase()}.${p.g != null ? ` Bạn đoán ${val(p.m, p.g)}, lệch ${nf(Math.abs(p.g - r.b), M1.d)}.` : ""}</div>`;
    return `<div class="card"><b>${M1.n}, ngày ${day(p.date)}: ${DIR[p.dir].toLowerCase()}${p.g != null ? `, khoảng ${val(p.m, p.g)}` : ""}</b>${p.why ? `<p>${esc(p.why)}</p>` : ""}${res}${r.s === "wait" ? `<button class="btn alt" data-x="${i}">Xóa</button>` : ""}</div>`;
  }).join("") : ch.length ? "" : `<p class="muted">Chưa có dự đoán nào. Thêm một dự đoán để app tự chấm khi có số thật.</p>`;
  $$("[data-x]").forEach(b => b.onclick = () => { if (b.dataset.s) { mem.pred.splice(+b.dataset.x, 1); save(); real(); } else { b.dataset.s = 1; b.textContent = "Bấm lần nữa để xóa"; } });
}

/* ---------- Điều hướng ---------- */
function route() {
  const [a, b, c] = location.hash.replace(/^#\//, "").split("/");
  document.querySelectorAll(".tabs a").forEach(t => t.dataset.tab === (a === "tap" ? "tap" : "hoc") ? t.setAttribute("aria-current", "page") : t.removeAttribute("aria-current"));
  if (a === "tap") ({ quiz: () => quiz(c), viet: () => c ? writeOne(c) : writeList(), o: boxes, so: real }[b] || practice)();
  else b ? lessonView(b) : learn();
  window.scrollTo(0, 0);
}
Promise.all(["content/lessons.json", "content/practice.json", "data/market.json"].map(u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); })))
  .then(([c, p, m]) => { C = c; P = p; M = m; addEventListener("hashchange", route); route(); })
  .catch(() => { view(`<h1>Chưa tải được bài học</h1><p>Kiểm tra mạng rồi thử lại.</p><button class="btn" onclick="location.reload()">Thử lại</button>`); });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
