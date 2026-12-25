"use strict";
/* Lời giải thích và tình huống. Sửa chữ ở đây, không cần đụng app.js */
const BOX = {
  res: { n: "Dự trữ", k: "res_w", is: "Tài khoản của các ngân hàng mở tại Fed.", rate: "Fed trả lãi IORB.",
    up: ["Fed mua tài sản hoặc cho vay qua SRF", "Kho bạc chi tiêu, tiền từ TGA về ngân hàng", "MMF rút khỏi ON RRP để cho vay repo"],
    dn: ["Doanh nghiệp, người dân nộp thuế", "Khách trong nước mua trái phiếu mới", "Dân rút tiền mặt"],
    see: "Đây là ô nhận phần còn lại: bốn ô kia phình ra mà tổng không đổi thì dự trữ phải xẹp.",
    trap: "Một ngân hàng gửi tiền của khách vào tài khoản của mình tại Fed không làm tổng dự trữ tăng. Tiền đó vốn đã là dự trữ, chỉ đổi từ ngân hàng này sang ngân hàng khác." },
  tga: { n: "TGA", k: "tga_w", is: "Tài khoản thanh toán của Kho bạc Mỹ tại Fed. Tiền thuế và tiền bán nợ mới chảy vào đây.", rate: "Fed không trả lãi cho TGA.",
    up: ["Kỳ nộp thuế", "Bán nợ mới nhiều hơn trả nợ cũ"], dn: ["Kho bạc chi lương, trợ cấp, trả lãi", "Trả nợ đáo hạn nhiều hơn bán mới"],
    see: "TGA tăng thường hút tiền từ dự trữ. Khi ON RRP còn đầy, một phần có thể lấy từ ON RRP.",
    trap: "TGA lên xuống theo mùa thuế. Một tuần tăng mạnh chưa phải xu hướng." },
  rrp: { n: "ON RRP", k: "rrp_w", is: "Nơi quỹ thị trường tiền tệ (MMF) và một số đối tác gửi tiền qua đêm tại Fed.", rate: "Lãi do Fed đặt, là sàn mềm của lãi repo.",
    up: ["Lãi repo thấp hơn lãi ON RRP", "Cuối quý, cuối năm: dealer thu hẹp sổ sách nên MMF thiếu chỗ gửi"], dn: ["Repo hoặc T-bill trả lãi cao hơn", "Kho bạc bán nhiều T-bill cho MMF"],
    see: "ON RRP là bể dự phòng. Khi cạn, tiền bị hút thêm sẽ lấy gần như thẳng từ dự trữ.",
    trap: "ON RRP tăng vài ngày quanh cuối quý thường do sổ sách, chưa chắc là tiền thừa trở lại." },
  for: { n: "Nước ngoài", k: "for_w", is: "Tiền các ngân hàng trung ương và tổ chức chính thức nước ngoài gửi qua đêm tại Fed (repo ngược dành cho nước ngoài).", rate: "Lãi thường bám theo lãi ON RRP.",
    up: ["Nước ngoài bán trái phiếu, giữ đô la chờ dùng", "Nước ngoài muốn thêm đô la dự phòng"], dn: ["Mua trái phiếu mới: tiền sang TGA", "Mua trái phiếu cũ: tiền sang dự trữ"],
    see: "Ô này đổi chậm, nhưng khi đổi thì ảnh hưởng trực tiếp tới TGA hoặc dự trữ.",
    trap: "Đây không phải toàn bộ đô la của nước ngoài. Tiền gửi thường của họ tại Fed nằm trong ô Khác, còn trái phiếu họ giữ thì không nằm trong năm ô." },
  oth: { n: "Khác", k: null, is: "Phần còn lại sau khi trừ bốn ô kia. Lớn nhất là tiền mặt đang lưu hành, ngoài ra có vốn của Fed và vài khoản tiền gửi nhỏ.", rate: "Tiền mặt không có lãi.",
    up: ["Người dân, nước ngoài rút thêm tiền mặt, nhất là dịp lễ"], dn: ["Tiền mặt quay lại ngân hàng sau lễ"],
    see: "Tiền mặt tăng dần qua các năm nên âm thầm bào mòn dự trữ.",
    trap: "App tính ô này bằng phép trừ, nên mọi khoản nhỏ không có tên riêng đều dồn vào đây." },
};
const RATE = {
  ceiling: { n: "Trần", c: "var(--mut)", x: "Mép trên khung lãi suất mục tiêu của Fed. Lãi vay SRF thường nằm ở mép này, nên đây là trần mềm của lãi repo." },
  sofr99: { n: "SOFR, mức cao nhất 1%", c: "var(--dn)", x: "99% khối lượng repo có lãi bằng hoặc thấp hơn mức này. Mức này nhảy lên trước cho thấy có người phải trả đắt, dù SOFR còn yên." },
  sofr: { n: "SOFR", c: "var(--tga)", x: "Trung vị theo khối lượng của lãi vay qua đêm có trái phiếu Kho bạc làm bảo đảm. Rộng hơn TGCR vì gồm cả repo giữa dealer với quỹ phòng hộ." },
  iorb: { n: "IORB", c: "var(--mut)", x: "Lãi Fed trả cho dự trữ của ngân hàng. Repo vượt IORB thì ngân hàng có lý do rút dự trữ ra cho vay." },
  tgcr: { n: "TGCR", c: "var(--res)", x: "Lãi repo ba bên, nơi MMF cho dealer vay. Đây là mức so trực tiếp với ON RRP để biết MMF muốn đặt tiền ở đâu." },
  effr: { n: "EFFR", c: "var(--rrp)", x: "Lãi vay dự trữ qua đêm không có bảo đảm giữa các tổ chức. Fed đặt khung mục tiêu cho chính lãi này." },
  bill: { n: "T-bill 4 tuần (quy đổi)", c: "var(--for)", x: "Kho bạc công bố lãi chiết khấu d. App đổi sang cách tính của repo: d / (1 − d × 28 / 360), để so ngang hàng. T-bill còn gồm kỳ vọng lãi suất trong bốn tuần tới, nên không giống hẳn lãi qua đêm." },
  onrrp: { n: "Sàn ON RRP", c: "var(--mut)", x: "Lãi Fed trả cho tiền gửi ON RRP. Là sàn mềm vì không phải ai cũng vào được cửa này." },
};
/* Tài sản MMF nằm ngoài ba cửa. src: mã số liệu của OFR; x: phạm vi theo mô tả của OFR; y: giải thích thêm của app */
const MMF_OTHER = [
  { k: "mmf_agency", n: "Nợ cơ quan liên bang và GSE", src: "MMF-MMF_AG_TOT-M", x: "Chứng khoán của cơ quan liên bang và doanh nghiệp được chính phủ bảo trợ (GSE).", y: "GSE là các tổ chức như Fannie Mae, Freddie Mac và hệ thống Federal Home Loan Banks." },
  { k: "mmf_bank", n: "Tài sản gắn với ngân hàng", src: "MMF-MMF_BRA_TOT-M", x: "Thương phiếu của tổ chức tài chính, chứng chỉ tiền gửi (CD) và các khoản tiền gửi khác.", y: "Đây là tiền MMF cho ngân hàng vay thẳng, không có trái phiếu bảo đảm như repo." },
  { k: "mmf_other", n: "Các loại còn lại", src: "MMF-MMF_OA_TOT-M", x: "Trái phiếu chính quyền địa phương, thương phiếu khác, chứng khoán bảo đảm bằng tài sản và khoản chưa phân loại.", y: "OFR gộp chung nhóm này, không tách số từng loại." },
];
const OFR_URL = "https://www.financialresearch.gov/short-term-funding-monitor/datasets/mmf/";
/* a: hướng của từng ô. total: hướng của tổng */
const CASE = [
  ["Ngân hàng trung ương nước ngoài rút tiền gửi tại Fed để mua trái phiếu Kho bạc mới phát hành.", { for: -1, tga: 1 }, "Người bán là Kho bạc, nên tiền về TGA."],
  ["Ngân hàng trung ương nước ngoài rút tiền gửi tại Fed để mua lại trái phiếu cũ từ một quỹ tư nhân.", { for: -1, res: 1 }, "Người bán là quỹ tư nhân có tài khoản ở ngân hàng, nên tiền về dự trữ."],
  ["Doanh nghiệp Mỹ nộp thuế từ tài khoản ngân hàng.", { res: -1, tga: 1 }, "Ngân hàng chuyển dự trữ sang tài khoản Kho bạc."],
  ["Kho bạc trả trợ cấp xã hội cho người dân.", { tga: -1, res: 1 }, "Tiền rời TGA, vào tài khoản ngân hàng của người nhận."],
  ["MMF rút tiền khỏi ON RRP để cho dealer vay repo.", { rrp: -1, res: 1 }, "Tiền của dealer nằm ở ngân hàng, nên dự trữ tăng."],
  ["MMF rút tiền khỏi ON RRP để mua T-bill mới phát hành.", { rrp: -1, tga: 1 }, "Tiền đi thẳng từ ON RRP sang Kho bạc. Dự trữ không giảm, đó là lý do ON RRP đỡ đòn cho dự trữ."],
  ["Fed mua T-bill từ nhà đầu tư tư nhân.", { res: 1 }, "Fed tạo dự trữ mới để trả. Tổng năm ô tăng."],
  ["Trái phiếu Fed đang giữ đáo hạn, Fed không mua lại (QT).", { tga: -1 }, "Kho bạc trả Fed từ TGA và tiền đó biến mất. Dự trữ chỉ giảm ở bước sau, khi Kho bạc bán nợ mới cho tư nhân."],
  ["Một ngân hàng vay Fed qua SRF.", { res: 1 }, "Fed cho vay bằng dự trữ mới. Khi trả lại, dự trữ giảm đúng bằng số đó."],
  ["Người dân rút tiền mặt để tiêu Giáng sinh.", { res: -1, oth: 1 }, "Ngân hàng đổi dự trữ lấy tiền mặt. Tiền mặt nằm trong ô Khác."],
  ["Khách chuyển tiền từ ngân hàng A sang ngân hàng B.", {}, "Dự trữ của A giảm, của B tăng. Trong nội bộ ô Dự trữ, tổng không đổi."],
  ["Một ngân hàng nhận tiền gửi chuyển khoản của khách rồi để số tiền đó trong tài khoản của mình tại Fed.", {}, "Dự trữ của cả hệ thống không đổi. Tiền đó đến từ dự trữ của một ngân hàng khác."],
  ["Cuối quý, dealer nhận ít tiền vay hơn nên MMF gửi tạm vào ON RRP.", { rrp: 1, res: -1 }, "Tiền rời tài khoản ở ngân hàng sang ON RRP, vài ngày sau thường quay lại."],
  ["Quỹ phòng hộ bán trái phiếu cũ cho một quỹ hưu trí.", {}, "Hai bên đều thanh toán qua ngân hàng, nên không ô nào đổi."],
].map(([q, a, why]) => ({ q, a, why }));
