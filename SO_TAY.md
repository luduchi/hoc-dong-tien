# Sổ tay học dòng tiền

Dành cho Claude khi mở khung chat mới. Đọc file này là đủ để dạy tiếp, chỉ mở file khác khi cần. Trả lời bằng tiếng Việt.

## Đã học

Chi tiết từng bài nằm trong `content/lessons.json`.

| Ngày | Nội dung |
|---|---|
| 23/12/2026 | Tách số liệu và suy luận; ba cửa của MMF; vì sao tiền rời ON RRP; ai cho vay repo; sàn, trần và IORB; ON RRP là bể dự phòng; năm ô tiền tại Fed; mổ xẻ ngày 15/12; hiệu ứng cuối năm; cách đọc hằng tháng |
| 23/12/2026 (buổi 2) | QT lấy tiền ở ô nào; dư thừa, đủ và khan hiếm; vì sao mức đủ cao lên; hai thước ước lượng; dấu hiệu thiếu thật |
| 24/12/2026 | SRF: ai được vay, vì sao trần mềm, đọc SRF cùng ON RRP, TGA và SOFR; so 31/12/2025 với 30/11/2026 |
| 24/12/2026 (buổi 2) | Trái phiếu Kho bạc: năm loại, giá và lợi suất, luật chính; từ điển thuật ngữ; đấu giá, tail và stop-through; ba nhóm mua; số ròng ngày thanh toán |
| 25/12/2026 | Giải thích kỹ tail và stop-through (thêm vào bài `thuat-ngu-trai-phieu`); vì sao dealer ôm nhiều làm SOFR tăng; bù trừ tập trung (thêm vào bài `trai-phieu`); đọc tin "lãi giảm, đấu giá thành công" (thêm vào bài `dau-gia`) |

Người học đã tự suy ra được: ON RRP là sàn lãi suất, TGA tăng làm repo căng, năm ô bù trừ nhau, Fed mua T-bill làm tổng tăng, ON RRP đỡ đòn cho dự trữ trong QT, tiền mặt và TGA phình thì dự trữ xẹp, SRF và ON RRP cùng tăng là do trung gian hẹp.

## Cần luyện thêm

- So đúng thước đo: ngày với ngày, bình quân với bình quân.
- Quy lãi chiết khấu của T-bill về cách tính của repo trước khi so. Công thức: d / (1 − d × số ngày / 360).
- Phân biệt thiếu tiền thật với trung gian bị hẹp (nhìn ON RRP).
- Phân biệt dư thừa với đủ. Dự trữ tăng năm 2020 là hệ quả của việc Fed mua tài sản, không phải mục tiêu.
- Thứ tự của QT: TGA giảm trước, Kho bạc vay lại, rồi dự trữ mới giảm.
- Phân biệt thay đổi theo mùa (TGA) với xu hướng dài (tiền mặt).
- Nêu ngưỡng cụ thể khiến mình đổi ý.
- Không cộng dồn các khoản vay qua đêm của nhiều ngày.
- Dùng đúng chữ: "kẹt tiền" là có tiền mà không đến được nơi cần, "thiếu tiền" là tiền bị hút đi.
- Tránh kết luận "chỉ có một lý do". SOFR cao mà SRF thấp còn do không có cửa vào và ngại dùng.
- SOFR là trung vị theo khối lượng, không phải trung bình.
- So TGCR với IORB, không phải với điểm giữa sàn và trần.
- Dòng tiền từ trái phiếu phải tính số ròng: bán mới trừ gốc cũ đáo hạn.
- ON RRP tăng chưa đủ để kết luận TGCR tăng. Xem thêm khoảng cách SOFR − TGCR.
- Nhìn cả lượng tiền (dự trữ) lẫn lượng trái phiếu cần vay repo để giữ.
- Phân biệt coupon với lợi suất; Indirect không đồng nghĩa với nước ngoài.
- Dealer không có dự trữ, chỉ ngân hàng có. Ai mua thì tiền vào TGA cũng như nhau. Dealer ôm nhiều đẩy SOFR lên vì phải vay repo.

## Đang chờ

- Dự đoán ngày 31/12/2026: người học đoán TGCR tăng, ON RRP tăng. Claude đoán TGCR tăng 0,10–0,15%, ON RRP lên vài chục đến hơn 100 tỷ. Mức người học đoán cho TGCR là 4,20% (ngày 22/12 là 4,15%). Cách chấm Claude đề xuất: từ 4,20% là đúng, 4,18–4,19% là đúng hướng nhưng yếu, từ 4,17% trở xuống là sai. TGCR ngày đó dự kiến công bố 4/1/2027. Có số thì chấm, rồi thêm kết quả vào bài `cuoi-nam`.

## Chủ đề gợi ý

Basis trade của quỹ phòng hộ (đang học dở từ 25/12/2026, chưa có bài trong app: đã nói quỹ vay repo để ôm trái phiếu và bị ép bán khi căng; cần dạy tiếp chân bán hợp đồng tương lai, haircut và ký quỹ); đọc báo cáo H.4.1; đô la ngoài nước Mỹ.

## Cách dạy

1. Đưa số liệu hoặc tình huống, hỏi một đến ba câu, để người học trả lời trước.
2. Nói rõ chỗ đúng, sửa thẳng chỗ sai và giải thích vì sao. Không khen cho qua.
3. Luôn tách: số liệu cho thấy gì, mình suy ra gì, còn chưa biết gì.
4. Dùng hình ảnh đời thường, câu ngắn, bảng nhỏ. Người học hay đọc trên điện thoại.
5. Số liệu mới phải tra từ nguồn gốc. Dự trữ trong `data/market.json` là bình quân tuần, không phải số ngày thứ Tư. File này chưa có số vay SRF, phải tra riêng (FRED: RPONTSYD). `data/market.json` có sẵn số lãi suất, ON RRP, TGA và dự trữ gần nhất.

## Cập nhật app khi học xong

Gộp vào một lần ở cuối buổi.

1. `git pull` trước, vì GitHub tự lưu số liệu hai lần mỗi ngày làm việc. Không sửa tay `data/market.json`.
2. Thêm bài vào cuối `lessons` trong `content/lessons.json`, sửa `updated`. Mỗi bài nên có một câu cốt lõi và một chỗ dễ nhầm.
3. Thêm câu hỏi vào `content/practice.json`. **Giữ nguyên `id` cũ**, nếu không người học mất tiến độ.
4. Chạy `python3 scripts/kiem_tra.py`.
5. Cập nhật các mục Đã học, Cần luyện thêm, Đang chờ trong file này.
6. Đẩy lên `main`. App tự xuất bản sau khoảng một phút: https://luduchi.github.io/hoc-dong-tien/

### Các khối trong một bài

| `t` | Trường | Dùng để |
|---|---|---|
| `p`, `h` | `x` | Đoạn văn, tiêu đề nhỏ |
| `ul` | `x` là danh sách | Gạch đầu dòng |
| `table` | `h` tiêu đề, `r` các dòng | Bảng, tối đa bốn cột |
| `key` | `x` | Câu cốt lõi |
| `fi` | `f` số liệu, `i` suy ra, `u` chưa biết | Tách sự thật và suy luận |
| `trap` | `x` | Chỗ dễ nhầm |

Dùng `**chữ**` để in đậm. Ảnh đặt trong `content/anh/`, khai báo bằng `photo: {src, cap}`.

### Các dạng bài tập

- `quiz`: `q` câu hỏi, `o` các lựa chọn với **đáp án đúng đứng đầu**, `why` giải thích. Các lựa chọn nên dài gần bằng nhau.
- `write`: `q` câu hỏi, `a` danh sách ý chính.
- `boxes`: `a` ghi ô thay đổi, 1 là tăng, -1 là giảm. Ô gồm `res` dự trữ, `tga`, `rrp`, `for` nước ngoài, `oth` khác. Không ô nào đổi thì để `{}`.
- `challenges`: dự đoán cho một ngày, app tự chấm khi có số.

## App theo dõi dòng tiền

App riêng nằm trong `theo-doi/`, link https://luduchi.github.io/hoc-dong-tien/theo-doi/

- Sáu mục: 5 ô tiền, Sơ đồ tầng, Lãi suất, Thực hành, Fed Phát Biểu, Báo Cáo Kinh Tế.
- Số liệu: `scripts/fetch_flow.py` ghi vào `theo-doi/data/flow.json`, từ 1/6/2022, chạy cùng lịch với app học. Không sửa tay file này.
- Năm ô dùng **số ngày thứ Tư** (H.4.1), nên cộng lại đúng bằng tổng tài sản Fed. Ô Khác là phép trừ. Đừng trộn với số bình quân tuần trong `data/market.json`.
- Mũi tên giữa các ô là cách ghép theo tỷ lệ, chỉ là suy luận.
- MMF ở Sơ đồ tầng: ON RRP + repo tư nhân + nợ Kho bạc + tài sản khác = tổng. Tài sản khác gồm ba nhóm của OFR (`MMF_OTHER` trong `noi-dung.js`). Số cuối tháng.
- Lời giải thích và tình huống nằm trong `theo-doi/noi-dung.js`. Tình huống mới thêm vào **cuối** `CASE`, vì tiến độ lưu theo thứ tự.

### Mục Fed Phát Biểu

- `scripts/fetch_fed.py` tải nguyên văn từ trang chủ Fed vào `fed-goc/` mỗi khi GitHub chạy. Bản dịch viết trong `fed-dich/`, rồi `scripts/fed.py dung` ghép thành file cho app.
- Cách dịch và bảng từ chỉ số người: đọc `fed-dich/HUONG_DAN.md` trước khi dịch.
- Claude kiểm tra và dịch bài mới mỗi sáng theo lịch, chỉ báo khi có bài mới. Phạm vi: họp FOMC, chính sách tiền tệ, mọi bài phát biểu và điều trần, quy định ngân hàng, thông báo khác (dự trữ, thanh toán). Không lấy tin xử phạt và duyệt hồ sơ ngân hàng.

### Mục Báo Cáo Kinh Tế

- Hai phần: Kinh tế Mỹ (`my`) và Kinh tế Việt Nam (`vn`). Báo cáo do tác vụ gộp hằng sáng của Claude viết và đưa lên app, cùng lượt với Fed Phát Biểu và kiểm tra số liệu.
- Trước khi đưa lên, mở từng nguồn chính và kiểm tra **năm** đăng bài, không chỉ ngày và tháng. Bản Việt Nam 26/12/2026 từng lấy nhầm tin của 25–26/12/2025. So VN-Index, tỷ giá, giá vàng với báo cáo hôm trước trong app: lệch bất thường thì tra lại. Không chắc thì không đưa lên và báo lại.
- Thêm báo cáo bằng `python3 scripts/bckt.py them`, cách dùng ghi ở đầu file. Không sửa tay `theo-doi/data/bckt/`.
- Script bỏ mọi mã chạy trong báo cáo, app hiện ở dạng chỉ đọc. Giữ 60 bản mới nhất mỗi nước.

## Lưu ý

- Kho này công khai: không ghi thông tin cá nhân hay công việc của người học.
- Không đưa bản dịch bài viết gốc vào đây. Ảnh ghi chép đã được tác giả cho phép, theo lời người học.
- Nội dung để học, không phải khuyến nghị đầu tư.
