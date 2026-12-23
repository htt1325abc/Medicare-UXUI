# Kiểm thử MediCare+ V4.5 · 23/12/2026

Node 24.20.0, Chrome, PGlite và PostgreSQL 16.16. Các ca thay đổi mật khẩu, kiểm thử giới hạn, phục hồi tài khoản và đăng ký đều chạy trên cơ sở dữ liệu tạm.

| Lệnh từ thư mục gốc | Kết quả |
| --- | --- |
| `npm test --prefix server` | 25/25 nhóm đạt. Kiểm tra email, số điện thoại, trùng danh tính, chặn tự cấp quyền, đổi mật khẩu cả ba vai trò, cấp lại và thu hồi mã dự phòng, dùng hai lần đồng thời, đăng xuất thiết bị khác và cấp mật khẩu ban đầu cho bệnh nhân mẫu. |
| `npm run test:pg --prefix server` | 8/8 nhóm đạt trên PostgreSQL 16.16 độc lập, chạy bằng tài khoản thường với initdb và pg_ctl trong PATH. |
| `npm run test:restart --prefix server` | Đạt. Xác nhận giới hạn đăng nhập sai và đăng ký qua HTTP, WebSocket theo cơ sở và phục hồi dữ liệu sau khởi động lại. |
| `npm run test:upgrade --prefix server` và `npm run test:upgrade --prefix server -- --v44` | Đạt từ cả V4.0 và V4.4 trên PGlite tạm. Kiểm tra dữ liệu, phiên cục bộ cũ, ca và đánh giá. Cần hai commit fbbc4dd và fe3f880. Phiên online trước V4.5 buộc phải đăng nhập lại. |
| `npm run check --prefix mobile`, `npm test --prefix mobile`, `npm run export --prefix mobile` | TypeScript và xuất web thành công, 9/9 bài kiểm tra ứng dụng đạt. |
| `npm run test:web --prefix server -- --access` | Đạt trên Chrome. Ba vai trò đăng nhập trực tiếp. Bác sĩ và quản trị đổi mật khẩu rồi đăng nhập lại. Đăng ký bệnh nhân, lỗi nhập liệu, mã dự phòng, đặt lại, đăng nhập bằng điện thoại, phím Enter, nhớ tài khoản, tải lại trang và đăng xuất. Kiểm tra chiều rộng 320, 360, 390 và 1280 px. |
| `npm run test:web --prefix server` và 7 tùy chọn cũ trong phần V4.4 | Cả 8 kịch bản hồi quy đạt với màn hình mới, gồm 3 vai trò và chữ lớn, đặt lịch, ảnh, tiếp nhận QR, sổ quầy, đánh giá, nhiều cơ sở. |

Sau khi triển khai, dùng [bài kiểm tra online](docs/TEAM.md#kiểm-tra-sau-triển-khai) để kiểm tra phiên bản, quyền, dữ liệu dùng chung, việc từ chối luồng đăng nhập cũ và kết nối WSS. Không lưu mật khẩu thật trong mã nguồn hay phần chụp màn hình.

## Lịch sử kiểm thử MediCare+ V4.4 · 23/12/2026

[Tiêu chí nghiệm thu V4.1 đến V4.4](docs/PLAN-V4.md) · [Hướng dẫn dùng thử](README.md)

Node 24.20.0 trên Linux. Dùng dữ liệu giả trong database tạm, không tạo ca, đánh giá hay cơ sở thử trên bản nhóm. Kết quả dưới đây đo hành vi của bản thử. Chưa đánh giá khả năng chịu tải hoặc vận hành tại bệnh viện.

| Lệnh từ thư mục gốc | Kết quả |
| --- | --- |
| `npm test --prefix server` | 22/22 nhóm đạt trên PGlite. Gồm mã hết hạn, đổi giờ, đổi ngày, ca đóng, cấp số đồng thời, quyền quầy, thu hoàn, Excel, đánh giá trùng, người thân và cách ly hai cơ sở. |
| `npm run test:pg --prefix server` | 5/5 nhóm của V4.1–4.4 trên PostgreSQL 16.16 qua pg. Dùng initdb và pg_ctl trong PATH, chạy bằng tài khoản thường. Tạo cluster tạm trên Unix socket riêng, không mở TCP và không sử dụng DATABASE_URL có sẵn. |
| `npm run test:upgrade --prefix server` | Đạt. Dựng database V4.0 từ commit fbbc4dd trong lịch sử Git, kiểm tra lịch hẹn, phiên cũ, góp ý cũ, đánh giá mới và ca ở cơ sở thứ hai sau khi mở lại. Cần bản clone có commit đó. |
| `npm run test:restart --prefix server` | Đạt. Khôi phục hàng chờ, bản nháp, kết quả và chuyển lượt mời sau khi khởi động lại. Hai bác sĩ cùng ID ở hai cơ sở nhận đúng tín hiệu WebSocket và thông báo cập nhật riêng. |
| `npm run check --prefix mobile` và `npm test --prefix mobile` | TypeScript đạt, 9/9 bài kiểm tra đạt. |
| `npm run export --prefix mobile` | Xuất mới bản web cục bộ thành công, không đặt EXPO_PUBLIC_TEAM_DEMO hay EXPO_PUBLIC_API_URL. |

## Chrome và ba vai trò

Chạy `npm run test:web --prefix server` riêng, sau đó thêm từng đối số trong bảng vào cuối lệnh. Tám kịch bản đều đạt. Mỗi lần tạo API riêng với đồng hồ cố định lúc 11 giờ 17 ngày 21/12/2026 tại Việt Nam. Có thể đặt biến SCREENSHOTS thành đường dẫn tuyệt đối đã tồn tại để xuất ảnh.

| Đối số | Đối chiếu |
| --- | --- |
| Không có | Ba vai trò xuyên suốt lượt khám, 20 lần đổi trạng thái hàng chờ, kết nối lại, ký, nhắc thuốc, tái khám, đổi ca và danh sách chờ. |
| `-- --arrival` | Nhập số và giải mã chính hình QR đã vẽ qua luồng camera mô phỏng. Đối chiếu trước khi nhận. Bác sĩ nhận A-001 và màn hình bệnh nhân ngừng hiện mã. |
| `-- --ledger` | Đầu ca 100.000 đ, thu 200.000 đ, kiểm đếm 295.000 đ. Hệ thống báo thiếu 5.000 đ, lưu lý do khi chốt và hiển thị lại trong lịch sử. Hoàn tiền mặt và trực tuyến được kiểm tra riêng qua API. |
| `-- --reviews` | Bệnh nhân chấm 4 sao, gửi ghi chú riêng. Bác sĩ thấy nhãn tổng hợp. Quản lý trả lời, bệnh nhân nhận phản hồi ngay và xem lại sau khi tải trang. |
| `-- --sites` | Năm phiên từ hai cơ sở. Tạo quản trị, thêm bác sĩ, mở lịch, đăng ký bệnh nhân, đặt và duyệt lịch. Tạm ngừng đẩy hai phiên chi nhánh ra màn hình đăng nhập, giữ phiên DN. |
| `-- --portraits`, `-- --v4`, `-- --large` | Chạy lại ba kịch bản V4.0 tương ứng bên dưới. Kiểm tra chữ 125% trên ba trang chủ ở 360, 390 và 430 px. |

## Kiểm tra sau phát hành

Với V4.4, dùng `npm run test:team --prefix server` với TEAM_URL, TEAM_CODE, DOCTOR_PASSWORD và ADMIN_PASSWORD được cấp riêng. Kiểm tra HTTPS, WSS, phiên bản web, mã mời, cơ sở gốc, lịch dùng chung, quyền xem đánh giá và sổ quầy. Không đưa thông tin đăng nhập vào Git. Thử máy thật riêng cho camera, quyền truy cập và thao tác khi mất mạng.

## Kiểm thử MediCare+ V4.0 · 23/12/2026

Chạy Node 24, `npm run check --prefix mobile`, `npm test --prefix mobile`, `npm test --prefix server` và `npm run test:restart --prefix server`. Xuất bản web cục bộ bằng `npm run export --prefix mobile` trước khi chạy các kịch bản Chrome. Mỗi kịch bản dùng PGlite tạm riêng.

| Lệnh | Phạm vi |
| --- | --- |
| `npm run test:web --prefix server` | Ba vai trò qua tiếp nhận, khám, điều hướng tới trường bắt buộc, tự lưu, ký và tái khám |
| `npm run test:web --prefix server -- --portraits` | Chọn ảnh, quay lại khi chưa lưu, giữ bản sửa, lưu và đồng bộ ba phiên |
| `npm run test:web --prefix server -- --v4` | Đổi ngày, duyệt theo ngày và toàn bộ, sửa nhanh, hủy thay đổi, lỗi tại trường, đăng ký, khôi phục giờ và kiểm tra giờ không còn khả dụng |
| `npm run test:web --prefix server -- --large` | Mô phỏng chữ lớn 125% ở 360, 390, 430 px trên 3 trang chủ, kiểm tra tràn ngang toàn trang |

Đặt `SCREENSHOTS` thành đường dẫn thư mục tuyệt đối để lưu ảnh từng bước. Kết quả tự động không thay thế thử nghiệm với người dùng hay kiểm thử trên máy Android và iOS thật. Xem [kiểm tra bản nhóm](docs/TEAM.md) để thử đăng nhập và phân quyền sau deploy.

## Kiểm thử MediCare+ V3.3 · 22/12/2026

Đã kiểm tra bằng Node.js 24, PGlite, Chrome và máy ảo Android. Dùng dữ liệu giả. [Cách mở app và thử ba phiên](README.md#thử-trong-vài-phút).

| Lệnh từ thư mục gốc | Kết quả |
|---|---|
| `npm test --prefix server` | 17/17 nhóm đạt. Gồm hai quầy cùng nhận một mã, hai bác sĩ cùng gọi vào một phòng, quyền lễ tân, ngày và giờ, bỏ lượt, gọi lại, ghi vắng, khôi phục và phát hành kết quả trong một giao dịch. |
| `npm test --prefix mobile` | 8/8 nhóm đạt. Bao gồm giữ phiếu trên trang chủ khi qua giờ hẹn. |
| `npm run check --prefix mobile` và `npm run export --prefix mobile` | TypeScript và bản xuất Expo web đạt. |
| `npm run test:restart --prefix server` | Ba lần mở API với PGlite tạm trên đĩa. Sau 6 phút trên đồng hồ thử, lời mời quá hạn chuyển tới người tiếp theo. Khôi phục được bản nháp, ký xong mở lại vẫn thấy kết quả và trạng thái hoàn tất. |
| `npm run test:web --prefix server` | Mở ba phiên độc lập ở chiều rộng 360, 390, 430 px trên dữ liệu tạm. Dùng Chrome ở /usr/bin/google-chrome hoặc chỉ định CHROME_BIN. Cần xuất web trước khi chạy. |
| `npm run test:web --prefix server -- --portraits` | Kiểm tra thêm, xem trước, thay, gỡ và hoàn tác ảnh bác sĩ. Đối chiếu ảnh ở cả ba vai trò và tải lại trang bệnh nhân. |

## Các luồng mới

- Hai phiên đặt cùng đề xuất cho người thân chỉ giữ được một lịch. Hủy và đặt lại thành công. Nhật ký theo đơn kiểm tra quyền truy cập, trùng giờ và sửa trạng thái trong ngày.
- Lịch nghỉ đã duyệt chặn tiếp nhận. Từ chối khi dữ liệu xem trước thay đổi. Giữ lịch gốc đến khi bệnh nhân chọn được giờ mới. Người ngoài danh sách chờ không thể lấy giờ được mời. Kiểm tra cả bỏ qua, nhận trễ và chuyển lời mời.
- Hai máy lưu cùng phiên bản nháp trả về một lần lưu và một cảnh báo xung đột. Đối chiếu câu trích với người khám, bác sĩ, mã lịch và trường gốc. Phát hành lặp một phiên bản chỉ tạo một thông báo. Kiểm tra bệnh nhân khác, bác sĩ khác và quản trị không nhận nội dung.
- Kịch bản web ba phiên còn kiểm tra tải lại nháp, đọc nguồn, phát hành hai phiên bản, đặt tái khám, sửa nhật ký, duyệt nghỉ, đề xuất đổi từ 08:00 sang 08:30, tạo ca tuần 18:00 và nhận giờ trống.

## Kiểm tra xuyên vai trò

- Quản trị tạo một lịch thử, bệnh nhân thấy mã MC-6. Sau khi quầy tiếp nhận, [bệnh nhân](docs/v3/patient.png) và [bác sĩ](docs/v3/doctor.png) thấy cùng số A-001. [Quầy](docs/v3/admin.png) chỉ có thông tin vận hành.
- Đo từ lúc nhấn trên màn bác sĩ đến khi bệnh nhân và quầy cùng hiện trạng thái mới. Trong lần đo tại máy phát triển, 20/20 lần gọi hoặc tạm bỏ lượt đạt dưới 2 giây. Đây là thử nghiệm cục bộ, chưa đo tải nhiều phòng. Khi ngắt mạng phiên bệnh nhân, gọi lượt rồi kết nối lại, phiếu hiển thị đúng lời mời. Sau khi bác sĩ hoàn tất, bệnh nhân xem được nội dung kết quả, quản trị chỉ thấy trạng thái.
- Trên PGlite tạm lưu đĩa, dừng và mở lại server sau một ca. Đối chiếu cùng mã lịch ở appointments, visit_queue, events, kiểm tra kết quả theo vai trò. Lịch là completed và phiếu là done.
- Khi thử nâng cấp, một lần mở cùng thư mục PGlite từ hai tiến trình gây lỗi checkpoint. Đã khôi phục bằng nhật ký WAL trên bản sao, kiểm tra 16 bảng trước và sau hai lần chạy migration, gỡ riêng lịch thử MC-100 và đối chiếu lại đủ bảy lịch cũ. Đã kiểm tra khóa loại trừ tiến trình thứ hai trên Linux. Không dùng hai tiến trình cùng một thư mục dữ liệu.
- APK 3.3.0 ký nội bộ cho arm64-v8a và x86_64. Đã cài trên Android API 36 x86_64, đăng nhập bằng tài khoản bệnh nhân và kiểm tra **Việc hôm nay** cùng [Đợi giờ trống](docs/v3/android-wait.png) ở cỡ chữ 130%. [Màn tiếp nhận của bản 3.0.0](docs/v3/android-reception.png). Luồng ba phiên được kiểm tra trên web. Chưa thử điện thoại thật, iOS, PostgreSQL từ xa hay thông báo nền.

---

# Kiểm thử MediCare+ V2 · 21/12/2026

Đã chạy với Node.js 24, dữ liệu mẫu và PGlite. [Hướng dẫn thử ba vai trò](README.md#demo-dữ-liệu-hai-chiều) · Ảnh Android [Bệnh nhân](docs/android-v2/Patient.png), [Bác sĩ](docs/android-v2/Doctor.png), [Quản trị](docs/android-v2/Admin.png).

## Kết quả tự động

| Lệnh tại thư mục gốc | Kết quả |
|---|---|
| `npm test --prefix server` | 9/9 đạt. Kiểm tra quyền, giữ chỗ đồng thời, hết hạn, duyệt, đổi lịch, hoàn tiền, chặn hoàn tất sớm, tách hồ sơ người thân và đối chiếu mã lịch cùng tổng tiền trong Excel. |
| `npm test --prefix mobile` | 6/6 đạt. Kiểm tra ca tiếp theo, mốc giờ, buổi khám và khoảng báo cáo 7, 30, 90 ngày. |
| `npm run check --prefix mobile` | TypeScript đạt. |
| `npm run export --prefix mobile` | Xuất thành công bản web vào mobile/dist. |

## Đối chiếu trên giao diện V2

| Tình huống | Kết quả quan sát |
|---|---|
| Bệnh nhân đặt cho người thân | Chọn 08:30 ngày 22/12 với BS. Nguyễn Văn Minh, phí 200.000 đ. Quay lại từ bước xem lại hoặc chọn **Trả chỗ và sửa lịch** ở bước thanh toán vẫn giữ người khám, giờ và ghi chú khi giờ còn trống. |
| Bác sĩ duyệt | Trong phiên thử độc lập, MC-7 nằm ở hàng chờ trước khi duyệt. Sau khi duyệt, lịch trở thành ca tiếp theo. Mở đúng hồ sơ người thân GD-3. Nút bắt đầu khám bị khóa trước giờ hẹn. |
| Cập nhật trực tiếp | Thử lại với MC-9 trên dữ liệu tạm. Sau khi bác sĩ duyệt, tiêu đề và trạng thái trên màn bệnh nhân tự cập nhật mà không tải lại trang. |
| Quản trị | Đổi kỳ báo cáo ngày 21/12. Biểu đồ 30 ngày bắt đầu 22/11, biểu đồ 90 ngày bắt đầu 23/9. Cả hai kết thúc vào 21/12. |
| Nâng cấp dữ liệu cục bộ | Đối chiếu tập mã bản ghi trước và sau nâng cấp ở cả 7 bảng accounts, personal, appointments, encounters, slots, messages và events. Các tập mã trùng khớp. |

Đã xem giao diện web ở chiều rộng 360, 390 và 430 px. Đã cài APK 2.0.0 trên máy ảo Android API 36 x86_64, mở cả ba vai trò, kiểm tra trang bác sĩ ở cỡ chữ 130% và xác nhận giờ 21:30 nằm trong **Buổi tối**. APK ký nội bộ, cần máy chủ đang chạy.

Chưa thử iOS, điện thoại thật, cuộc gọi giữa hai thiết bị, thông báo nền hoặc PostgreSQL từ xa. Chưa kiểm thử từng trạng thái trong toàn bộ bản đồ luồng và chưa đo trải nghiệm với nhóm người dùng. Chỉ dùng dữ liệu mẫu, OTP và thanh toán mô phỏng.

---

## Lưu trữ kết quả V1 · 21/12/2026

Các bước và số liệu bên dưới thuộc V1. Trong V2, máy chủ chặn hoàn tất ca trước giờ hẹn theo giờ Việt Nam. Để thử bước 4, chọn lịch đã xác nhận và đã đến giờ thay cho lịch ngày mai như MC-34.

Đã kiểm tra luồng đặt lịch đến nhận kết quả trên web và mở lại dữ liệu bằng APK trên máy ảo Android. Tất cả tài khoản, nội dung khám và đơn thuốc trong lần kiểm tra này là dữ liệu mẫu. Xem [cách chạy lại với ba tài khoản](README.md#demo-dữ-liệu-hai-chiều).

### Đối chiếu một lịch giữa ba vai trò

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

### Kiểm thử tự động

Chạy từ thư mục gốc sau khi cài dependencies theo README. Bộ kiểm thử server tạo PGlite riêng trong thư mục tạm.

| Lệnh | Kết quả |
|---|---|
| `npm run check --prefix mobile` | TypeScript đạt |
| `npm run export --prefix mobile` | Expo xuất thành công bản web vào mobile/dist |
| `npm test --prefix server` | 6/6 nhóm đạt |
| `npm run build --prefix demo` và `python3 demo/test_server.py` | Bản minh họa SQLite độc lập đạt 5/5 bài |

Sáu nhóm kiểm tra quyền theo vai trò, cạnh tranh giữ và duyệt lịch, đổi lịch và hoàn tiền, giải phóng khi hết hạn, quyền riêng tư hội thoại và hồ sơ, mã giảm giá và xuất dữ liệu. Các ca kiểm thử gọi trực tiếp lớp xử lý nghiệp vụ. Luồng qua giao diện được kiểm tra thủ công như mô tả ở trên.

### Thiết bị và giới hạn

- Đã đóng gói bản Android nội bộ cho arm64-v8a và x86_64. Kiểm tra chữ ký APK v2, cài và mở khi Metro đã tắt trên máy ảo x86_64 API 36. Máy chủ Node vẫn chạy. Ảnh trong README chụp ở 586 × 1266 px, mật độ 240 dpi.
- Chưa kiểm thử trên điện thoại thật, iOS, cuộc gọi giữa hai thiết bị, thông báo khi app chạy nền hoặc PostgreSQL từ xa. Chưa kiểm thử thủ công từng trạng thái trong toàn bộ 96 lượt màn của [bản đồ thiết kế](PLAN.md).
- Chỉ dùng dữ liệu mẫu. OTP, thanh toán và xác nhận hoàn tất khám được mô phỏng. TextRank trích câu từ văn bản đã nhập. Cần bác sĩ kiểm tra nội dung.
