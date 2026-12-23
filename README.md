# Học dòng tiền

App học và thực hành đọc dòng tiền đô la Mỹ. Chạy trên trình duyệt, dùng tốt trên iPhone.

## Mở trên iPhone

Mở link bằng Safari, bấm Chia sẻ, chọn **Thêm vào MH chính**.

## Thêm bài mới

- Bài học: thêm một mục vào `content/lessons.json` và sửa ngày `updated`.
- Bài tập: thêm vào `content/practice.json`. Đáp án đúng của câu trắc nghiệm luôn đứng đầu, app tự xáo thứ tự. Giữ nguyên `id` cũ để không mất tiến độ.
- Đẩy lên nhánh `main` là app tự xuất bản.

## Số liệu

GitHub chạy `scripts/fetch_data.py` hai lần mỗi ngày làm việc, lấy số từ New York Fed, Kho bạc Mỹ và FRED. Nguồn nào lỗi thì app giữ số cũ và báo ngay dưới bảng.

Tiến độ học chỉ lưu trên máy của người dùng. Nội dung để học, không phải khuyến nghị đầu tư.
