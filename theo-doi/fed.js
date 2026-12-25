"use strict";
/* Mục Fed Phát Biểu. Bài dịch nằm trong data/fed/, tạo bằng scripts/fed.py */
const VOC = [
  ["all", "Tất cả", "Không ai đứng ngoài."], ["almost all, nearly all", "Gần như tất cả", "Chỉ thiếu một hai người."], ["the vast majority", "Đại đa số", "Rất đông, thường mạnh hơn “most”."],
  ["most", "Phần lớn", "Đông hơn hẳn phía còn lại."], ["a majority", "Quá nửa", "Hơn một nửa."], ["many", "Nhiều người", "Đông, nhưng không nói quá nửa."], ["a number of", "Không ít người", "Một nhóm đáng kể."],
  ["some", "Một số người", "Nhóm vừa."], ["several", "Dăm người", "Nhóm nhỏ, đông hơn “a few”."], ["a few", "Vài người", "Nhóm ít người."], ["a couple", "Một hai người", "Rất ít."], ["one", "Một người", "Ý kiến riêng lẻ."],
];
const VOC2 = [["generally", "Nhìn chung", "Ý chung của nhóm, không nói số người."], ["various", "Nhiều người khác nhau", "Ý kiến rải rác, không nói lên bên nào đông."]];
const KIND = { "thong-cao": "Thông cáo", "thuc-thi": "Ghi chú thực thi", "du-phong": "Dự phóng", "bien-ban": "Biên bản", "phat-bieu": "Phát biểu", "dieu-tran": "Điều trần", "chinh-sach": "Thông báo chính sách", "quy-dinh": "Quy định ngân hàng", "khac": "Thông báo khác" };
let FED = null, fedTab = "all";
const getJ = u => fetch(u).then(r => { if (!r.ok) throw 0; return r.json(); });
const fedList = () => FED ? Promise.resolve(FED) : getJ("data/fed/index.json").then(x => FED = x);
const isNew = d => !(mem.fed[d.id] || {}).read && Date.now() - Date.parse(d.added + "T00:00+07:00") < 8 * 864e5;
const fedDot = () => fedList().then(l => { document.getElementById("dot").hidden = !l.some(isNew); }, () => {});
const vocKey = en => { const w = en.toLowerCase().replace(/^the majority/, "a majority").replace(/^\d+|^two/, "one"); return [...VOC, ...VOC2].find(v => v[0].split(", ").some(k => w.startsWith(k))) ; };
const vocRows = me => VOC.map(v => `<div class="voc ${v === me ? "me" : ""}"><b lang="en">${v[0]}</b><span><b>${v[1]}</b><br><span class="s m">${v[2]}</span></span></div>`).join("");
const vocHtml = me => `<p class="s m">Xếp từ đông xuống ít. Càng đông càng mạnh. Fed không công bố số người chính xác cho từng từ.</p>${vocRows(me)}<h3>Từ không nói số người</h3>${VOC2.map(v => `<div class="voc ${v === me ? "me" : ""}"><b lang="en">${v[0]}</b><span><b>${v[1]}</b><br><span class="s m">${v[2]}</span></span></div>`).join("")}`;

function pageFed(id) {
  view(`<p>Đang tải…</p>`);
  const here = location.hash, alive = () => location.hash === here;
  const fail = () => { if (alive()) view(`<h1>Chưa tải được bài</h1><p>Kiểm tra mạng rồi mở lại mục này.</p><a class="back" href="#/fed">‹ Fed Phát Biểu</a>`); };
  if (id === "tu-vung") return fedVoc();
  if (id) return void (/^[a-z0-9]+$/.test(id) ? getJ(`data/fed/${id}.json`).then(d => alive() && fedDoc(d)) : Promise.reject()).catch(fail);
  fedList().then(() => alive() && fedHome()).catch(fail);
}
function fedHome() {
  const tab = k => k === "phat-bieu" || k === "dieu-tran" ? "say" : k === "quy-dinh" || k === "khac" ? "reg" : "fomc", l = FED.filter(d => fedTab === "all" || fedTab === tab(d.kind));
  view(`<h1>Fed Phát Biểu</h1><p class="m">Tài liệu từ trang chủ Fed, dịch sát nghĩa. Bấm vào câu để xem tiếng Anh gốc.</p>
<a class="btn alt" style="display:inline-block;text-decoration:none" href="#/fed/tu-vung">Bí kíp đọc biên bản FOMC</a>
<div class="seg" role="group" aria-label="Lọc">${[["all", "Tất cả"], ["fomc", "Họp FOMC"], ["say", "Phát biểu"], ["reg", "Quy định"]].map(([k, t]) => `<button data-f="${k}" aria-pressed="${fedTab === k}">${t}</button>`).join("")}</div>
${l.map(d => `<a class="doc" href="#/fed/${esc(d.id)}"><span class="s m">${KIND[d.kind]}, ${day(d.date)}</span>${isNew(d) ? `<span class="new">Mới</span>` : ""}<b>${esc(d.title)}</b><span class="s m">${esc(d.lead)}</span></a>`).join("") || "<p>Chưa có bài nào.</p>"}
<p class="s m" id="fc" style="margin-top:24px"></p><p class="s m">Bài do Claude dịch và tự kiểm tra mỗi sáng. Chỉ gồm tài liệu trên trang của Hội đồng Thống đốc, không có bài của các Fed khu vực. Khi cần chắc chắn, hãy đọc bản tiếng Anh. Để học, không phải khuyến nghị đầu tư.</p>`);
  getJ("data/fed/kiem-tra.json").then(x => { if ($("#fc")) $("#fc").textContent = `Claude kiểm tra trang Fed lần cuối: ${new Date(x.checked).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })}.`; }, () => {});
  $$("[data-f]").forEach(b => b.onclick = () => { fedTab = b.dataset.f; fedHome(); });
}
function fedVoc() {
  view(`<a class="back" href="#/fed">‹ Fed Phát Biểu</a><h1>Bí kíp đọc biên bản FOMC</h1><p>Fed không nói thẳng. Đọc từ chỉ số người để suy ra ý.</p>
<div class="sum"><p><b lang="en">participants</b>: người tham dự, tối đa 19 người gồm 7 thống đốc và 12 chủ tịch Fed khu vực, tính cả người không có phiếu.</p><p><b lang="en">members</b>: thành viên có quyền bỏ phiếu, tối đa 12 người.</p></div>
<h2>Bảng từ vựng</h2>${vocHtml()}
<h2>Bốn văn bản sau mỗi kỳ họp</h2><ul><li><b>Thông cáo:</b> quyết định lãi suất, ra ngay sau họp.</li><li><b>Ghi chú thực thi:</b> các mức IORB, SRF, ON RRP, ra cùng lúc.</li><li><b>Dự phóng:</b> chỉ có vào tháng 3, 6, 9, 12.</li><li><b>Biên bản:</b> ra khoảng ba tuần sau họp.</li></ul>
<h2>Thực hành</h2><p>Biên bản tháng 6/2026: tất cả giữ lãi, vài người thấy lý do để nâng, dăm người thấy lãi chưa đủ cao. Kết luận là gì?</p><a class="btn" style="display:inline-block;text-decoration:none" href="#/fed/fomcminutes20260617">Đọc và tự suy ra</a>`);
}
function fedDoc(d) {
  const m = mem.fed[d.id] = Object.assign({ text: "" }, mem.fed[d.id], { read: 1 }); save(); fedDot();
  const mark = s => esc(s).replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, (_, v, e) => `<button class="qw" data-e="${e}">${v}</button>`);
  let marks = 0;
  const body = d.parts.map(p => p.t === "h" ? `<h2>${esc(p.x)}</h2>` : p.t === "tom" ? `<div class="tom"><b>Tóm tắt, không phải bản dịch</b>${esc(p.x)}</div>`
    : p.t === "bang" ? `<div class="tw"><table><thead><tr>${p.r[0].map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>${p.r.slice(1).map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`
    : `<p>${p.s.map(([v, e]) => { marks += v.includes("[[") ? 1 : 0; return `<span class="sn" tabindex="0" role="button">${mark(v)}<span class="en" lang="en">${esc(e)}</span></span>`; }).join(" ")}</p>`).join("");
  view(`<a class="back" href="#/fed">‹ Fed Phát Biểu</a><p class="s m" style="margin:0">${KIND[d.kind]}, ${day(d.date)}</p><h1>${esc(d.title)}</h1><p class="s m">${[d.who, d.note].filter(Boolean).map(esc).join(". ")}</p>
<div class="sum"><b>Ý chính</b><ul style="margin-top:6px">${d.sum.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>
<div class="btns"><button class="btn alt" id="all" aria-pressed="false">Hiện tiếng Anh cả bài</button>${marks ? `<button class="btn alt" id="voc">Bảng từ chỉ số người</button>` : ""}</div>
<p class="s m">Bấm vào câu để xem tiếng Anh gốc.${marks ? " Bấm vào từ in đậm để xem nhóm đó đông hay ít." : ""}</p>
<div class="rd">${body}</div>
<h2>Kết luận: tự suy ra</h2><p>${esc(d.q)}</p><label for="ft">Ý của bạn</label><textarea id="ft" placeholder="Viết trước, rồi mở gợi ý để so."></textarea><div class="btns"><button class="btn" id="fh">So với gợi ý</button><button class="btn alt" id="fk">Lưu vào nhật ký</button></div><p id="fm" role="status" class="s"></p><div id="fg"></div>
<p class="s"><a href="${/^https:\/\/www\.federalreserve\.gov\//.test(d.url) ? esc(d.url) : "https://www.federalreserve.gov/"}" target="_blank" rel="noopener">Mở bản gốc trên trang Fed</a></p>`);
  $$(".sn").forEach(s => { const t = () => s.classList.toggle("on"); s.onclick = e => { if (!e.target.closest(".qw") && !String(getSelection())) t(); }; s.onkeydown = e => { if (e.target === s && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); t(); } }; });
  $$(".qw").forEach(b => b.onclick = () => { const v = vocKey(b.dataset.e), n = /^(\d+|two|one)\b/i.test(b.dataset.e); sheet(`<h2>${esc(b.textContent)}</h2><p><b lang="en">${esc(b.dataset.e)}</b></p>${n ? "<p>Con số chính xác, không cần đoán.</p>" : vocHtml(v)}`, () => dlg.querySelector(".me")?.scrollIntoView({ block: "center" })); });
  $("#all").onclick = e => { const on = $(".rd").classList.toggle("all"); e.target.setAttribute("aria-pressed", on); e.target.textContent = on ? "Ẩn tiếng Anh" : "Hiện tiếng Anh cả bài"; };
  if ($("#voc")) $("#voc").onclick = () => sheet(`<h2>Bảng từ chỉ số người</h2>${vocHtml()}`);
  $("#ft").value = m.text; $("#ft").oninput = e => { m.text = e.target.value; save(); };
  $("#fh").onclick = e => { const o = $("#fg").innerHTML; $("#fg").innerHTML = o ? "" : `<div class="sum"><b>Gợi ý</b><ul style="margin-top:6px">${d.hint.map(x => `<li>${esc(x)}</li>`).join("")}</ul></div>`; e.target.textContent = o ? "So với gợi ý" : "Ẩn gợi ý"; };
  $("#fk").onclick = () => { if (!m.text.trim()) { $("#fm").textContent = "Viết ý của bạn trước rồi hãy lưu."; return; } mem.log.push({ id: Date.now(), text: m.text.trim(), about: d.title }); $("#fm").textContent = save() ? "Đã lưu. Xem lại ở mục Thực hành." : "Trình duyệt không cho lưu. Hãy chép lại ý này."; };
}
