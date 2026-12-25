"use strict";
const app = document.getElementById("app"), dlg = document.getElementById("dlg");
const KEY = "theo-doi-dong-tien";
let S, META, WED;
let mem = { log: [], cases: {}, fed: {}, bc: {} };
try { mem = Object.assign(mem, JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(mem)); return true; } catch (e) { return false; } };
const $ = s => app.querySelector(s), $$ = s => [...app.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const IDS = Object.keys(BOX);

/* ---------- Số liệu ---------- */
const lastRow = k => S[k][S[k].length - 1];
const at = (k, d) => { const r = S[k]; let a = 0, b = r.length - 1, o = null; while (a <= b) { const m = (a + b) >> 1; r[m][0] <= d ? (o = r[m], a = m + 1) : b = m - 1; } return o; };
const wedAt = d => WED.filter(x => x <= d).pop();
const mm = d => 100 * (d / 100) / (1 - d / 100 * 28 / 360);
const boxes = w => { const o = {}; for (const i of ["res", "tga", "rrp", "for"]) o[i] = at(BOX[i].k, w)[1]; o.total = at("total", w)[1]; o.oth = o.total - o.res - o.tga - o.rrp - o.for; return o; };
const sg = (v, n = 1) => { const t = nf(Math.abs(v), n); return (/[1-9]/.test(t) ? (v > 0 ? "+" : "−") : "") + t; };
const cls = v => Math.abs(v) < .05 ? "m" : v > 0 ? "up" : "dn";
const chg = (v, n = 1) => `<span class="d ${cls(v)}">${Math.abs(v) < .05 ? "" : v > 0 ? "▲ " : "▼ "}${sg(v, n)}</span>`;
const pct = v => nf(v, 2) + "%";
const bp = v => sg(Math.round(v * 100), 0) + " đcb";
const monthBack = d => { let [y, m, a] = d.split("-").map(Number); if (--m < 1) { m = 12; y--; } a = Math.min(a, new Date(Date.UTC(y, m, 0)).getUTCDate()); return `${y}-${String(m).padStart(2, "0")}-${String(a).padStart(2, "0")}`; };

/* ---------- Khung chung ---------- */
function view(h) { OBS.splice(0).forEach(o => o.disconnect()); app.innerHTML = h; }
function sheet(h, after) {
  dlg.innerHTML = `<button class="x" aria-label="Đóng">✕</button>${h}`;
  dlg.querySelector(".x").onclick = () => dlg.close();
  dlg.showModal(); dlg.scrollTop = 0; if (after) after();
}
dlg.onclick = e => { if (e.target === dlg) dlg.close(); };
dlg.onclose = () => { dlg.innerHTML = ""; };
const foot = () => `<p class="s m" style="margin-top:28px"><b>Ngày của số liệu:</b> ON RRP ${day(lastRow("rrp")[0])}, TGA ${day(lastRow("tga")[0])}, SOFR ${day(lastRow("sofr")[0])}, năm ô ${day(WED[WED.length - 1])}, MMF ${day(lastRow("mmf_total")[0])}. App đi lấy số lúc ${new Date(META.checked).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}, mỗi nguồn công bố theo nhịp riêng.${META.errors.length ? ` Đang dùng số cũ cho: ${esc(META.errors.join(", "))}.` : ""} Nguồn: Fed (H.4.1, qua FRED), New York Fed, Kho bạc Mỹ, OFR. Để học, không phải khuyến nghị đầu tư. <a href="../">Mở app học</a></p>`;

/* ---------- 5 ô ---------- */
const st = { mode: "week", end: null, a: null, b: null, open: false, text: "" };
const POS = { res: [50, 0], rrp: [17, 172], tga: [83, 158], for: [27, 372], oth: [76, 372] };
const PAIRS = [["rrp", "res"], ["rrp", "tga"], ["rrp", "oth"], ["rrp", "for"], ["res", "tga"], ["res", "for"], ["res", "oth"], ["tga", "for"], ["tga", "oth"], ["for", "oth"]];
function period() {
  if (st.mode === "day") {
    const d = S.tga.map(r => r[0]).filter(x => at("rrp", x)[0] === x);
    return { day: true, from: d[d.length - 2], to: d[d.length - 1] };
  }
  if (st.mode === "own") { const x = [wedAt(st.a), wedAt(st.b)].sort(); return { from: x[0], to: x[1] }; }
  const to = st.end || WED[WED.length - 1];
  return { from: st.mode === "week" ? WED[Math.max(0, WED.indexOf(to) - 1)] : wedAt(monthBack(to)) || WED[0], to };
}
const rateTag = (i, d) => ({ res: "IORB " + pct(at("iorb", d)[1]), rrp: "Lãi " + pct(at("onrrp", d)[1]), tga: "Không trả lãi", for: "Bám ON RRP", oth: "Tiền mặt 0%" })[i];
/* Ghép ô giảm với ô tăng theo tỷ lệ. Chỉ là một cách ghép có thể. */
function pairUp(dl) {
  const n = { ...dl, fed: -dl.total }; delete n.total;
  const src = Object.entries(n).filter(e => e[1] < 0), dst = Object.entries(n).filter(e => e[1] > 0), sum = dst.reduce((a, e) => a + e[1], 0);
  if (sum < .05) return [];
  return src.flatMap(([f, x]) => dst.map(([t, y]) => ({ f, t, v: -x * y / sum }))).filter(r => r.v > sum * .02).sort((a, b) => b.v - a.v);
}
const nameOf = i => i === "fed" ? "Fed" : BOX[i].n;
function wires(flows) {
  const map = $("#map"), svg = map.querySelector("svg"), W = map.clientWidth, c = {};
  $$("#map [data-b]").forEach(b => { c[b.dataset.b] = [b.offsetLeft, b.offsetTop + b.offsetHeight / 2, b.offsetWidth / 2, b.offsetHeight / 2]; });
  c.fed = [W / 2, 268, 60, 24];
  const edge = ([x, y, w, h], [X, Y]) => { const k = Math.min(w / Math.abs(X - x || 1e-6), h / Math.abs(Y - y || 1e-6)); return [x + (X - x) * k, y + (Y - y) * k]; };
  const path = (f, t, pad) => {
    const mid = (f + t).match(/rrptga|tgarrp/) ? [W / 2, 180] : [(c[f][0] + c[t][0]) / 2, (c[f][1] + c[t][1]) / 2];
    const p = edge(c[f], mid), q = edge(c[t], mid), l = Math.hypot(q[0] - mid[0], q[1] - mid[1]) || 1;
    return [`M${p}Q${mid} ${q[0] - (q[0] - mid[0]) / l * pad} ${q[1] - (q[1] - mid[1]) / l * pad}`, q, Math.atan2(q[1] - mid[1], q[0] - mid[0])];
  };
  const top = flows.length ? flows[0].v : 1;
  svg.innerHTML = PAIRS.map(([a, b]) => `<path class="wire" d="${path(a, b, 0)[0]}"/>`).join("") + flows.map(r => {
    const w = 2.5 + 6 * Math.sqrt(r.v / top), s = 7 + w, [d, q, an] = path(r.f, r.t, s);
    const pt = (k, o) => `${q[0] - Math.cos(an) * s * k - Math.sin(an) * o} ${q[1] - Math.sin(an) * s * k + Math.cos(an) * o}`;
    return `<path class="flow" style="stroke-width:${w}" d="${d}"/><path d="M${pt(0, 0)}L${pt(1, s * .6)}L${pt(1, -s * .6)}Z" fill="var(--acc)"/>`;
  }).join("");
}
function reading(p, A, B, dl) {
  const g = i => dl[i], moved = IDS.reduce((a, i) => a + Math.abs(g(i)), 0) / 2;
  const ord = [...IDS].sort((a, b) => g(b) - g(a)), hi = ord[0], lo = ord[4];
  const t = at("tgcr", p.to), io = at("iorb", p.to)[1], fl = at("onrrp", p.to)[1], gap = t[1] - io;
  const facts = [`Tổng năm ô ${Math.abs(dl.total) < .05 ? "gần như không đổi" : "đổi " + sg(dl.total) + " tỷ"}.`];
  if (g(hi) > .05) facts.push(`Tăng nhiều nhất: ${BOX[hi].n} (${sg(g(hi))} tỷ).`);
  if (g(lo) < -.05) facts.push(`Giảm nhiều nhất: ${BOX[lo].n} (${sg(g(lo))} tỷ).`);
  facts.push(`TGCR ngày ${day(t[0])} là ${pct(t[1])}, ${Math.abs(gap) < .005 ? "bằng IORB" : `${gap > 0 ? "cao" : "thấp"} hơn IORB ${bp(gap).slice(1)}`}.`);
  const inf = [];
  inf.push(Math.abs(dl.total) < moved * .25 ? "Tổng đổi ít so với từng ô, nên chủ yếu là tiền chuyển ô." : dl.total > 0 ? "Phần đáng kể đến từ Fed tăng tài sản (mua thêm hoặc cho vay)." : "Phần đáng kể đến từ Fed thu nhỏ tài sản.");
  if (g("tga") > 10 && g("res") < -10) inf.push("TGA tăng trong khi dự trữ giảm: hợp với việc Kho bạc hút tiền từ ngân hàng qua thuế hoặc bán nợ mới.");
  if (g("tga") < -10 && g("res") > 10) inf.push("TGA giảm trong khi dự trữ tăng: hợp với việc Kho bạc chi tiền ra.");
  if (g("rrp") < -10 && g("tga") > 10) inf.push("ON RRP giảm cùng lúc TGA tăng: một phần có thể do MMF mua T-bill mới.");
  inf.push(B.rrp < 20 ? `ON RRP còn ${nf(B.rrp)} tỷ: đệm gần cạn, TGA tăng dễ lấy thẳng từ dự trữ.` : `ON RRP còn ${nf(B.rrp, 0)} tỷ: vẫn có đệm đỡ cho dự trữ.`);
  inf.push(t[1] <= fl + .005 ? "TGCR sát hoặc dưới sàn: dấu hiệu tiền thừa." : gap > .005 ? "TGCR trên IORB: dấu hiệu tiền đang căng hơn." : gap > -.035 ? "TGCR sát IORB: tiền đủ dùng nhưng đệm mỏng." : "TGCR dưới IORB một khoảng: chưa thấy căng.");
  return `<h3>Số liệu cho thấy</h3><ul>${facts.map(x => `<li>${x}</li>`).join("")}</ul><h3>Có thể suy ra</h3><ul>${inf.map(x => `<li>${x}</li>`).join("")}</ul><h3>Chưa biết</h3><ul><li>Ai chuyển tiền cho ai. Số công khai chỉ có số dư từng ô.</li><li>Nguyên nhân chắc chắn. Hãy đối chiếu lịch thuế, đấu giá trái phiếu và cuối quý.</li></ul><p class="s m">Các ngưỡng trên là quy ước đọc nhanh của app.</p>`;
}
function pageO() {
  if (!st.b) { st.b = WED[WED.length - 1]; st.a = "2022-12-28"; }
  const p = period(), ix = WED.indexOf(p.to);
  let A, B, dl;
  if (p.day) {
    B = boxes(WED[WED.length - 1]); dl = {};
    for (const i of ["tga", "rrp"]) { B[i] = at(i, p.to)[1]; dl[i] = B[i] - at(i, p.from)[1]; }
  } else { A = boxes(p.from); B = boxes(p.to); dl = {}; for (const i of [...IDS, "total"]) dl[i] = B[i] - A[i]; }
  const same = p.from === p.to, flows = p.day || same ? [] : pairUp(dl), wk = day(WED[WED.length - 1]).slice(0, 5);
  view(`<h1>Đô la tại Fed</h1><p class="m">Năm ô thông nhau. Chỗ này rời ra thì chảy vào chỗ kia. Bấm vào ô để xem giải thích.</p>
<div class="seg" role="group" aria-label="So với">${[["day", "Ngày"], ["week", "Tuần"], ["month", "Tháng"], ["own", "Tự chọn"]].map(([k, t]) => `<button data-m="${k}" aria-pressed="${st.mode === k}">${t}</button>`).join("")}</div>
${st.mode === "own" ? `<div class="two"><div><label for="da" style="margin-top:0">Từ ngày</label><input type="date" id="da" min="${WED[0]}" max="${WED[WED.length - 1]}" value="${st.a}"></div><div><label for="db" style="margin-top:0">Đến ngày</label><input type="date" id="db" min="${WED[0]}" value="${st.b}"></div></div>` : ""}
<div class="nav2">${st.mode === "week" || st.mode === "month" ? `<button class="btn alt" id="pv" aria-label="Lùi một tuần" ${ix < 1 ? "disabled" : ""}>‹</button>` : ""}<p>${day(p.to)}<br><span class="s m" style="font-weight:400">so với ${day(p.from)}, tỷ USD</span></p>${st.mode === "week" || st.mode === "month" ? `<button class="btn alt" id="nx" aria-label="Tới một tuần" ${ix >= WED.length - 1 ? "disabled" : ""}>›</button>` : ""}</div>
${st.mode === "own" ? `<p class="s m">Đủ năm ô chỉ có số thứ Tư, nên app lấy thứ Tư gần nhất trước ngày bạn chọn.</p>` : ""}
<div id="map"><svg aria-hidden="true"></svg>${IDS.map(i => `<button class="box" data-b="${i}" style="--c:var(--${i});left:${POS[i][0]}%;top:${POS[i][1]}px"><b>${BOX[i].n}</b><span class="v">${nf(B[i], B[i] < 100 ? 1 : 0)}</span>${dl[i] == null ? `<span class="r">thứ Tư ${wk}</span>` : chg(dl[i])}<span class="r">${rateTag(i, p.to)}</span></button>`).join("")}<button id="fed">Fed ${nf(B.total, 0)}<br>${p.day ? "thứ Tư " + wk : sg(dl.total)}</button></div>
${p.day ? `<div class="warn"><p>Mỗi ngày chỉ có số ON RRP và TGA. Ba ô còn lại công bố theo tuần, nên chưa thể biết tiền từ TGA về ô nào trong ngày.</p></div>` : same ? `<div class="warn"><p>Hai ngày này rơi vào cùng một tuần số liệu. Chọn hai ngày cách xa hơn.</p></div>` :
  `<details><summary>Mũi tên: một cách ghép có thể</summary><p class="s">App nối ô giảm với ô tăng theo tỷ lệ. Đây là <b>suy luận</b>, vì số công khai không ghi tiền đi từ ô nào sang ô nào.</p>${flows.map(r => `<div class="kv"><span>${nameOf(r.f)} → ${nameOf(r.t)}</span><span>khoảng ${nf(r.v)} tỷ</span></div>`).join("") || "<p>Không có thay đổi đáng kể.</p>"}</details>
<h2>Bạn đọc thế nào?</h2><label for="tx">Tiền rời ô nào, vào ô nào, và vì sao?</label><textarea id="tx" placeholder="Viết ý của bạn trước, rồi mở gợi ý để so."></textarea><div class="btns"><button class="btn" id="hint">${st.open ? "Ẩn gợi ý" : "So với gợi ý"}</button><button class="btn alt" id="keep">Lưu vào nhật ký</button></div><p id="msg" role="status" class="s"></p><div id="rd">${st.open ? `<div class="sum">${reading(p, A, B, dl)}</div>` : ""}</div>`}
<h2>Năm ô theo thời gian</h2><p class="s m">Tỷ USD, số ngày thứ Tư.</p><div id="c1"></div>
<h2>Fed đang giữ gì?</h2><p class="s m">Tổng năm ô chỉ đổi khi Fed đổi quy mô tài sản. Tỷ USD.</p><div id="c2"></div>${foot()}`);
  const redo = () => { const y = scrollY; pageO(); scrollTo(0, y); };
  $$("[data-m]").forEach(b => b.onclick = () => { st.mode = b.dataset.m; st.open = false; st.text = ""; redo(); });
  $$("[data-b]").forEach(b => b.onclick = () => boxSheet(b.dataset.b));
  $("#fed").onclick = () => sheet(`<h2>Tổng tài sản Fed</h2><p>Khi Fed mua tài sản hoặc cho vay, nó tạo ra đô la mới tại Fed: tổng năm ô tăng. Khi trái phiếu đáo hạn mà Fed không mua lại, tổng giảm.</p><p>Fed mua thêm không có nghĩa dự trữ tăng đúng bằng số đó. Các ô khác có thể hút mất một phần.</p>`);
  const go = n => { st.end = WED[ix + n]; st.open = false; st.text = ""; redo(); };
  if ($("#pv")) { $("#pv").onclick = () => go(-1); $("#nx").onclick = () => go(1); }
  if ($("#da")) { $("#da").onchange = e => { if (e.target.value >= WED[0]) { st.a = e.target.value; st.open = false; redo(); } }; $("#db").onchange = e => { if (e.target.value >= WED[0]) { st.b = e.target.value; st.open = false; redo(); } }; }
  if ($("#tx")) {
    $("#tx").value = st.text; $("#tx").oninput = e => { st.text = e.target.value; };
    $("#hint").onclick = () => { st.open = !st.open; redo(); };
    $("#keep").onclick = () => {
      if (!st.text.trim()) { $("#msg").textContent = "Viết nhận định trước rồi hãy lưu."; return; }
      mem.log.push({ id: Date.now(), text: st.text.trim(), about: `${day(p.to)} so với ${day(p.from)}: ` + IDS.map(i => `${BOX[i].n} ${sg(dl[i])}`).join(", ") + " tỷ" });
      $("#msg").textContent = save() ? "Đã lưu. Xem lại ở mục Thực hành." : "Trình duyệt không cho lưu. Hãy chép lại nhận định này.";
    };
  }
  const ro = new ResizeObserver(() => wires(flows)); ro.observe($("#map")); OBS.push(ro);
  chart($("#c1"), { name: "Năm ô theo thời gian", unit: " tỷ", dec: 1, span: "Từ 2022", series: IDS.map(i => ({ n: BOX[i].n, c: `var(--${i})`, p: boxRows(i) })) });
  chart($("#c2"), { name: "Tài sản Fed", unit: " tỷ", dec: 0, span: "Từ 2022", series: [{ n: "Trái phiếu Kho bạc", c: "var(--res)", p: S.ust_w }, { n: "Trong đó T-bill", c: "var(--tga)", p: S.bills_w }, { n: "Trái phiếu nhà ở (MBS)", c: "var(--rrp)", p: S.mbs_w }] });
}
const boxRows = i => i === "oth" ? WED.map(w => [w, Math.round(boxes(w).oth * 10) / 10]) : S[BOX[i].k];
function boxSheet(i) {
  const b = BOX[i], daily = i === "tga" || i === "rrp";
  sheet(`<h2>${b.n}</h2><p>${b.is} ${b.rate}</p><div class="two"><div><b>Thường tăng khi</b><ul>${b.up.map(x => `<li>${x}</li>`).join("")}</ul></div><div><b>Thường giảm khi</b><ul>${b.dn.map(x => `<li>${x}</li>`).join("")}</ul></div></div><div class="sum"><p>${b.see}</p></div><div class="warn"><p><b>Dễ nhầm:</b> ${b.trap}</p></div><p class="s m">${daily ? "Số cuối mỗi ngày làm việc" : "Số ngày thứ Tư"}, tỷ USD.</p><div id="cb"></div>`,
    () => chart(dlg.querySelector("#cb"), { name: b.n, unit: " tỷ", dec: 1, span: "1 năm", series: [{ n: b.n, c: `var(--${i})`, p: daily ? S[i] : boxRows(i) }] }));
}

/* ---------- Sơ đồ tầng ---------- */
const TIP = {
  policy: ["Khung lãi suất và IORB", "Fed đặt khung mục tiêu cho EFFR, rồi dùng IORB và ON RRP để giữ lãi trong khung. IORB là mốc neo, vì ngân hàng ít có lý do cho vay rẻ hơn mức Fed trả."],
  total: ["Tổng tài sản Fed", "Tăng khi Fed mua tài sản hoặc cho vay. Tổng tăng 1 đồng mà các ô khác đứng yên thì dự trữ tăng 1 đồng."],
  issue: ["Kho bạc phát hành ròng", "Bán nợ mới trừ nợ cũ đáo hạn, chỉ tính chứng khoán bán ra thị trường. Số dương: Kho bạc hút tiền về TGA và dealer có thêm trái phiếu cần vay repo để giữ. Phần Fed đổi trái phiếu đáo hạn lấy trái phiếu mới cũng nằm trong số này."],
  repo: ["Repo qua đêm", "Nơi tiền mặt gặp trái phiếu. Lãi repo vượt IORB là dấu hiệu tiền bớt dồi dào. SRF là cửa vay dự phòng của Fed: SRF bằng 0 mà SOFR cao vẫn có thể xảy ra, vì không phải ai cũng vào được và có người ngại dùng."],
  dealer: ["Primary dealer", "Số trái phiếu Kho bạc dealer giữ ròng, không gồm trái phiếu chống lạm phát (TIPS). Dealer thường vay repo để có tiền giữ số này. Ôm càng nhiều, nhu cầu repo càng lớn. Số công bố chậm hơn một tuần."],
  mmf: ["Ba cửa của MMF", "MMF đặt phần lớn tiền vào ba cửa: ON RRP, repo tư nhân và nợ Kho bạc (gồm T-bill và các loại khác). Tiền nghiêng về cửa trả lãi tốt hơn. Số lấy từ OFR, cuối mỗi tháng."],
};
function pageTang() {
  const to = WED[WED.length - 1], from = WED[WED.length - 2], A = boxes(from), B = boxes(to), d = i => B[i] - A[i];
  const span = `${day(to).slice(0, 5)} so với ${day(from)}`;
  const io = lastRow("iorb"), ce = lastRow("ceiling")[1], so = lastRow("sofr"), tg = lastRow("tgcr"), s9 = lastRow("sofr99"), sr = lastRow("srf"), de = S.dealer, d1 = de[de.length - 1], d0 = de[de.length - 2];
  const nd = lastRow("net_bill")[0], ns = shift(nd, -6), net = k => S[k].filter(r => r[0] >= ns).reduce((a, r) => a + r[1], 0), nb = net("net_bill"), nc = net("net_coupon");
  const md = lastRow("mmf_total")[0], mt = at("mmf_total", md)[1], M = k => { const r = at(k, md); return r && r[0] === md ? r[1] : null; }, mr = M("mmf_repo"), mf = mr == null ? null : M("mmf_fed") || 0, mu = M("mmf_ust");
  const mo = MMF_OTHER.map(o => ({ ...o, v: M(o.k) })), ms = mo.some(o => o.v == null) ? null : mo.reduce((a, o) => a + o.v, 0);
  const other = `${mo.map(o => `<div class="mo"><div class="kv"><span><b>${o.n}</b></span><span>${o.v == null ? "chưa có" : nf(o.v, 0) + " tỷ"}</span></div><p class="s">${o.x} <span class="m">${o.y}</span></p><p class="s m">Mã số liệu OFR: ${o.src}</p></div>`).join("")}${ms == null ? "" : `<div class="kv"><span><b>Cộng tài sản khác</b></span><span>${nf(ms, 0)} tỷ</span></div>`}<p class="s m">Nguồn: <a href="${OFR_URL}" target="_blank" rel="noopener">OFR, U.S. Money Market Fund Data Release</a>, tổng hợp từ báo cáo N-MFP mà các quỹ nộp cho Ủy ban Chứng khoán Mỹ (SEC). Kỳ ${day(md)}.</p>`;
  const card = (id, c, t, v, x, s, old) => `<button class="tc" data-t="${id}" style="--c:${c}"><b>${t}</b><span class="v">${v}</span>${x || ""}<small class="${old ? "old" : ""}">${s}</small></button>`;
  const link = t => `<div class="link">${t}</div>`;
  view(`<h1>Sơ đồ tầng</h1><p class="m">Từ lãi suất Fed đến repo, dealer và MMF. Bấm vào từng thẻ để đọc giải thích.</p>
<h2>1. Chính sách Fed</h2><div class="tier" style="--n:1">${card("policy", "var(--nav)", "Khung mục tiêu và IORB", `${nf(ce - .25, 2)}–${pct(ce)}`, `<span class="d">IORB ${pct(io[1])}</span>`, `Có hiệu lực từ ${day(io[0])}`)}</div>
${link("IORB neo lãi cho dự trữ và repo")}
<h2 style="margin-top:8px">2. Bảng cân đối Fed</h2><p class="s m">Số ngày thứ Tư, ${span}, tỷ USD.</p>
<div class="tier">${card("total", "var(--nav)", "Tổng tài sản Fed", nf(B.total, 0), chg(d("total")), "Mẫu số chung của năm ô")}${["tga", "rrp", "for", "oth"].map(i => card("b-" + i, `var(--${i})`, BOX[i].n, nf(B[i], B[i] < 100 ? 1 : 0), chg(d(i)), { tga: "Tiền của Kho bạc", rrp: "MMF gửi tại Fed", for: "Nước ngoài gửi tại Fed", oth: "Chủ yếu là tiền mặt" }[i])).join("")}</div>
${link("Ô khác phình ra thì dự trữ xẹp")}
<h2 style="margin-top:8px">3. Dự trữ ngân hàng</h2><div class="tier" style="--n:1">${card("b-res", "var(--res)", "Dự trữ", nf(B.res, 0), chg(d("res")), span)}</div>
<div class="sum eq"><p><b>Vì sao dự trữ đổi ${sg(d("res"))} tỷ?</b></p><div class="kv"><span>Fed tăng hoặc giảm tài sản</span><span class="${cls(d("total"))}">${sg(d("total"))}</span></div>${["tga", "rrp", "for", "oth"].map(i => `<div class="kv"><span>${BOX[i].n} ${Math.abs(d(i)) < .05 ? "gần như không đổi" : d(i) > 0 ? "tăng, hút bớt" : "giảm, trả lại"}</span><span class="${cls(-d(i))}">${sg(-d(i))}</span></div>`).join("")}<div class="kv"><span><b>Dự trữ</b></span><span>${sg(d("res"))}</span></div></div>
${link("Dự trữ là nguồn tiền cho repo")}
<h2 style="margin-top:8px">4. Repo, Kho bạc và dealer</h2><div class="tier">${card("repo", "var(--tga)", "Repo qua đêm", "SOFR " + pct(so[1]), `<span class="d">${bp(so[1] - at("iorb", so[0])[1])} so với IORB</span>`, `TGCR ${pct(tg[1])}, 1% cao nhất ${pct(s9[1])}, ngày ${day(so[0]).slice(0, 5)}`)}${card("repo", "var(--dn)", "Vay SRF", nf(sr[1], sr[1] < 1 ? 3 : 1) + " tỷ", "", `Ngày ${day(sr[0])}`)}${card("issue", "var(--for)", "Phát hành ròng", sg(nb + nc) + " tỷ", `<span class="d m">T-bill ${sg(nb)}, còn lại ${sg(nc)}</span>`, `Cộng từ ${day(ns).slice(0, 5)} đến ${day(nd)}`)}${card("dealer", "var(--oth)", "Dealer giữ ròng", nf(d1[1], 0) + " tỷ", chg(d1[1] - d0[1]), `${day(d1[0]).slice(0, 5)} so với ${day(d0[0])}${T(so[0]) - T(d1[0]) > 1e9 ? ", số cũ" : ""}`, T(so[0]) - T(d1[0]) > 1e9)}</div>
${link("Dealer vay, MMF cho vay")}
<h2 style="margin-top:8px">5. MMF đang để tiền ở đâu?</h2><p class="s m">Số cuối tháng ${day(md).slice(3)}. Ba cửa chính cộng tài sản khác bằng tổng ${nf(mt, 0)} tỷ USD.</p>
<div class="tier">${[["ON RRP", mf, "var(--rrp)"], ["Repo tư nhân", mr != null && mf != null ? mr - mf : null, "var(--res)"], ["Nợ Kho bạc", mu, "var(--for)"], ["Tài sản khác", ms, "var(--oth)"]].map(([t, v, c]) => card(t === "Tài sản khác" ? "mmfo" : "mmf", c, t, v == null ? "chưa có" : nf(v, 0), "", v == null ? "" : nf(v / mt * 100, 0) + "% tài sản")).join("")}</div>
<h3>Tài sản khác gồm những gì?</h3>${other}<h3>Thay đổi qua thời gian</h3><p class="s m">Tỷ USD, số cuối tháng. Bốn đường vẽ riêng, không cộng dồn.</p><div id="c3"></div>${foot()}`);
  $$("[data-t]").forEach(b => b.onclick = () => { const t = b.dataset.t; t === "mmfo" ? sheet(`<h2>Tài sản khác của MMF</h2><p>Phần tiền MMF không đặt ở ON RRP, repo tư nhân hay nợ Kho bạc.</p>${other}`) : t.startsWith("b-") ? boxSheet(t.slice(2)) : sheet(`<h2>${TIP[t][0]}</h2><p>${TIP[t][1]}</p>`); });
  /* Tháng OFR không ghi khoản nào với Fed: các đối tác khác cộng lại đã đủ tổng repo, nên ON RRP bằng 0 */
  const fed = new Map(S.mmf_repo.map(r => [r[0], 0])); S.mmf_fed.forEach(r => fed.set(r[0], r[1]));
  const oth = S.mmf_agency.filter(r => MMF_OTHER.every(o => (at(o.k, r[0]) || [])[0] === r[0])).map(r => [r[0], Math.round(MMF_OTHER.reduce((a, o) => a + at(o.k, r[0])[1], 0) * 10) / 10]);
  chart($("#c3"), { name: "MMF để tiền ở đâu", unit: " tỷ", dec: 0, span: "Từ 2022", series: [{ n: "Repo tư nhân", c: "var(--res)", p: S.mmf_repo.map(r => [r[0], Math.round((r[1] - fed.get(r[0])) * 10) / 10]) }, { n: "ON RRP", c: "var(--rrp)", p: [...fed] }, { n: "Nợ Kho bạc", c: "var(--for)", p: S.mmf_ust }, { n: "Tài sản khác", c: "var(--oth)", p: oth }] });
}

/* ---------- Lãi suất ---------- */
let rd = null;
const daily = k => S.tgcr.map(r => [r[0], at(k, r[0])[1]]);
function pageLai() {
  const newest = lastRow("tgcr")[0]; rd = rd || newest;
  const d = at("tgcr", rd)[0], v = { bill: mm(at("bill4w", d)[1]) };
  for (const k of ["ceiling", "sofr99", "sofr", "iorb", "tgcr", "effr", "onrrp"]) v[k] = at(k, d)[1];
  const ks = Object.keys(RATE).sort((a, b) => v[b] - v[a]), lo = Math.min(...ks.map(k => v[k])), hi = Math.max(...ks.map(k => v[k]));
  const doors = l => { l.sort((a, b) => b[1] - a[1]); const tie = l[0][1] - l[1][1] < .005; return `<div class="door">${l.map(([n, x], i) => `<div class="${!i && !tie ? "win" : ""}"><span>${n}</span><span>${pct(x)}</span></div>`).join("")}</div><p>${tie ? "Hai cửa ngang nhau." : `${l[0][0]} cao hơn ${bp(l[0][1] - l[1][1]).slice(1)}, nên về lãi thì tiền nghiêng sang cửa này.`}</p>`; };
  view(`<h1>Các mức lãi suất</h1><p class="m">1 đcb (điểm cơ bản) = 0,01%. Bấm vào từng lãi suất để đọc giải thích.</p>
<label for="rdate">Xem ngày</label><input type="date" id="rdate" min="${S.tgcr[0][0]}" max="${newest}" value="${d}"><div class="btns"><button class="btn alt" data-d="${newest}">Mới nhất</button><button class="btn alt" data-d="2026-10-16">16/10/2026</button><button class="btn alt" data-d="2022-12-30">30/12/2022</button></div>
<h2>Thang lãi suất ngày ${day(d)}</h2>${ks.map(k => `<button class="lad" data-k="${k}" style="--c:${RATE[k].c}"><span class="t"><b>${RATE[k].n}</b><span>${pct(v[k])}</span></span><span class="bar"><i style="left:${3 + 94 * (v[k] - lo) / (hi - lo || 1)}%"></i></span></button>`).join("")}
<h2>Nước chảy chỗ trũng</h2><p><b>Ai vào được Fed (như MMF):</b> so ON RRP với TGCR.</p>${doors([["ON RRP", v.onrrp], ["Repo, TGCR", v.tgcr]])}<p><b>Ai không vào được:</b> so TGCR với T-bill 4 tuần.</p>${doors([["Repo, TGCR", v.tgcr], ["T-bill 4 tuần", v.bill]])}
<div class="warn"><p>Lãi chỉ cho biết tiền <b>muốn</b> chảy đi đâu. Kỳ hạn, hạn mức và sổ sách cuối quý có thể giữ tiền lại. Muốn biết tiền có chảy thật không, xem số dư các ô.</p></div>
<h2>Repo so với IORB</h2><p class="s m">Đơn vị đcb. Trên 0 là repo đắt hơn mức Fed trả cho dự trữ, dấu hiệu tiền bớt dồi dào.</p><div id="c5"></div>
<h2>Lãi suất theo thời gian</h2><p class="s m">Đơn vị %. T-bill đã quy đổi về cách tính của repo.</p><div id="c4"></div>${foot()}`);
  const set = x => { rd = x; const y = scrollY; pageLai(); scrollTo(0, y); };
  $$("[data-d]").forEach(b => b.onclick = () => set(b.dataset.d));
  $("#rdate").onchange = e => { const x = e.target.value; if (x >= S.tgcr[0][0]) set(x); };
  $$("[data-k]").forEach(b => b.onclick = () => sheet(`<h2>${RATE[b.dataset.k].n}</h2><p>${RATE[b.dataset.k].x}</p><p>Ngày ${day(d)}: <b>${pct(v[b.dataset.k])}</b>, so với IORB ${bp(v[b.dataset.k] - v.iorb)}.</p>`));
  const sp = k => S[k].map(r => [r[0], Math.round((r[1] - at("iorb", r[0])[1]) * 100)]);
  chart($("#c5"), { name: "Repo so với IORB", unit: " đcb", dec: 0, span: "3 tháng", series: [{ n: "TGCR − IORB", c: "var(--res)", p: sp("tgcr") }, { n: "SOFR − IORB", c: "var(--tga)", p: sp("sofr") }] });
  chart($("#c4"), { name: "Lãi suất theo thời gian", unit: "%", dec: 2, span: "3 tháng", off: [2], series: [{ n: "TGCR", c: "var(--res)", p: S.tgcr }, { n: "SOFR", c: "var(--tga)", p: S.sofr }, { n: "EFFR", c: "var(--rrp)", p: S.effr }, { n: "T-bill 4 tuần", c: "var(--for)", p: S.bill4w.map(r => [r[0], +mm(r[1]).toFixed(3)]) }, { n: "Trần", c: "var(--mut)", dash: "2 4", step: 1, p: daily("ceiling") }, { n: "IORB", c: "var(--mut)", step: 1, p: daily("iorb") }, { n: "Sàn ON RRP", c: "var(--mut)", dash: "7 4", step: 1, p: daily("onrrp") }] });
}

/* ---------- Thực hành ---------- */
const GM = { tgcr: ["TGCR", "%", 2, .005], sofr: ["SOFR", "%", 2, .005], rrp: ["ON RRP", " tỷ", 1, 1], tga: ["TGA", " tỷ", 1, 1], res_w: ["Dự trữ, số thứ Tư", " tỷ", 0, 5] };
const DIR = { up: "tăng", flat: "đi ngang", dn: "giảm" };
function score(g) {
  const s = S[g.m], b = at(g.m, g.date), a = at(g.m, g.base);
  if (lastRow(g.m)[0] < g.date) return `<p class="m s">Đang chờ số ngày ${day(g.date)}.</p>`;
  const x = b[1] - a[1], r = Math.abs(x) < GM[g.m][3] ? "flat" : x > 0 ? "up" : "dn", ok = r === g.dir, u = GM[g.m];
  return `<div class="${ok ? "sum" : "warn"}"><p><b>${ok ? "Đúng hướng" : "Chưa đúng hướng"}.</b> ${nf(a[1], u[2])} (${day(a[0])}) → ${nf(b[1], u[2])}${u[1]} (${day(b[0])}): ${DIR[r]}.</p></div>`;
}
let ci = null;
function pageHanh() {
  const order = [...CASE.keys()].sort((a, b) => (mem.cases[a] ?? -1) - (mem.cases[b] ?? -1)); if (ci == null) ci = order[0];
  const right = Object.values(mem.cases).filter(x => x === 1).length;
  view(`<h1>Thực hành</h1><p class="m">Đoán trước, xem đáp án sau. Bạn đã đúng ${right} trên ${CASE.length} tình huống.</p>
<h2>Thử tình huống</h2><div id="cs"></div>
<h2>Đọc một tuần bất kỳ</h2><p>App chọn ngẫu nhiên một tuần từ 2022. Bạn tự đọc năm ô rồi mới mở gợi ý.</p><button class="btn" id="rand">Chọn tuần cho mình</button>
<h2>Nhật ký nhận định</h2><label for="jt">Nhận định hôm nay</label><textarea id="jt" placeholder="Ví dụ: TGCR sẽ tăng vì cuối năm dealer thu hẹp sổ sách."></textarea>
<div class="two"><div><label for="jm">Chỉ số dự đoán</label><select id="jm"><option value="">Không dự đoán</option>${Object.entries(GM).map(([k, x]) => `<option value="${k}">${x[0]}</option>`).join("")}</select></div><div><label for="jd">Hướng</label><select id="jd"><option value="up">Tăng</option><option value="flat">Đi ngang</option><option value="dn">Giảm</option></select></div></div>
<label for="jw">Đến ngày</label><input type="date" id="jw"><p class="s m">So với số mới nhất hiện có. App tự chấm khi có số của ngày đó.</p><p id="je" role="alert" class="s dn"></p><button class="btn" id="js">Lưu nhận định</button>
<div id="jl">${mem.log.length ? [...mem.log].reverse().map(e => `<div class="ent"><p class="s m">${new Date(e.id).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}${e.about ? "<br>" + esc(e.about) : ""}</p><p>${esc(e.text)}</p>${e.g ? `<p><b>Dự đoán: ${GM[e.g.m][0]} ${DIR[e.g.dir]} đến ngày ${day(e.g.date)}</b></p>${score(e.g)}` : ""}<button class="btn alt" data-x="${e.id}">Xóa</button></div>`).join("") : `<p class="m" style="margin-top:14px">Chưa có nhận định nào.</p>`}</div>
<details><summary>Sao lưu nhật ký</summary><p class="s">Nhật ký chỉ nằm trên máy này. Chép đoạn dưới để giữ lại, hoặc dán đoạn đã chép từ máy khác rồi bấm Khôi phục.</p><textarea id="bk" aria-label="Dữ liệu sao lưu"></textarea><div class="btns"><button class="btn alt" id="bc">Lấy bản sao lưu</button><button class="btn alt" id="br">Khôi phục</button></div><p id="bm" role="status" class="s"></p></details>${foot()}`);
  const pick = {}, q = CASE[ci];
  $("#cs").innerHTML = `<div class="ent"><p><b>${q.q}</b></p><p class="s m">Ô nào tăng, ô nào giảm?</p>${IDS.map(i => `<div class="opt"><b>${BOX[i].n}</b><div class="seg" role="group" aria-label="${BOX[i].n}">${[[-1, "Giảm"], [0, "Giữ"], [1, "Tăng"]].map(([v, t]) => `<button data-i="${i}" data-v="${v}" aria-pressed="${!v}">${t}</button>`).join("")}</div></div>`).join("")}<div class="btns"><button class="btn" id="ck">Kiểm tra</button><button class="btn alt" id="nxc">Tình huống khác</button></div><div id="fb" role="status"></div></div>`;
  $$("#cs [data-i]").forEach(b => b.onclick = () => { pick[b.dataset.i] = +b.dataset.v; $$(`#cs [data-i=${b.dataset.i}]`).forEach(x => x.setAttribute("aria-pressed", x === b)); });
  $("#ck").onclick = () => {
    const bad = IDS.filter(i => (pick[i] || 0) !== (q.a[i] || 0)), t = Object.values(q.a).reduce((a, x) => a + x, 0);
    mem.cases[ci] = bad.length ? 0 : 1; save(); $("#ck").disabled = true;
    $$("#cs [data-i]").forEach(b => { b.disabled = true; if (+b.dataset.v === (q.a[b.dataset.i] || 0)) b.classList.add("ok"); });
    $("#fb").innerHTML = `<div class="${bad.length ? "warn" : "sum"}"><p><b>${bad.length ? "Xem lại: " + bad.map(i => BOX[i].n).join(", ") : "Đúng"}.</b> ${q.why}</p><p><b>Tổng năm ô: ${t > 0 ? "tăng, Fed bơm thêm" : t < 0 ? "giảm, tiền biến mất khỏi Fed" : "không đổi"}.</b></p></div>`;
  };
  $("#nxc").onclick = () => { const o = order.filter(i => i !== ci), low = o.filter(i => mem.cases[i] !== 1), l = low.length ? low : o; ci = l[Math.floor(Math.random() * l.length)]; const y = scrollY; pageHanh(); scrollTo(0, y); };
  $("#rand").onclick = () => { Object.assign(st, { mode: "week", end: WED[1 + Math.floor(Math.random() * (WED.length - 1))], open: false, text: "" }); location.hash = "#/o"; };
  $("#js").onclick = () => {
    const text = $("#jt").value.trim(), m = $("#jm").value, date = $("#jw").value;
    const base = m && lastRow(m)[0], wd = date && new Date(date + "T00:00Z").getUTCDay();
    const err = !text ? "Viết nhận định trước." : m && !date ? "Chọn ngày để app chấm dự đoán." : m && date <= base ? `Chọn ngày sau ${day(base)}, vì ngày đó đã có số.` : m && (wd === 0 || wd === 6) ? "Cuối tuần không có số. Chọn ngày khác." : "";
    if (err) { $("#je").textContent = err; return; }
    mem.log.push({ id: Date.now(), text, g: m ? { m, dir: $("#jd").value, date, base } : null });
    if (!save()) { mem.log.pop(); $("#je").textContent = "Trình duyệt không cho lưu. Hãy chép lại nhận định này."; return; }
    const y = scrollY; pageHanh(); scrollTo(0, y);
  };
  $$("[data-x]").forEach(b => b.onclick = () => { if (!b.dataset.s) { b.dataset.s = 1; b.textContent = "Bấm lần nữa để xóa"; return; } mem.log = mem.log.filter(e => e.id !== +b.dataset.x); save(); const y = scrollY; pageHanh(); scrollTo(0, y); });
  $("#bc").onclick = async () => { $("#bk").value = JSON.stringify(mem); try { await navigator.clipboard.writeText($("#bk").value); $("#bm").textContent = "Đã chép. Dán vào Ghi chú hoặc Zalo của bạn để giữ."; } catch (e) { $("#bk").select(); $("#bm").textContent = "Chọn hết đoạn trên và chép lại."; } };
  $("#br").onclick = () => {
    try {
      const x = JSON.parse($("#bk").value);
      const good = Array.isArray(x.log) && x.log.every(e => typeof e.id === "number" && typeof e.text === "string" && (!e.g || (GM[e.g.m] && DIR[e.g.dir] && /^\d{4}-\d\d-\d\d$/.test(e.g.date) && /^\d{4}-\d\d-\d\d$/.test(e.g.base))));
      if (!good) throw 0;
      const have = new Set(mem.log.map(e => e.id)); mem.log = [...mem.log, ...x.log.filter(e => !have.has(e.id))].sort((a, b) => a.id - b.id);
      for (const i of CASE.keys()) if (x.cases && x.cases[i] === 1) mem.cases[i] = 1;
      for (const [k, v] of Object.entries(x.fed || {})) if (v && typeof v === "object" && !(mem.fed[k] && mem.fed[k].text)) mem.fed[k] = { read: 1, text: String(v.text || "") };
      save(); pageHanh();
    } catch (e) { $("#bm").textContent = "Đoạn này không đúng định dạng sao lưu."; }
  };
}

/* ---------- Chạy ---------- */
const PAGES = { o: pageO, tang: pageTang, lai: pageLai, hanh: pageHanh, fed: pageFed, bckt: pageBckt };
function route() {
  const [k, sub, sub2] = location.hash.replace(/^#\//, "").split("/"), p = PAGES[k] ? k : "o";
  document.querySelectorAll("nav a").forEach(a => a.dataset.tab === p ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  if (dlg.open) dlg.close();
  PAGES[p](sub, sub2); scrollTo(0, 0);
}
fetch("data/flow.json").then(r => { if (!r.ok) throw 0; return r.json(); }).then(j => { S = j.series; META = j; WED = S.total.map(r => r[0]).filter(d => ["res_w", "tga_w", "rrp_w", "for_w"].every(k => at(k, d) && at(k, d)[0] === d)); })
  .then(() => { addEventListener("hashchange", route); route(); fedDot(); bcDot(); }, () => { app.innerHTML = `<h1>Chưa tải được số liệu</h1><p>Kiểm tra mạng rồi thử lại.</p><button class="btn" onclick="location.reload()">Thử lại</button>`; });
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
