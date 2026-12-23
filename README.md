# Medicare-UXUI · V4.5

**MediCare+** là app đặt lịch và quản lý buổi khám bằng React Native, Expo và TypeScript. Bệnh nhân, bác sĩ và quản trị viên đăng nhập riêng, dùng cùng cơ sở dữ liệu PostgreSQL. Giao diện tiếng Việt dựa trên ba bản xuất Figma của dự án.

[Xem kế hoạch một ngày](PLAN.md) · [Xem kết quả kiểm thử](TESTING.md) · [Xem schema PostgreSQL](server/schema.sql) · [Kế hoạch và mô phỏng V3](docs/PLAN-V3.md)

## V4.5 · Đăng nhập và đăng ký

[Mở MediCare+](https://medicare-uxui.onrender.com) trên điện thoại hoặc máy tính. Mở thẳng đường dẫn này cho mỗi phiên thử. Nếu đã dùng V4.4, tải lại trang hoặc cập nhật APK, rồi đăng nhập lại.

- **Đăng nhập** bằng email hoặc số điện thoại đã lưu và mật khẩu. Hệ thống mở giao diện theo vai trò của tài khoản. DN là cơ sở mặc định. Nhấn **Chọn cơ sở** nếu bạn đăng ký tại nơi khác.
- **Đăng ký** bằng họ tên, email hợp lệ và mật khẩu từ 8 ký tự. Số điện thoại tùy chọn. Tài khoản mới được mở thẳng vào màn hình bệnh nhân. Ứng dụng kiểm tra định dạng và trùng lặp tại cơ sở, chưa xác minh quyền sở hữu email hay số điện thoại. Chỉ nhập dữ liệu giả.
- **Nhớ tài khoản** lưu tên đăng nhập và cơ sở trên thiết bị. Mật khẩu không được lưu bởi tính năng này. Bỏ chọn để xóa gợi ý. Đăng xuất khi dùng máy chung.
- **Mã khôi phục** nằm trong Tài khoản, Cá nhân hoặc Cài đặt tùy vai trò. Nhập mật khẩu hiện tại để tạo mã dự phòng. Lưu mã ở nơi riêng, ứng dụng chỉ hiển thị một lần. Khi quên mật khẩu, chọn đúng cơ sở, nhập email, mã và mật khẩu mới. Đặt lại thành công kết thúc mọi phiên của tài khoản. Mã cũ hết hiệu lực khi tạo mã khác, đổi hoặc đặt lại mật khẩu. Nếu chưa tạo mã hoặc mất mã, cần liên hệ cơ sở để được hỗ trợ. Không có OTP qua email hoặc SMS.

## Dùng thử V4.1–V4.4

[Mở bản online](https://medicare-uxui.onrender.com) · [Kế hoạch và tiêu chí nghiệm thu](docs/PLAN-V4.md) · [Vận hành nhiều cơ sở](docs/TEAM.md)

| Chức năng | Thao tác và kết quả |
| --- | --- |
| **V4.1 · Tiếp nhận QR** | Với lịch đã xác nhận, bệnh nhân chọn **Mã tiếp nhận QR → Tạo mã QR** từ 30 phút trước giờ khám đến cuối ngày. Tại **Tiếp nhận hôm nay → Quét hoặc nhập mã**, quầy quét bằng camera hoặc nhập 10 số, kiểm tra tên, bác sĩ và giờ rồi **Xác nhận cấp số**. Mã dùng một lần, tối đa 5 phút. Tạo lại sẽ thay mã cũ. Cách tra mã MC vẫn dùng được. |
| **V4.2 · Thu hoàn và chốt ca** | Quản lý vào **Cài đặt → Thanh toán → Sổ thu hoàn và chốt ca** để mở ca và ghi tiền đầu ca. Quay lại **Thanh toán** để thu hoặc hoàn. Khi chốt, nhập tiền kiểm đếm và lý do nếu lệch. Mỗi cơ sở mở một ca tiền mặt tại một thời điểm. Các khoản trực tuyến mô phỏng ghi riêng, không cộng vào tiền mặt. |
| **V4.3 · Đánh giá lượt khám** | Bệnh nhân vào **Hồ sơ → Kết quả khám**, mở kết quả rồi đánh giá một lần. Quản lý trả lời từ **Đánh giá chưa trả lời**. Bác sĩ xem **Cá nhân → Đánh giá của bệnh nhân**. Chỉ người gửi và quản lý xem được nhận xét tự nhập và phản hồi. Điểm bác sĩ chỉ tính từ lượt đã hoàn thành. |
| **V4.4 · Nhiều cơ sở** | Super admin tại DN vào **Cài đặt → Quản lý cơ sở → Thêm cơ sở**. Cấp tài khoản quản trị đầu tiên. Mở tab mới, chọn **Chọn cơ sở**, đăng nhập, thêm bác sĩ và mở giờ. Đăng ký bệnh nhân tại đúng cơ sở để đặt thử. Tạm ngừng sẽ thu hồi các phiên tại cơ sở đó. |

Dùng dữ liệu giả. Bệnh nhân mẫu dùng chung tại DN nên mọi người trong nhóm chỉ có thể đánh giá một lần cho cùng lượt mẫu. Để thử độc lập, tạo bệnh nhân riêng và hoàn thành lượt khám mới. Camera trên web cần HTTPS hoặc localhost và quyền của người dùng.

## V4.0 trên web

- **Bệnh nhân** có thể đặt lịch từ trang chủ, chọn giờ gần nhất và theo dõi phiếu tại quầy. Khi tải lại trang trong cùng tab ở bước chọn giờ hoặc xem lại, ứng dụng kiểm tra lại giờ trước khi cho đặt. Chỉ khôi phục lịch thông thường cho bản thân. Ghi chú chỉ được giữ khi quay lại trong ứng dụng.
- **Bác sĩ** thấy lượt hiện tại, lọc người đã đến và chuyển thẳng tới mục còn thiếu trước khi ký. Xét nghiệm và tái khám nằm trong phần tùy chọn.
- **Quản trị** đổi ngày để xem lịch, bác sĩ có ca và yêu cầu chờ duyệt. Quầy tiếp nhận luôn dùng ngày hôm nay. Vào **Bác sĩ → Sửa** để chỉnh thông tin hoặc ảnh.

## Một lượt khám trên ba phiên

| Lễ tân tiếp nhận | Bệnh nhân nhận số | Bác sĩ gọi lượt |
|:---:|:---:|:---:|
| ![Tiếp nhận](docs/v3/admin.png) | ![Phiếu chờ](docs/v3/patient.png) | ![Gọi lượt](docs/v3/doctor.png) |

Ảnh chụp ứng dụng V3.0 trên web với dữ liệu thử. [Các màn Android V2](docs/android-v2) · [Đánh giá V2](docs/REVIEW-V2.md) · [Mô phỏng ban đầu của V3](docs/v3/index.html). Tải tệp HTML về máy để thử các kịch bản đề xuất. Mô phỏng độc lập với app và DB.

## Từ sau khám đến lịch tiếp theo

| Bác sĩ đối chiếu nguồn | Bệnh nhân theo dõi trong ngày | Bệnh nhân chọn giờ thay thế |
|:---:|:---:|:---:|
| ![Trích câu](docs/v3/citations.png) | ![Việc hôm nay](docs/v3/aftercare.png) | ![Chờ xếp lại](docs/v3/replacement.png) |

[Quản lý duyệt nghỉ](docs/v3/leave.png) · [Mời nhận giờ trống](docs/v3/offer.png) · [Lịch sử kết quả](docs/v3/versions.png)

## Dùng chung qua Internet

[Xem hướng dẫn triển khai Render và Supabase](docs/TEAM.md). Bản web cho nhóm cho phép tự đăng ký bệnh nhân với dữ liệu giả. Các tài khoản và mật khẩu bên dưới dành cho máy cục bộ.

## Mở bản chạy thử

Cần Node.js 24 và npm. Khởi động từ thư mục gốc.

```bash
npm ci --prefix server
npm ci --prefix mobile
npm run export --prefix mobile
npm start --prefix server
```

Mở [MediCare+ trên máy này](http://127.0.0.1:4310). Lần sau chỉ cần chạy `npm start --prefix server`. Nếu đã sửa mã giao diện thì xuất lại bản web và tải lại trang.

Nhập email và mật khẩu cục bộ tương ứng với vai trò muốn thử. Mỗi tab mới mở trực tiếp từ địa chỉ trên có phiên độc lập. Tránh nhân bản tab đã đăng nhập vì trình duyệt có thể sao chép phiên. Tài khoản mới tự đăng ký luôn là bệnh nhân.

| Vai trò thử | Email | Thao tác đầu tiên |
|---|---|---|
| Bệnh nhân | patient@medicare.test | Đặt lịch khám hoặc Chuyên khoa → Nội khoa → BS. Nguyễn Văn Minh |
| Bác sĩ | doctor@medicare.test | Lịch hẹn → Chờ xác nhận |
| Quản trị | admin@medicare.test | Cài đặt → Cơ sở dữ liệu |

Mật khẩu khởi tạo cho dữ liệu mẫu là `Medicare2026!`. Chỉ dùng mật khẩu này với dữ liệu mẫu cục bộ.

## Ảnh đại diện bác sĩ

Đăng nhập bằng Super admin hoặc Quản lý. Vào **Bác sĩ → Thêm → Chọn ảnh**, hoặc mở hồ sơ bác sĩ và chọn **Chỉnh sửa → Đổi ảnh**. Dùng **Gỡ ảnh** để chuyển sang chữ viết tắt của tên. **Hoàn tác** trả về ảnh đang lưu. Chọn **Lưu bác sĩ** để áp dụng cho các phiên đang mở.

Ảnh JPG, PNG và WebP tối đa 5 MB và 32 megapixel. Chọn ảnh có khuôn mặt ở giữa vì app cắt vuông theo tâm. Máy chủ chỉ giữ bản JPEG 360 × 360 px trong bảng `doctor_photos` của PostgreSQL. Chỉ dùng ảnh minh họa trong bản thử online. Nhân viên đăng nhập bằng tài khoản và mật khẩu riêng.

## Thử trong vài phút

1. Mở ba tab và đăng nhập bằng ba vai trò trên. Tại **Quản trị → Tổng quan → Tiếp nhận hôm nay**, cuộn xuống cuối và chọn **Tạo hoặc mở lịch mẫu giờ này**. Nút dành cho Super admin của bản thử cục bộ hoặc bản online. Thao tác tạo lịch đã xác nhận với tài khoản mẫu vào mốc 00 hoặc 30 phút vừa qua. Nếu giờ đã kín, chọn lịch xác nhận khác của đúng bác sĩ hoặc thử lại vào mốc tiếp theo.
2. **Bệnh nhân** đưa mã MC trên trang chủ. Tại quầy, tìm mã, đối chiếu họ tên rồi chọn **Xác nhận đã đến**. Bệnh nhân thấy số phiếu, tên người khám, phòng và số lượt trước mình. Có thể mở lại từ **Lịch hẹn → Phiếu khám hôm nay**.
3. **Bác sĩ → Hàng chờ hôm nay** mở lượt đầu tiên đủ điều kiện. Chọn **Gọi** rồi **Bắt đầu khám**. Có thể gọi lại, tạm bỏ lượt hoặc đưa người vừa quay lại vào hàng. Phiếu bệnh nhân tự đổi trạng thái. Khi hoàn tất, bệnh nhân mở kết quả và phòng được giải phóng.
4. **Quản trị → Cài đặt → Cơ sở dữ liệu** xem rooms, slots, visit_queue, appointments và events. Dùng **Tải lại** trên bảng đang mở. Báo cáo 7/30/90 ngày có thời gian chờ và tỷ lệ vắng.

Quầy tiếp nhận từ 30 phút trước hẹn trong cùng ngày. Chỉ bác sĩ được phân công có thể gọi khi tới giờ. Hàng chờ ưu tiên giờ hẹn, sau đó là thời điểm đến. Không đổi hoặc hủy khi đã tiếp nhận. Lễ tân có thể thu hồi lượt chưa gọi nếu nhập nhầm. Chỉ ghi vắng thủ công sau 15 phút với lý do, có thể tiếp nhận lại trong ngày. Trạng thái thanh toán được lưu riêng.

## Thử các luồng V3.1 đến V3.3

- **Phiếu khám và trợ lý** · Khi đang khám, nhập chẩn đoán và lời dặn mẫu. Chờ dòng **Đã lưu nháp lúc…**, mở lại từ **Hàng chờ hôm nay → Tiếp tục khám**. Thử **Trích từ hồ sơ trước**, chạm dòng MC để đọc đoạn gốc rồi chọn từng câu vào nháp. TextRank chạy trên server nội bộ, chỉ xét lý do của lịch này cùng tối đa ba lần trước của đúng người và bác sĩ. Kiểm tra lại trước khi ký.
- **Tái khám và nhắc thuốc** · Thêm thuốc mẫu, chọn **Sau 7 ngày** hoặc nhập khoảng ngày dạng YYYY-MM-DD rồi hoàn tất. Tại **Bệnh nhân → Việc hôm nay**, chọn người khám, chọn một trong ba giờ được gợi ý hoặc mở **Đặt tái khám**. Hủy lịch mới để kiểm tra đề xuất còn hạn xuất hiện lại. **Nhắc theo đơn** cho phép tự đặt giờ và ngày, sửa trạng thái trong ngày và xem nhật ký. Nhắc thủ công cũ nằm riêng ở Hồ sơ. Lời nhắc hệ điều hành được đặt trên máy tạo nhắc nếu cấp quyền, nên dừng trên chính máy đó.
- **Kết quả đến sau** · Chọn **Hẹn trả ngày mai** trước khi ký. Mở lại từ **Bác sĩ → Chờ trả kết quả**. Nhập nội dung, xem trước rồi duyệt. Bệnh nhân có thể mở từ thông báo và xem các phiên bản. Quản lý chỉ thấy số phiếu chờ và quá hạn.
- **Đổi ca** · Vào **Bác sĩ → Ca làm và nghỉ phép → Xin nghỉ**, chọn ngày và giờ của một lịch đã đặt, chưa tiếp nhận. Vào **Quản trị → Điều phối lịch**, kiểm tra các lịch và phí, duyệt nghỉ rồi mở lịch cần xếp lại. Gửi tối đa ba giờ khác cùng bác sĩ. Bệnh nhân chọn giờ mới, từ chối hoặc yêu cầu gọi lại. Chọn giờ thành công giữ mã lịch và phí, chuyển về chờ duyệt. Không giữ riêng các giờ đề xuất này.
- **Danh sách chờ** · Bệnh nhân chọn **Đợi giờ trống**, bác sĩ, ngày mai và buổi tối khi chưa có giờ. Bác sĩ mở thêm 18:00 ngày mai từ **Lịch làm việc** hoặc **Mẫu tuần**. Lời mời giữ chỗ riêng 5 phút, đến lượt tiếp theo khi bị bỏ qua hoặc hết hạn. Nhận giờ xong vẫn cần hoàn tất bước xác nhận đặt lịch. Mỗi tài khoản đợi cho bản thân, tối đa một yêu cầu hoạt động với mỗi bác sĩ. Tính năng này độc lập với số chờ tại phòng khám.
- **Đối chiếu dữ liệu** · Super admin mở thêm được follow_ups, time_off, shift_templates, waitlist_entries và slot_offers. Quản lý xem số giờ đã lấp từ danh sách chờ và số đề xuất tái khám đã đặt trong báo cáo. Dữ liệu nháp, đơn và nhật ký không nằm trong trình duyệt bảng quản trị.

## Demo dữ liệu hai chiều

1. Mở ba tab riêng cho ba vai trò. Quản trị mở **Cài đặt → Cơ sở dữ liệu → slots**. Chọn Nguyễn Văn Minh, ngày mai và một giờ còn thiếu như 18:00. Nhấn **Thêm hoặc mở lại giờ**. Bảng hiển thị 100 dòng mới nhất.
2. Bệnh nhân mở **Đặt lịch khám hoặc Chuyên khoa → Nội khoa → BS. Nguyễn Văn Minh → Đặt lịch khám**. Chọn đúng ngày và giờ. Kiểm tra giá và bấm tiếp tục để giữ chỗ 5 phút.
3. Chọn **Tại bệnh viện** và xác nhận. Mở **appointments** bên quản trị, bấm **Tải lại** nếu bảng đang mở. Đối chiếu số sau MC- với cột id. Trạng thái lúc này là pending.
4. Bác sĩ duyệt lịch. Màn bệnh nhân nhận thay đổi qua WebSocket. Nếu quản trị cũng vừa xử lý thì giao dịch đến sau bị từ chối. Khi hủy hoặc từ chối, giờ được mở lại.
5. Đúng ngày, lễ tân tiếp nhận tại quầy. Đến giờ hẹn, bác sĩ gọi lượt và chọn **Bắt đầu khám**, nhập dữ liệu mẫu, thử **Rút gọn lời dặn**, kê đơn mẫu và xác nhận hoàn tất. Bệnh nhân vào **Hồ sơ → Kết quả khám** để kiểm tra. Quản trị có thể xem lịch sử thao tác ở bảng events.

Thời gian do server tính theo giờ Việt Nam. Lịch ngày mai chưa thể hoàn tất hôm nay. Để thử bước 5 ngay, chọn một lịch mẫu đã xác nhận và đã tới giờ. Một lịch chờ duyệt sẽ không xuất hiện ở vị trí ca tiếp theo của bác sĩ.

**Đặt cho người thân**. Vào **Hồ sơ → Hồ sơ gia đình** để thêm tên và mối quan hệ. Chọn **Đặt lịch cho…** hoặc đổi người khám tại bước 1. Chủ tài khoản quản lý lịch và xem kết quả. Bác sĩ xem lịch sử đúng người. Khi có lịch đang giữ, chờ hoặc xác nhận, ứng dụng chặn xóa hồ sơ. Khi đã xóa, thông tin lịch sử vẫn được lưu. Mỗi tài khoản chỉ đặt được một lịch trong cùng một khung giờ.

**Báo cáo**. Vào **Quản trị → Xem báo cáo** để xem các lượt đã thu theo ngày khám. Khoảng 7 ngày hiển thị từng ngày, 30 và 90 ngày lần lượt nhóm 5 và 15 ngày mỗi cột. Bộ lọc áp dụng cho tổng, biểu đồ và tệp xuất. Trong Excel, trang **Sổ thu hoàn** dùng ngày ghi giao dịch theo giờ Việt Nam từ V4.2. Doanh thu ngày khám và dòng tiền trong ngày có thể khác nhau. Không tự gán ngày thu cho dữ liệu cũ. Ở Tổng quan, hàng đầu thể hiện ngày đang chọn, danh sách cần xử lý bao gồm mọi ngày.

## Android và iOS

- **APK V4.5 online** dùng máy chủ Render. Đặt `EXPO_PUBLIC_API_URL=https://medicare-uxui.onrender.com` khi build.
- **APK cục bộ** dùng trên máy ảo Android x86_64 hoặc thiết bị Android ARM64. Chạy máy chủ trên máy tính trước khi đăng nhập. Máy ảo chuẩn truy cập 10.0.2.2:4310. Với điện thoại Android kết nối USB đã bật gỡ lỗi, chạy `adb reverse tcp:4310 tcp:4310` để chuyển tiếp cổng đến máy tính. Nếu rút cáp, app cần kết nối backend khác.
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

Chỉ dùng với dữ liệu giả. Mặc định server chỉ lắng nghe trên 127.0.0.1. Bản thử hỗ trợ HTTP cục bộ và thanh toán giả lập. Giữ server cục bộ trong mạng riêng. Chỉ dùng cấu hình Render và Supabase khi triển khai lên Internet. Chưa tích hợp gửi SMS, thu tiền thật, ký số hoặc kiểm định hệ thống y tế.

Trợ lý dùng TextRank để chọn tối đa ba câu có sẵn. Bác sĩ duyệt trước khi dùng. Không gửi hồ sơ sang API AI, không tạo chẩn đoán hay chỉ định điều trị. Nhắc thuốc dùng thông báo cục bộ nếu hệ điều hành cấp quyền. Thông báo quản trị nằm trong hộp thư ứng dụng. Video WebRTC cần hai bên cùng mở cuộc gọi trong hội thoại đã có tin nhắn, có quyền camera và micro trên mạng hỗ trợ kết nối trực tiếp. Chưa cấu hình TURN. Dữ liệu bệnh viện và danh bạ là dữ liệu minh họa.

## Kiểm tra

```bash
npm test --prefix server
npm run test:restart --prefix server
npm test --prefix mobile
npm run check --prefix mobile
npm run export --prefix mobile
npm run test:web --prefix server
```

Bản SQLite cũ có thể chạy riêng bằng `npm ci --prefix demo`, `npm run build --prefix demo` và `python3 demo/server.py`. Cổng của bản cũ là 8765.
