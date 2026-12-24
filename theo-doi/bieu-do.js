"use strict";
/* Biểu đồ đường: chạm hoặc rê để xem số từng ngày, bấm tên để ẩn hiện đường. */
const nf = (v, n = 1) => v.toLocaleString("vi-VN", { minimumFractionDigits: n, maximumFractionDigits: n });
const day = d => d.split("-").reverse().join("/");
const shift = (d, n) => { const t = new Date(d + "T00:00Z"); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
const T = d => Date.parse(d + "T00:00Z");
const SPAN = { "1 tháng": 31, "3 tháng": 92, "1 năm": 366, "Từ 2022": 1e5 };
const OBS = [];
function chart(el, { name, series, unit, dec, span = "3 tháng", off = [] }) {
  const hide = new Set(off);
  el.classList.add("ch");
  el.innerHTML = `<div class="seg" role="group" aria-label="Khoảng thời gian">${Object.keys(SPAN).map(k => `<button data-s="${k}">${k}</button>`).join("")}</div>${series.length > 1 ? `<div class="lg">${series.map((s, i) => `<button data-i="${i}" style="--c:${s.c}"><i></i>${s.n}</button>`).join("")}</div>` : ""}<div class="plot"><svg role="img" aria-label="${name}"></svg><div class="tip" hidden></div></div><details><summary>Xem dạng bảng</summary><div class="tw"></div></details>`;
  const svg = el.querySelector("svg"), tip = el.querySelector(".tip"), plot = el.querySelector(".plot");
  let geo;
  const draw = () => {
    const W = svg.clientWidth, H = 270; if (!W) return;
    el.querySelectorAll("[data-s]").forEach(b => b.setAttribute("aria-pressed", b.dataset.s === span));
    el.querySelectorAll("[data-i]").forEach(b => b.setAttribute("aria-pressed", !hide.has(+b.dataset.i)));
    const end = series.reduce((m, s) => { const d = s.p[s.p.length - 1][0]; return d > m ? d : m; }, "");
    const from = shift(end, -Math.min(SPAN[span], 3000));
    const on = series.map((s, i) => ({ ...s, i, q: s.p.filter(r => r[0] >= from) })).filter(s => !hide.has(s.i) && s.q.length);
    tip.hidden = true;
    const days = [...new Set(on.flatMap(s => s.q.map(r => r[0])))].sort();
    if (days.length < 2) { svg.innerHTML = `<text x="8" y="40">Chọn ít nhất một đường hoặc khoảng dài hơn.</text>`; geo = null; return; }
    const all = on.flatMap(s => s.q.map(r => r[1]));
    let lo = Math.min(...all), hi = Math.max(...all); if (hi - lo < 1e-9) { hi += 1; lo -= 1; }
    const raw = (hi - lo) / 4, p10 = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map(x => x * p10).find(x => x >= raw);
    lo = Math.floor(lo / step + 1e-9) * step; hi = Math.ceil(hi / step - 1e-9) * step;
    const td = step >= 1 ? 0 : Math.min(3, Math.ceil(-Math.log10(step) - 1e-9) + (String(+step.toPrecision(3)).includes("25") ? 1 : 0));
    const L = 14 + 7 * Math.max(nf(hi, td).length, nf(lo, td).length), R = 10, B = 26, t0 = T(days[0]), t1 = T(days[days.length - 1]);
    const X = d => L + (T(d) - t0) / (t1 - t0) * (W - L - R), Y = v => 10 + (hi - v) / (hi - lo) * (H - 10 - B);
    let g = "";
    for (let v = lo; v <= hi + step / 2; v += step) g += `<line class="g" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${nf(Math.abs(v) < step / 1e3 ? 0 : v, td)}</text>`;
    const nT = W > 560 ? 5 : 3;
    for (let i = 0; i <= nT; i++) { const d = days[Math.round(i * (days.length - 1) / nT)], long = t1 - t0 > 2e10; g += `<text x="${X(d)}" y="${H - 6}" text-anchor="${i ? i === nT ? "end" : "middle" : "start"}">${long ? day(d).slice(3) : day(d).slice(0, 5)}</text>`; }
    g += on.map(s => { let o = "", prev; for (const r of s.q) { o += `${o ? "L" : "M"}${X(r[0]).toFixed(1)} ${(s.step && prev != null ? Y(prev).toFixed(1) + "L" + X(r[0]).toFixed(1) + " " : "") + Y(r[1]).toFixed(1)}`; prev = r[1]; } return `<path class="l" d="${o}" style="stroke:${s.c}" ${s.dash ? `stroke-dasharray="${s.dash}"` : ""}/>`; }).join("");
    svg.innerHTML = g + `<line class="g" id="cx" y1="10" y2="${H - B}" style="stroke:var(--ink)" visibility="hidden"/>`;
    geo = { days, X, on, W, maps: on.map(s => new Map(s.q)) };
    const show = days.slice(-12).reverse();
    el.querySelector(".tw").innerHTML = `<table><thead><tr><th>Ngày</th>${on.map(s => `<th>${s.n}</th>`).join("")}</tr></thead><tbody>${show.map(d => `<tr><td>${day(d)}</td>${geo.maps.map(m => `<td>${m.has(d) ? nf(m.get(d), dec) : "–"}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  };
  const move = e => {
    if (!geo) return;
    const x = e.clientX - svg.getBoundingClientRect().left;
    let a = 0, b = geo.days.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; geo.X(geo.days[m]) < x ? a = m : b = m; }
    const d = geo.days[x - geo.X(geo.days[a]) < geo.X(geo.days[b]) - x ? a : b], px = geo.X(d), c = svg.querySelector("#cx");
    c.setAttribute("x1", px); c.setAttribute("x2", px); c.setAttribute("visibility", "visible");
    tip.innerHTML = `<b>${day(d)}</b>` + geo.on.map((s, i) => geo.maps[i].has(d) ? `<br><i style="--c:${s.c}"></i>${s.n}: <b>${nf(geo.maps[i].get(d), dec)}${unit}</b>` : "").join("");
    tip.hidden = false;
    tip.style.left = Math.max(0, Math.min(geo.W - tip.offsetWidth, px < geo.W / 2 ? px + 12 : px - tip.offsetWidth - 12)) + "px";
  };
  plot.onpointermove = move; plot.onpointerdown = move;
  plot.onpointerleave = () => { tip.hidden = true; svg.querySelector("#cx")?.setAttribute("visibility", "hidden"); };
  el.querySelectorAll("[data-s]").forEach(b => b.onclick = () => { span = b.dataset.s; draw(); });
  el.querySelectorAll("[data-i]").forEach(b => b.onclick = () => { const i = +b.dataset.i; hide.has(i) ? hide.delete(i) : hide.add(i); draw(); });
  const ro = new ResizeObserver(draw); ro.observe(plot); OBS.push(ro);
}
