"use strict";
/* Mục Báo Cáo Kinh Tế. Báo cáo nằm trong data/bckt/, thêm bằng scripts/bckt.py */
const NUOC = { my: "Kinh tế Mỹ", vn: "Kinh tế Việt Nam" };
const BC = {};
let bcTab = "my";
const bcList = n => BC[n] ? Promise.resolve(BC[n]) : getJ(`data/bckt/${n}.json`).then(x => BC[n] = x);
const bcNew = (n, d) => !mem.bc[n + d.date] && Date.now() - Date.parse(d.date + "T00:00+07:00") < 2 * 864e5;
const bcDot = () => Promise.all(Object.keys(NUOC).map(bcList)).then(() => { document.getElementById("dot2").hidden = !Object.keys(NUOC).some(n => BC[n].some(d => bcNew(n, d))); }, () => {});

function pageBckt(n, date) {
  view(`<p>Đang tải…</p>`);
  const here = location.hash, alive = () => location.hash === here;
  const fail = () => { if (alive()) view(`<h1>Chưa tải được báo cáo</h1><p>Kiểm tra mạng rồi mở lại mục này.</p><a class="back" href="#/bckt">‹ Báo Cáo Kinh Tế</a>`); };
  if (NUOC[n]) bcTab = n;
  Promise.all(Object.keys(NUOC).map(bcList)).then(() => {
    if (!alive()) return;
    const d = date && BC[bcTab].find(x => x.date === date);
    if (date && !d) return fail();
    d ? bcDoc(bcTab, d) : bcHome();
  }).catch(fail);
}
function bcHome() {
  const l = BC[bcTab];
  view(`<h1>Báo Cáo Kinh Tế</h1><p class="m">Tin kinh tế 24 giờ qua, có bản mới mỗi sáng.</p>
<div class="seg" role="group" aria-label="Chọn nước">${Object.entries(NUOC).map(([k, t]) => `<button data-n="${k}" aria-pressed="${bcTab === k}">${t}</button>`).join("")}</div>
${l.map(d => `<a class="doc" href="#/bckt/${bcTab}/${esc(d.date)}"><span class="s m">${day(d.date)}, đọc khoảng ${+d.min} phút</span>${bcNew(bcTab, d) ? `<span class="new">Mới</span>` : ""}<b>${esc(d.title)}</b><span class="s m">${esc(d.lead)}</span></a>`).join("") || "<p>Chưa có báo cáo nào.</p>"}
<p class="s m" style="margin-top:24px">Báo cáo do Claude tổng hợp từ báo chí và trang chính thức, có thể sai sót. Nguồn nằm ở cuối mỗi bài. Để đọc và học, không phải khuyến nghị đầu tư.</p>`);
  $$("[data-n]").forEach(b => b.onclick = () => { bcTab = b.dataset.n; bcHome(); });
}
function bcDoc(n, d) {
  mem.bc[n + d.date] = 1; save(); bcDot();
  view(`<a class="back" href="#/bckt/${n}">‹ Báo Cáo Kinh Tế</a><iframe class="bc" title="${esc(d.title)}" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox" src="data/bckt/${n}/${d.date}.html"></iframe><a class="back" href="#/bckt/${n}">‹ Về danh sách</a>`);
  const f = $(".bc");
  f.onload = () => {
    const w = f.contentDocument; if (!w || !w.body) return;
    const fit = () => { f.style.height = Math.ceil(w.body.getBoundingClientRect().height) + "px"; };
    const ro = new ResizeObserver(fit); ro.observe(w.body); OBS.push(ro); fit();
    w.querySelectorAll("a[href]").forEach(a => {
      const h = a.getAttribute("href");
      if (h[0] === "#") a.onclick = e => { e.preventDefault(); const t = w.getElementById(decodeURIComponent(h.slice(1))); if (t) scrollTo(0, scrollY + f.getBoundingClientRect().top + t.getBoundingClientRect().top - 12); };
      else { a.target = "_blank"; a.rel = "noopener"; }
    });
  };
}
