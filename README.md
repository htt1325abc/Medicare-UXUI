# Medicare-UXUI · V2

**MediCare+** là app đặt lịch và quản lý buổi khám bằng React Native, Expo và TypeScript. Bệnh nhân, bác sĩ và quản trị viên đăng nhập riêng, dùng cùng cơ sở dữ liệu PostgreSQL. Giao diện tiếng Việt dựa trên ba bản xuất Figma của dự án.

[Xem kế hoạch một ngày](PLAN.md) · [Xem kết quả kiểm thử](TESTING.md) · [Xem schema PostgreSQL](server/schema.sql)

**Thiết kế V2** · [Đánh giá và kế hoạch phát triển](docs/REVIEW-V2.md) · [Xem ba trang chủ đề xuất](docs/v2/overview.png). Sau khi tải repo, mở `docs/v2/index.html` trong trình duyệt để so sánh ý tưởng với Android V1.

| Bệnh nhân | Bác sĩ | Quản trị |
|:---:|:---:|:---:|
| ![Trang chủ bệnh nhân](docs/android-v2/Patient.png) | ![Trang chủ bác sĩ](docs/android-v2/Doctor.png) | ![Tổng quan quản trị](docs/android-v2/Admin.png) |

Ảnh chụp V2 trên máy ảo Android với dữ liệu mẫu. Tham khảo thêm các màn V1 gồm [bảng giờ khám](docs/Database.png), [lịch đã lưu](docs/Appointment.png) và [bản tóm tắt của bác sĩ](docs/AI.png).

## Mở bản chạy thử

Cần Node.js 24 và npm. Khởi động từ thư mục gốc.

```bash
npm ci --prefix server
npm ci --prefix mobile
npm run export --prefix mobile
npm start --prefix server
```

Mở [MediCare+ trên máy này](http://127.0.0.1:4310). Lần sau chỉ cần chạy `npm start --prefix server`. Nếu đã sửa mã giao diện thì xuất lại bản web và tải lại trang.

Tại màn giới thiệu, nhấn **Đăng nhập → Dùng thử theo vai trò** rồi chọn **Bệnh nhân**, **Bác sĩ** hoặc **Quản trị**. Mỗi tab mới mở trực tiếp từ địa chỉ trên có phiên độc lập. Tránh nhân bản tab đã đăng nhập vì trình duyệt có thể sao chép phiên. Tài khoản mới tự đăng ký luôn là bệnh nhân.

| Vai trò thử | Email | Thao tác đầu tiên |
|---|---|---|
| Bệnh nhân | patient@medicare.test | Đặt lịch khám hoặc Chuyên khoa → Nội khoa → BS. Nguyễn Văn Minh |
| Bác sĩ | doctor@medicare.test | Lịch hẹn → Chờ xác nhận |
| Quản trị | admin@medicare.test | Cài đặt → Cơ sở dữ liệu |

Mật khẩu khởi tạo cho dữ liệu mẫu là `Medicare2026!`. Ba nút trải nghiệm dùng thông tin này. Nếu đã đổi mật khẩu, hãy đăng nhập bằng biểu mẫu. Mã khôi phục tài khoản bệnh nhân hiển thị ngay trong bản thử.

## Demo dữ liệu hai chiều

1. Mở ba tab riêng cho ba vai trò. Quản trị mở **Cài đặt → Cơ sở dữ liệu → slots**. Chọn Nguyễn Văn Minh, ngày mai và một giờ còn thiếu như 18:00. Nhấn **Thêm hoặc mở lại giờ**. Bảng hiển thị 100 dòng mới nhất.
2. Bệnh nhân mở **Đặt lịch khám hoặc Chuyên khoa → Nội khoa → BS. Nguyễn Văn Minh → Đặt lịch khám**. Chọn đúng ngày và giờ. Kiểm tra giá và bấm tiếp tục để giữ chỗ 5 phút.
3. Chọn **Tại bệnh viện** và xác nhận. Mở **appointments** bên quản trị, bấm **Tải lại** nếu bảng đang mở. Đối chiếu số sau MC- với cột id. Trạng thái lúc này là pending.
4. Bác sĩ duyệt lịch. Màn bệnh nhân nhận thay đổi qua WebSocket. Nếu quản trị cũng vừa xử lý thì giao dịch đến sau bị từ chối. Khi hủy hoặc từ chối, giờ được mở lại.
5. Đến giờ hẹn, bác sĩ chọn **Bắt đầu khám**, nhập dữ liệu mẫu, thử **Rút gọn lời dặn**, kê đơn mẫu và xác nhận hoàn tất. Bệnh nhân vào **Hồ sơ → Kết quả khám** để kiểm tra. Quản trị có thể xem lịch sử thao tác ở bảng events.

Thời gian do server tính theo giờ Việt Nam. Lịch ngày mai chưa thể hoàn tất hôm nay. Để thử bước 5 ngay, chọn một lịch mẫu đã xác nhận và đã tới giờ. Một lịch chờ duyệt sẽ không xuất hiện ở vị trí ca tiếp theo của bác sĩ.

**Đặt cho người thân**. Vào **Hồ sơ → Hồ sơ gia đình** để thêm tên và mối quan hệ. Chọn **Đặt lịch cho…** hoặc đổi người khám tại bước 1. Chủ tài khoản quản lý lịch và xem kết quả. Bác sĩ xem lịch sử đúng người. Khi có lịch đang giữ, chờ hoặc xác nhận, ứng dụng chặn xóa hồ sơ. Khi đã xóa, thông tin lịch sử vẫn được lưu. Mỗi tài khoản chỉ đặt được một lịch trong cùng một khung giờ.

**Báo cáo**. Vào **Quản trị → Xem báo cáo** để xem các lượt đã thu theo ngày khám. Khoảng 7 ngày hiển thị từng ngày, 30 và 90 ngày lần lượt nhóm 5 và 15 ngày mỗi cột. Bộ lọc áp dụng cho tổng, biểu đồ và tệp xuất. Ở Tổng quan, hàng đầu thể hiện ngày đang chọn, danh sách cần xử lý bao gồm mọi ngày.

## Android và iOS

- **APK thử nghiệm** dùng trên máy ảo Android x86_64 hoặc thiết bị Android ARM64. Chạy máy chủ trên máy tính trước khi đăng nhập. Máy ảo chuẩn truy cập 10.0.2.2:4310. Với điện thoại Android kết nối USB đã bật gỡ lỗi, chạy `adb reverse tcp:4310 tcp:4310` để chuyển tiếp cổng đến máy tính. Nếu rút cáp, app cần kết nối backend khác.
- **Tự build** cần JDK 17, Android SDK và máy ảo đang chạy. Từ thư mục mobile chạy `npx expo run:android`. Để tạo bản nội bộ có sẵn JS chạy `npx expo prebuild -p android`, sau đó trong mobile/android chạy `./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a,x86_64`. Đây là bản ký thử, chưa cấu hình khóa phát hành cửa hàng.
- **iOS** dùng macOS và Xcode, chạy `npx expo run:ios` trong mobile. Chưa kiểm thử trên iOS. Dùng bản build native để gọi video, không dùng Expo Go.
- **Đổi API** bằng EXPO_PUBLIC_API_URL trước khi build. Không đưa khóa máy chủ vào biến EXPO_PUBLIC. Trong phát triển web, chạy `npm run web --prefix mobile` bên cạnh server. Phím quay lại trong app hoạt động qua mũi tên trên màn hình hoặc nút Back của Android.

## Kiến trúc và dữ liệu

| Thư mục | Chức năng |
|---|---|
| mobile/app | Khởi tạo Expo Router, điều hướng theo tài khoản, kết nối dữ liệu |
| mobile/src | Hệ thống giao diện, trang chủ, lịch khám, tư vấn, hồ sơ, quản trị và cài đặt |
| mobile/assets | Ảnh từ bản thiết kế được cung cấp cho dự án |
| server | Express, PostgreSQL, phiên đăng nhập, WebSocket, xuất Excel và tóm tắt TextRank |
| demo | Bản minh họa React web và SQLite trước đây, độc lập với app chính |

PGlite mặc định lưu tại server/data, một tiến trình server cho mỗi thư mục dữ liệu. Có thể đặt MED_DB thành đường dẫn mới để tạo bộ dữ liệu thử khác. Không commit dữ liệu này. Có thể dùng DATABASE_URL của một **database PostgreSQL thử nghiệm trống, riêng biệt**, kèm SEED_DEMO=1 để nạp dữ liệu mẫu khi khởi tạo. Máy chủ sẽ tạo bảng, chỉ mục và bật RLS. API truy cập dưới quyền chủ bảng và tự kiểm tra vai trò. App không kết nối thẳng vào DB. Không trỏ đến database sản xuất.

## Phạm vi sử dụng

Chỉ dùng với dữ liệu giả. Mặc định server chỉ lắng nghe trên 127.0.0.1. Bản thử hỗ trợ HTTP cục bộ, có sẵn tài khoản truy cập nhanh, OTP mô phỏng và thanh toán giả lập. Không công khai server lên Internet. Chưa triển khai Supabase Cloud, gửi SMS, thu tiền thật, ký số, chống lạm dụng hoặc kiểm định hệ thống y tế.

Trợ lý dùng TextRank để chọn tối đa ba câu có sẵn. Bác sĩ duyệt trước khi dùng. Không gửi hồ sơ sang API AI, không tạo chẩn đoán hay chỉ định điều trị. Nhắc thuốc dùng thông báo cục bộ nếu hệ điều hành cấp quyền. Thông báo quản trị nằm trong hộp thư ứng dụng. Video WebRTC cần hai bên cùng mở cuộc gọi trong hội thoại đã có tin nhắn, có quyền camera và micro trên mạng hỗ trợ kết nối trực tiếp. Chưa cấu hình TURN. Dữ liệu bệnh viện và danh bạ là dữ liệu minh họa.

## Kiểm tra

```bash
npm test --prefix server
npm test --prefix mobile
npm run check --prefix mobile
npm run export --prefix mobile
```

Bản SQLite cũ có thể chạy riêng bằng `npm ci --prefix demo`, `npm run build --prefix demo` và `python3 demo/server.py`. Cổng của bản cũ là 8765.
