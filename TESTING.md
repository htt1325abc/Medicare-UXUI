# Kiểm thử MediCare+ ngày 21/12/2026

Đã kiểm tra luồng đặt lịch đến nhận kết quả trên web và mở lại dữ liệu bằng APK trên máy ảo Android. Tất cả tài khoản, nội dung khám và đơn thuốc trong lần kiểm tra này là dữ liệu mẫu. Xem [cách chạy lại với ba tài khoản](README.md#demo-dữ-liệu-hai-chiều).

## Đối chiếu một lịch giữa ba vai trò

| Bước | Thao tác và kết quả quan sát được |
|---|---|
| 1. Quản trị | Thêm giờ 17:30 ngày 22/12/2026 cho BS. Nguyễn Văn Minh tại Cài đặt → Cơ sở dữ liệu → slots. Bảng có dòng 1189. |
| 2. Bệnh nhân | Giờ mới xuất hiện trên màn đặt lịch đang mở. Chọn giờ, kiểm tra phí 200.000 đ, giữ chỗ 5 phút và chọn trả tại bệnh viện. |
| 3. Bác sĩ | Mở yêu cầu MC-34 và xác nhận. Trạng thái của bệnh nhân tự cập nhật. Quản trị tải lại bảng appointments và thấy lịch 34 gắn với giờ 1189, chưa thu tiền. |
| 4. Khám thử | Nhập kết quả và phiếu mẫu. Rút gọn bốn câu lời dặn thành ba câu, thêm một dòng đơn thuốc, quay lại biểu mẫu vẫn còn nội dung. Hoàn tất khám. |
| 5. Bệnh nhân | Xem được kết quả MC-34 và đơn thuốc từ phiên bệnh nhân. Sau khi khởi động lại backend, đăng nhập trên Android và mở được cùng đơn thuốc. |
| 6. Kiểm tra trên Android | Bác sĩ mở Trợ lý AI và xem bản nháp có liên kết đến MC-34 và MC-5. Quản trị mở hai bảng và đối chiếu lại lịch 34, giờ 1189, trạng thái completed. |

| Giờ 1189 | Lịch 34 | Trích câu từ hồ sơ mẫu |
|:---:|:---:|:---:|
| ![Bảng slots](docs/Database.png) | ![Bảng appointments](docs/Appointment.png) | ![Bản nháp TextRank](docs/AI.png) |

Khi thử lại, hãy chọn một ngày sắp tới và giờ còn thiếu. ID và ngày trên máy mới sẽ khác vì dữ liệu được tạo theo thời điểm khởi tạo.

## Kiểm thử tự động

Chạy từ thư mục gốc sau khi cài dependencies theo README. Bộ kiểm thử server tạo PGlite riêng trong thư mục tạm.

| Lệnh | Kết quả |
|---|---|
| `npm run check --prefix mobile` | TypeScript đạt |
| `npm run export --prefix mobile` | Expo xuất thành công bản web vào mobile/dist |
| `npm test --prefix server` | 6/6 nhóm đạt |
| `npm run build --prefix demo` và `python3 demo/test_server.py` | Bản minh họa SQLite độc lập đạt 5/5 bài |

Sáu nhóm kiểm tra quyền theo vai trò, cạnh tranh giữ và duyệt lịch, đổi lịch và hoàn tiền, giải phóng khi hết hạn, quyền riêng tư hội thoại và hồ sơ, mã giảm giá và xuất dữ liệu. Các ca kiểm thử gọi trực tiếp lớp xử lý nghiệp vụ. Luồng qua giao diện được kiểm tra thủ công như mô tả ở trên.

## Thiết bị và giới hạn

- Đã đóng gói bản Android nội bộ cho arm64-v8a và x86_64. Kiểm tra chữ ký APK v2, cài và mở khi Metro đã tắt trên máy ảo x86_64 API 36. Máy chủ Node vẫn chạy. Ảnh trong README chụp ở 586 × 1266 px, mật độ 240 dpi.
- Chưa kiểm thử trên điện thoại thật, iOS, cuộc gọi giữa hai thiết bị, thông báo khi app chạy nền hoặc PostgreSQL từ xa. Chưa kiểm thử thủ công từng trạng thái trong toàn bộ 96 lượt màn của [bản đồ thiết kế](PLAN.md).
- Chỉ dùng dữ liệu mẫu. OTP, thanh toán và xác nhận hoàn tất khám được mô phỏng. TextRank trích câu từ văn bản đã nhập. Cần bác sĩ kiểm tra nội dung.
