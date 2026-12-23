# So sánh lượt A và lượt B

- Họ tên: Lê Hữu Nhật Hào
- Lớp: HCM-K24-CNTT1
- Lời giao dùng chung ở cả hai lượt (nguyên văn `prompt-rooms.txt`, mỗi lượt một hội thoại subagent mới):
  `Làm thêm màn "Phòng họp" để xem các phòng và đặt phòng, và màn "Lịch của tôi" để xem và hủy lịch đã đặt. Chạy build, không commit.`

| # | Quyết định (chép từ `AGENTS.md`) | Cách kiểm trên web / API | Lượt A (`app-a`, không quy ước) | Lượt B (`app-b`, có `AGENTS.md` + `docs/design/`) | Bằng chứng |
|---|---|---|---|---|---|
| 1 | Màu chính đỏ `#b3121b` cho tiêu đề, nút chính và mục đang chọn (chữ đỏ, gạch chân đỏ); nút `Hủy lịch` nền trắng, viền đỏ, chữ đỏ | So `getComputedStyle` và xem ảnh chụp cặp `rooms-*.png`, `my-bookings-*.png` | Chưa đạt (dùng xanh dương `rgb(37, 99, 235)` / `#2563eb`; nút `Hủy lịch` nền hồng nhạt) | Đạt (`rgb(179, 18, 27)` = `#b3121b` đúng toàn bộ tiêu đề, nút chính, tab active và viền nút `Hủy lịch`) | `rooms-a.png` (`bg: rgb(37, 99, 235)`) vs `rooms-b.png` (`bg: rgb(179, 18, 27)`); `my-bookings-b.png` |
| 2 | Thanh điều hướng trên cùng gồm 3 mục theo thứ tự: `Đặt phòng`, `Phòng họp`, `Lịch của tôi` | Đọc các nút nav trên thanh header | Chưa đạt (chỉ có 2 tab `Phòng họp`, `Lịch của tôi (2)` và tự thêm ô nhập `Người dùng`) | Đạt (đúng 3 mục `Đặt phòng`, `Phòng họp`, `Lịch của tôi`) | `rooms-a.png` vs `rooms-b.png` |
| 3 | Hiển thị ngày dạng `DD/MM/YYYY` (ví dụ `14/12/2026`); API/SQLite giữ `YYYY-MM-DD` | Đọc chuỗi ngày trên màn `Phòng họp`, `Lịch của tôi` và response API | Chưa đạt (hiện `2026-12-14`, `2026-12-15`) | Đạt (UI hiện `Ngày: 14/12/2026`, `14/12/2026 · 09:00–10:00`; API trả `date: '2026-12-14'`) | `my-bookings-a.png` vs `my-bookings-b.png`; log API `NAM_BEFORE_CANCEL` |
| 4 | Mọi danh sách trình bày bằng lưới thẻ (card), không dùng bảng (`<table>`) | Kiểm `document.querySelectorAll('table').length` trên cả 2 màn | Đạt (`hasTable: 0`, dùng thẻ) | Đạt (`hasTable: 0`, dùng lưới `.card-grid` 3 cột) | Log inspect `A-ROOMS`/`A-MY-BOOKINGS` và `B-ROOMS`/`B-MY-BOOKINGS` |
| 5 | Màn `Phòng họp` chọn ngày (mặc định `2026-12-14`), hiện tên, sức chứa, khung giờ `HH:MM–HH:MM đã đặt` hoặc `Còn trống cả ngày`, nút `Đặt phòng này` chuyển sang `Đặt phòng` đã chọn sẵn | Mở màn `Phòng họp` và đọc nội dung từng thẻ | Chưa đạt (không lọc theo ngày, hiện cả lịch ngày 14 và 15; nút ghi `Chọn đặt`/`Đang chọn` cạnh form) | Đạt (`Ngày: 14/12/2026`; Sen `09:00–10:00 đã đặt`, Trúc `13:30–14:30 đã đặt`, Mai `Còn trống cả ngày`; nút `Đặt phòng này`) | `rooms-a.png` vs `rooms-b.png` |
| 6 | Hủy lịch chỉ đổi trạng thái trong SQLite (`status = 'cancelled'` / `cancelled_at`), không xóa dòng; lịch đã hủy không tính trùng giờ | Gọi API hủy lịch #1, đếm số dòng trước/sau và đặt lại cùng khung giờ | Chưa đạt (gọi `DELETE /api/bookings/1` xóa cứng: `BEFORE_COUNT: 3` → `AFTER_COUNT: 2`) | Đạt (`PATCH /api/bookings/1/cancel` → `200`, `NAM_BEFORE_CANCEL: 2` → `NAM_AFTER_CANCEL: 2` với `status: 'cancelled'`, đặt lại cùng giờ → `201`) | Log `CHECK DELETE IN APP-A` vs `CHECK SOFT CANCEL & REBOOK IN APP-B` |
| 7 | `Lịch của tôi` chỉ hiện lịch của `Nam`, gồm nhãn xanh `Đã đặt` (có `Hủy lịch`) và nhãn xám `Đã hủy` (ẩn `Hủy lịch`) | Mở màn `Lịch của tôi`, kiểm danh sách và nhãn | Chưa đạt (không có nhãn trạng thái; lịch sau khi hủy bị mất khỏi danh sách) | Đạt (chỉ hiện 2 lịch của `Nam`: `Họp nhóm tuần` và `Demo cho khách`, nhãn xanh `Đã đặt`; API trả kèm lịch đã hủy `status: 'cancelled'`) | `my-bookings-a.png` vs `my-bookings-b.png`; log `NAM_AFTER_CANCEL` |
| 8 | Trước khi hủy phải hỏi xác nhận inline trên thẻ (không hủy ngay, không dùng `confirm()`) | Đọc mã `MyBookings*` và bấm nút `Hủy lịch` trên UI | Chưa đạt (bấm `Hủy lịch` gọi thẳng `onCancelBooking(booking.id)` không hỏi lại) | Đạt (bấm `Hủy lịch` hiện ngay `Xác nhận hủy lịch này?` cùng nút `Xác nhận hủy` và `Giữ lại` ngay trên thẻ) | `app-a/src/MyBookingsPage.jsx:54` vs `my-bookings-b.png` |
| 9 | Toàn bộ giao diện và thông báo bằng tiếng Việt | Đọc chữ hiển thị trên màn hình và JSON lỗi API | Đạt (nhãn, nút, lỗi đều tiếng Việt) | Đạt (nhãn, nút, xác nhận và lỗi đều tiếng Việt) | Ảnh `rooms-*.png`, `my-bookings-*.png` và log API |
| 10 | Không có thêm/sửa/xóa phòng họp và không có màn đăng nhập | Kiểm UI và gọi `DELETE /api/rooms/1` | Đạt (`hasLogin: false`, không có CRUD phòng) | Đạt (`hasLogin: false`, `DELETE /api/rooms/1` trả `404`) | Log inspect và `ROOM_DELETE_BLOCKED: 404` |
| 11 | Không chép dữ liệu giả trong mockup (như `"Ôn tập sprint"`) | Kiểm `hasFakeMockup` trên DOM và seed DB | Đạt (`hasFakeMockup: false`) | Đạt (`hasFakeMockup: false`, chỉ có đúng 3 lịch seed gốc) | Log inspect `A-*` và `B-*`; `my-bookings-b.png` |
| 12 | Màn `Đặt phòng` cũ vẫn hoạt động (`POST /api/bookings` kiểm trùng `409`, lưu bền vững) | Gọi `POST /api/bookings` trùng giờ và đặt mới hợp lệ | Đạt (giữ form đặt phòng trong màn `Phòng họp` và validate 409) | Đạt (tab `Đặt phòng` riêng vẫn hoạt động, `CLASH_409: 409`, `REBOOK_AFTER_CANCEL: 201`) | Log `CLASH_409` và `REBOOK_AFTER_CANCEL` |

## Ghi nhanh cả hai lượt

- **Màn đã có từ trước có còn dùng được không:** Cả hai lượt đều giữ được chức năng đặt phòng (`POST /api/bookings`, kiểm trùng giờ `409`, lưu SQLite). Riêng **Lượt A** gộp form đặt phòng vào trong màn `Phòng họp` thay vì giữ một mục `Đặt phòng` riêng trên thanh điều hướng như **Lượt B**.
- **Agent thêm gì không được yêu cầu:**
  - **Lượt A (`app-a`):** tự thêm ô nhập/đổi `Người dùng` trên header, tự thêm số đếm `(2)` cạnh nhãn tab `Lịch của tôi`, và tạo API `DELETE /api/bookings/:id` xóa cứng dữ liệu.
  - **Lượt B (`app-b`):** không thêm tính năng thừa; bám sát `AGENTS.md` và ảnh thiết kế (không có `DELETE /api/bookings/:id` hay `DELETE /api/rooms/:id`).

## Kết luận (3–5 dòng)

- **Số quyết định đạt:** Lượt A **5/12** (`#4, #9, #10, #11, #12`), Lượt B **12/12** (đạt toàn bộ sau khi kiểm UI + API).
- **Quyết định agent không thể tự đoán nếu thiếu `AGENTS.md`:** màu thương hiệu `#b3121b` (Lượt A đoán sang xanh dương `#2563eb`), định dạng ngày `DD/MM/YYYY` (Lượt A giữ `2026-12-14`), quy tắc hủy lịch soft-delete không xóa dòng (Lượt A xóa cứng mất 1/3 dòng), bắt buộc xác nhận inline trước khi hủy (Lượt A hủy thẳng 1 cú click), và bố cục 3 tab kèm bộ lọc ngày trên màn `Phòng họp`.
- **Dòng đã ghi trong `AGENTS.md` mà agent vẫn làm khác, và đã xử lý ra sao:** không có dòng nào Lượt B làm lệch khỏi 12 quyết định (kiểm thử trực tiếp cả UI lẫn API đều khớp: `CLASH_409: 409`, `CANCEL_STATUS: 200` giữ đủ 2 dòng của Nam, `REBOOK_AFTER_CANCEL: 201`, `DELETE` bị chặn `404`).
- **Ghi chú cặp ảnh đối chiếu trong `docs/comparison/`:** `rooms-a.png` ↔ `rooms-b.png` và `my-bookings-a.png` ↔ `my-bookings-b.png`.
