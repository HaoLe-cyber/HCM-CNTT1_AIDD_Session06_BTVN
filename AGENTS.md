# Quy ước dự án đặt phòng họp

1. Màu chính là đỏ `#b3121b` cho tiêu đề ứng dụng, nút chính (`Đặt phòng này`, `Đặt phòng`) và mục điều hướng đang chọn (chữ đỏ, gạch chân đỏ); nút `Hủy lịch` dùng nền trắng, viền đỏ `#b3121b`, chữ đỏ.
2. Thanh điều hướng trên cùng gồm 3 mục theo đúng thứ tự: `Đặt phòng`, `Phòng họp`, `Lịch của tôi`.
3. Ngày hiển thị cho người dùng dạng `DD/MM/YYYY` (ví dụ `14/12/2026`); trong API và SQLite giữ nguyên dạng `YYYY-MM-DD` (ví dụ `2026-12-14`).
4. Mọi danh sách trên màn `Phòng họp` và màn `Lịch của tôi` trình bày bằng lưới thẻ (card), không dùng bảng (`<table>`).
5. Màn `Phòng họp` cho chọn ngày xem lịch (mặc định `2026-12-14`); mỗi thẻ hiện tên phòng, sức chứa (`Sức chứa: N người`), các khung giờ đã đặt trong ngày (`HH:MM–HH:MM đã đặt`) hoặc `Còn trống cả ngày`, và nút `Đặt phòng này` chuyển sang màn `Đặt phòng` đã chọn sẵn phòng đó.
6. Hủy lịch chỉ đổi trạng thái trong SQLite sang đã hủy (cột `status = 'cancelled'` hoặc `cancelled_at` khác `NULL`), không xóa dòng trong bảng `bookings` để cuối tháng đếm được số lịch bị hủy; lịch đã hủy không còn tính trùng giờ khi đặt mới.
7. Màn `Lịch của tôi` chỉ hiển thị lịch của người dùng thử `Nam`, gồm cả lịch đang đặt (nhãn xanh `Đã đặt`, có nút `Hủy lịch`) và lịch đã hủy (nhãn xám `Đã hủy`, ẩn nút `Hủy lịch`).
8. Trước khi hủy lịch phải hỏi xác nhận ngay trên thẻ (inline: nút xác nhận và nút giữ lại), không hủy ngay sau 1 lần bấm và không dùng hộp thoại `confirm()` của trình duyệt.
9. Toàn bộ nhãn giao diện và thông báo cho người dùng dùng tiếng Việt.
10. Không có tính năng thêm, sửa, xóa phòng họp và không có màn đăng nhập (chỉ có một người dùng thử là `Nam`).
11. Không chép dữ liệu giả trong ảnh thiết kế (ví dụ `"Ôn tập sprint"`) vào CSDL hay giao diện; chỉ hiển thị dữ liệu từ SQLite.
12. Giữ nguyên khả năng hoạt động của màn `Đặt phòng` có sẵn (`POST /api/bookings` kiểm trùng giờ trả `409`, lưu bền vững sau khi tải lại trang).
