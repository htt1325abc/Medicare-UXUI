# MediCare+ · Kế hoạch triển khai trong một ngày

**Mục tiêu đầu tiên** là cho ba tài khoản thao tác trên cùng một lịch hẹn. Bệnh nhân chọn giờ, bác sĩ hoặc quản trị viên duyệt, cả ba thấy đúng trạng thái. Sau khám, kết quả chỉ hiện cho người có quyền.

**Căn cứ thiết kế** là ba PDF xuất từ Figma, mỗi file một trang khổ lớn. Admin có 27 màn, Doctor có 28 màn và Patient có 41 màn. Tổng 96 lượt màn gồm các phiên bản theo vai trò, trạng thái tab và hộp thoại. Không cộng thêm wireframe hoặc bản màu thứ hai. PDF cho thấy bố cục và nhãn nút. Thứ tự chuyển màn, quy tắc nghiệp vụ và các mã dưới đây là đề xuất để triển khai, chưa kiểm tra được liên kết prototype trong Figma.

## 1. Bản đồ 96 màn

Dùng một ứng dụng React Native. Sau khi đăng nhập, máy chủ trả về vai trò và cơ sở được phép truy cập. Router chọn đúng nhóm màn. Chỉ bản thử cục bộ mới có nút đổi vai trò.

| Vai trò | Điều hướng dưới cùng |
|---|---|
| Patient | Trang chủ · Lịch hẹn · Tư vấn · Hồ sơ · Tài khoản |
| Doctor | Trang chủ · Lịch hẹn · Bệnh nhân · Tư vấn · Cá nhân |
| Admin | Tổng quan · Lịch hẹn · Bác sĩ · Bệnh nhân · Cài đặt |

**Quyết định về hai bản Patient.** Ưu tiên bản redesign màu xanh đậm có 5 tab và chuông thông báo ở đầu trang. Giữ chức năng đổi, hủy lịch và thanh toán tại bệnh viện từ bản 4 tab. Giữ đường vào thông báo từ chuông ở cả 3 vai trò. Dùng hộp thoại đăng xuất theo tài khoản đang mở vì bản màu Admin đang minh họa nền hồ sơ bác sĩ.

### Patient · 41 màn

| Mã | Màn hình theo thứ tự trong nhóm | Cách nối |
|---|---|---|
| P01–04 | Khởi động, 3 màn giới thiệu | Lần đầu → đăng nhập hoặc đăng ký. Có phiên hợp lệ thì về đúng trang chủ |
| P05–10 | Đăng ký, đăng nhập, quên mật khẩu, OTP, đặt lại mật khẩu, đăng ký thành công | Đăng ký → xác thực → thành công. Quên mật khẩu → OTP → mật khẩu mới → đăng nhập |
| P11–14 | Trang chủ, tìm chuyên khoa, danh sách bác sĩ, hồ sơ bác sĩ | Tìm theo chuyên khoa, tên hoặc cơ sở → xem phí, đánh giá, lịch trống |
| P15–20 | Chọn ngày và giờ, xác nhận, phương thức thanh toán, thành công, chi tiết, lịch hẹn của tôi | Từ hồ sơ bác sĩ đi P15 → P18 rồi mở P19. Tab Lịch hẹn mở P20 → P19 → đổi hoặc hủy |
| P21–23 | Tư vấn trực tuyến, chat, gọi video | Chọn bác sĩ → hội thoại → cuộc gọi → quay lại hội thoại |
| P24–29 | Kết quả khám, chi tiết kết quả, đơn thuốc, hồ sơ sức khỏe, chỉ số, nhắc uống thuốc | Tab Hồ sơ mở P27 → P24 → P25 hoặc P26. Từ đơn thuốc mở P29 |
| P30–33 | Kiến thức, bệnh viện liên kết, chi tiết bệnh viện, chỉ đường | Từ trang chủ mở kiến thức hoặc cơ sở → bản đồ |
| P34–41 | Thông báo, hồ sơ gia đình, cài đặt, hỗ trợ, đánh giá, giới thiệu, cảm ơn, xác nhận đăng xuất | Chuông → lịch liên quan. Tài khoản → hồ sơ gia đình, cài đặt, hỗ trợ hoặc đăng xuất |

### Doctor · 28 màn

| Mã | Màn hình theo thứ tự trong nhóm | Cách nối |
|---|---|---|
| D01–07 | Đăng nhập, đăng ký, quên mật khẩu, OTP, đặt lại, thành công, đăng xuất | Dùng chung xác thực. Hồ sơ nhân viên cần được mời hoặc phê duyệt |
| D08–10 | Đổi mật khẩu, cá nhân, cập nhật thông tin | Cá nhân → sửa thông tin, bảo mật, lịch làm việc hoặc hỗ trợ |
| D11–12 | Trang chủ, thông báo | Chạm ca kế tiếp hoặc thông báo → đúng chi tiết lịch |
| D13–15 | Danh sách chờ, đã xác nhận, lịch theo ngày | Hai trạng thái dùng chung danh sách. Giữ bộ lọc đã hủy và chuyển sang dạng lịch |
| D16–19 | Chi tiết, từ chối, hủy, xác nhận thành công | Từ chối khi đang chờ, hủy sau khi đã xác nhận. Gửi lý do và tùy chọn đề xuất giờ khác |
| D20–23 | Bệnh nhân của tôi, hồ sơ, kê đơn, hoàn tất khám | Mở bệnh nhân theo ca → ghi nhận kết quả, đơn nếu có, tái khám → ký xác nhận |
| D24–26 | Tư vấn, chat bệnh nhân, trợ lý AI | Hai hội thoại tách biệt. Bản nháp AI chỉ hiển thị cho bác sĩ |
| D27–28 | Lịch làm việc, trung tâm hỗ trợ | Từ Cá nhân → bật ngày, sửa giờ, thời lượng → cập nhật P15 |

### Admin · 27 màn

| Mã | Màn hình theo thứ tự trong nhóm | Cách nối |
|---|---|---|
| A01–07 | Đăng nhập, đăng ký, quên mật khẩu, OTP, đặt lại, thành công, đăng xuất | Chia sẻ thành phần xác thực. Tự đăng ký không cấp quyền quản trị |
| A08–11 | Tổng quan, thông báo, lịch hẹn, chi tiết lịch | Chạm số chờ → danh sách đã lọc → duyệt hoặc từ chối |
| A12–15 | Bác sĩ, hồ sơ bác sĩ, thêm bác sĩ, lịch làm việc | Tạo hồ sơ → gán chuyên khoa, phí, ca, phòng → bật hiển thị trên app |
| A16–17 | Bệnh nhân, hồ sơ bệnh nhân | Tra cứu theo mã hoặc tên → đặt hộ, xem lịch sử được phép, quản lý trạng thái tài khoản |
| A18–20 | Chuyên khoa, chi tiết chuyên khoa, đánh giá | Bật nhận lịch, điều chỉnh phí và bác sĩ, xem phản hồi |
| A21–23 | Thanh toán, báo cáo, khuyến mãi | Đối soát theo giao dịch, hoàn tiền, xuất Excel/PDF và quản lý mã giảm |
| A24–27 | Cài đặt, thông báo đẩy, phân quyền nhân viên, đổi mật khẩu | Super admin, quản lý và lễ tân có bộ quyền riêng tại cơ sở |

## 2. Làm giao diện đẹp hơn mà giữ luồng

| Vị trí | Điều chỉnh đề xuất | Kiểm tra |
|---|---|---|
| P11 | Giữ đầu trang navy, ảnh bác sĩ, thanh tìm kiếm, 4 dịch vụ nhanh và chuyên khoa. Khi có lịch gần nhất, đưa thẻ giờ khám lên trước danh sách bác sĩ | Một lần chạm mở đúng P19. Tên dài không đè ảnh hoặc chuông |
| P14–17 | Cố định thanh phí và nút chính ở đáy. Nhóm giờ theo sáng và chiều. Đánh dấu giờ đã chọn bằng màu và dấu tích. Hiện bác sĩ, cơ sở, người khám và tổng phí xuyên suốt | Quay lại vẫn giữ lựa chọn hợp lệ. Nếu giờ đã hết, đưa về P15 với các giờ gần nhất |
| D11, D13–16 | Dùng trục giờ cho ca trong ngày, ưu tiên ca sắp tới và hàng chờ. Tách nút từ chối khỏi xác nhận, mở phiếu nhập lý do | Chuyển từ thông báo đến đúng ca, không phải tìm lại bệnh nhân |
| A08, A10, A21 | Thẻ số liệu mở danh sách tương ứng, giữ bộ lọc khi quay lại. Phân biệt khoản đã thu, chưa thu và chờ hoàn | Mỗi số tổng khớp dữ liệu chi tiết cùng ngày và cơ sở |
| Cả ba | Một thẻ lịch hẹn dùng chung, cùng mã và trạng thái. Chỉ đổi các trường và thao tác theo quyền | Có giao diện đang tải, chưa có dữ liệu, mất mạng và thử lại. Không hiển thị dữ liệu cũ khi đổi tài khoản |

Giữ bảng màu gốc. Dùng xanh #006DA5 cho nút chính, #069ACA cho điểm nhấn, #101B32 cho chữ chính và #EDF7FC cho nền nhạt. Trạng thái thành công, cần chú ý và hủy có thêm chữ và biểu tượng. Giảm bóng đổ, dùng khoảng cách theo bội số 4, lề 16–20, bo thẻ 16. Đề xuất Be Vietnam Pro, tiêu đề 24–28, nội dung 16, nhãn 13–14. Vùng bấm tối thiểu 48 × 48 đơn vị bố cục. So ảnh với PDF ở chiều rộng 360, 390 và 430, thử tăng cỡ chữ và mở bàn phím.

## 3. Kiến trúc và cơ sở dữ liệu

- **Mobile** dùng React Native, Expo, TypeScript, Expo Router. Dùng TanStack Query cho bộ nhớ đệm và tải lại dữ liệu. Tách nhóm màn theo vai trò, chia sẻ thành phần giao diện và logic lịch hẹn.
- **Backend** dùng Supabase Auth, PostgreSQL, REST API, Realtime và Storage riêng tư. Đọc dữ liệu theo chính sách từng dòng. Ghi nghiệp vụ nhiều bước bằng hàm PostgreSQL trong giao dịch. Edge Functions xử lý AI, gửi thông báo, tạo phiên thanh toán và nhận webhook. [Hướng dẫn Expo](https://docs.expo.dev/guides/using-supabase/)
- **Quản trị DB** dùng Supabase Dashboard → Table Editor để xem bảng, thêm dữ liệu thử và SQL Editor để truy vấn. Nhân viên vận hành dùng app Admin theo quyền. Chỉ cấp quyền Dashboard cho người quản trị kỹ thuật. [Quản lý bảng](https://supabase.com/docs/guides/database/tables)
- **Đồng bộ** bật Postgres Changes cho các bảng cần thiết. Đăng ký kênh theo phạm vi được phép, nhận sự kiện rồi đọc lại truy vấn tương ứng. Đồng bộ lại khi kết nối lại hoặc mở app từ nền. Không đưa bệnh án vào nội dung push. [Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes)

| Nhóm bảng dự kiến | Quan hệ và quy tắc |
|---|---|
| profiles, facilities, memberships | Người dùng gắn với cơ sở và vai trò do backend cấp. Bệnh nhân tự đăng ký. Tách quyền xem doanh thu, duyệt lịch, xem thông tin chuyên môn |
| patients, patient_access | Tách người đặt và người khám. Hồ sơ người thân có phạm vi ủy quyền và ngày hết hạn |
| specialties, doctors, doctor_services | Một dịch vụ nối bác sĩ, chuyên khoa, cơ sở và phí VND. Tách thông tin hiển thị công khai khỏi dữ liệu nhân sự |
| work_shifts, time_off, slots | Sinh khung giờ theo ca và ngày nghỉ. Lưu thời điểm có múi giờ, hiển thị giờ Việt Nam. Cấm trùng khoảng thời gian cho cùng bác sĩ |
| appointments, appointment_events | Lịch trỏ tới slot, bệnh nhân và người đặt. Lưu phí tại lúc đặt. Nhật ký ghi người xử lý, thời điểm, lý do và chuyển trạng thái |
| payments, refunds, promotions | Một lịch có nhiều lần thanh toán, mỗi sự kiện nhà cung cấp chỉ xử lý một lần. Báo cáo tách doanh thu đã thu và hoàn tiền |
| encounters, prescriptions, prescription_items, results | Đơn và kết quả gắn lần khám. Chỉ bác sĩ phụ trách ký phát hành. Bệnh nhân chỉ đọc bản đã phát hành |
| observations, medication_reminders | Chỉ số theo thời gian và lịch nhắc cá nhân theo múi giờ |
| conversations, participants, messages, attachments | Thành viên mới được đọc tin và mở tệp qua đường dẫn ngắn hạn. Tệp đặt trong kho riêng tư |
| notifications, device_tokens, reviews, articles, audit_logs | Hộp thư, thiết bị, đánh giá, bài viết và nhật ký truy cập. Hạn chế thông tin nhạy cảm trong log |

**Phân quyền bắt buộc trong bản mobile.** Bật Row Level Security trên các bảng ứng dụng. Kiểm tra người dùng, cơ sở, quan hệ điều trị và quyền cụ thể tại backend cho từng lệnh. Từ chối theo mặc định. Lễ tân chỉ thấy dữ liệu phục vụ xếp lịch nếu chưa có quyền bổ sung. Không để khóa quản trị hoặc khóa AI trong app. [Cấu hình bí mật phía máy chủ](https://supabase.com/docs/guides/functions/secrets)

## 4. Quy trình một lịch hẹn

1. Admin mở dịch vụ và ca làm việc. Doctor cập nhật giờ nhận khám. Khi có xung đột với ca đã đặt, đưa vào danh sách cần xử lý, không tự xóa lịch của bệnh nhân.
2. P15 chọn giờ. Khi tiếp tục, backend kiểm tra lại giờ, khóa slot và giữ chỗ tạm thời. Đề xuất 5 phút cho MVP. Hết hạn thì giải phóng. Mỗi lần đặt có khóa chống gửi lặp.
3. P16–18 xác nhận bệnh nhân, phí và phương thức. Tại quầy → ghi chưa thu. Online → chỉ ghi đã thu sau xác minh từ nhà cung cấp. Cả hai chuyển lịch sang chờ xác nhận. Tách thông báo “Đã gửi yêu cầu” khỏi “Đã xác nhận lịch”.
4. D16 hoặc A11 duyệt trên cùng một bản ghi. Chỉ cập nhật khi trạng thái hiện tại là pending. Nếu người khác xử lý trước, hiện kết quả mới. Ghi sự kiện và yêu cầu gửi thông báo trong cùng giao dịch.
5. Từ chối hoặc hủy → ghi lý do, mở lại giờ nếu còn hợp lệ, tạo yêu cầu hoàn tiền nếu đã thu. D18 nhắc bác sĩ hủy trước ít nhất 2 giờ. Quy định ngoại lệ và giới hạn hủy của bệnh nhân cần cơ sở chốt. Đổi lịch chỉ giải phóng giờ cũ sau khi giữ được giờ mới.
6. Doctor hoàn tất khám → ký kết quả, đơn nếu có, hẹn tái khám. Patient mở P24–26. Admin chỉ nhận trạng thái vận hành và số liệu theo quyền.

Trạng thái lịch dự kiến đi từ held → pending → confirmed → completed. Nhánh kết thúc sớm gồm expired, rejected và cancelled. Thanh toán có trạng thái riêng gồm unpaid, processing, paid, failed, refund_pending và refunded. Nếu tiền về sau khi giữ chỗ hết hạn, chuyển đối soát và xử lý hoàn tiền, không chiếm lại giờ của người khác.

## 5. AI tại D24–26

Ưu tiên **tóm tắt trước khám** và **soạn nháp lời dặn từ nội dung bác sĩ đã ghi**. Bác sĩ mở hồ sơ được phép, chọn dữ liệu nguồn, xem bản nháp có liên kết đến lần khám gốc, sửa và chủ động xác nhận. Gắn nhãn thông tin thiếu, không điền suy đoán. Không tự chẩn đoán, đề xuất liều, ký đơn hay gửi cho bệnh nhân. Giữ cách nhập thủ công khi AI gặp lỗi.

MVP dùng dữ liệu giả. Trước khi xử lý hồ sơ thật cần đánh giá quyền sử dụng dữ liệu, nhà cung cấp, thời gian lưu, phân quyền, sao lưu, khôi phục và quy trình kiểm duyệt chuyên môn. Chưa triển khai tra cứu tương tác thuốc hoặc gợi ý chẩn đoán trong MVP.

## 6. Lộ trình một ngày

Tính từ lúc bắt đầu, ưu tiên trải nghiệm trên điện thoại. Tất cả 96 lượt màn ở mục 1 vẫn nằm trong phạm vi. Mỗi nhóm phải dùng cùng dữ liệu và cùng thành phần giao diện để tránh làm lại màn và lệch trạng thái. Những tích hợp cần tài khoản của cơ sở dùng môi trường thử nghiệm, không thu tiền hoặc gửi dữ liệu y tế thật.

| Giờ làm việc | Trọng tâm | Kết quả cần kiểm tra |
|---|---|---|
| 01–02 | Đối chiếu PDF, lấy ảnh, định nghĩa màu, chữ, thẻ, biểu mẫu, nút và điều hướng | Ba trang chủ và đăng nhập phân vai, kiểm tra giao diện trên điện thoại |
| 03–04 | Dữ liệu PostgreSQL, tài khoản, quản trị danh mục và lịch làm việc | Mở DB thêm khung giờ, thấy giờ mới trên Patient |
| 05–07 | Đặt lịch, thanh toán thử, duyệt, đổi và hủy | Một mã xuyên suốt 3 vai trò, chống trùng giờ và xử lý lặp |
| 08–09 | Khám, đơn thuốc, hồ sơ, tư vấn, AI | Bác sĩ duyệt nội dung, bệnh nhân chỉ xem hồ sơ của mình |
| 10–11 | Hoàn thiện màn phụ, quản trị, báo cáo, nhắc lịch và trạng thái lỗi | Rà từng nhóm A01–27, D01–28 và P01–41 |
| 12 | Chạy Android, kiểm thử các kích thước, kiểm tra quyền, bàn giao | Bản chạy, hướng dẫn, kết quả kiểm thử và danh sách tích hợp còn cần cấu hình |

Quỹ thời gian trên là mục tiêu cho bản chạy thử trong ngày. Phát hành chính thức và phê duyệt nhà cung cấp bên ngoài cần đánh giá riêng.

## 7. Thử ngay trên máy

Bản minh họa [React web](demo/app.jsx) và [máy chủ Python](demo/server.py) dùng [SQLite](demo/medicare.sqlite). Máy chủ chỉ lắng nghe trên máy hiện tại. Một bác sĩ, một bệnh nhân giả lập, một ngày mẫu 28/12/2026. Không nhập thông tin thật. Chưa có đăng nhập, thanh toán, AI hoặc kết nối Supabase. Tab đang mở đọc lại dữ liệu mỗi giây.

Chạy từ thư mục UXUI bằng `python3 demo/server.py`, rồi mở [bản thử](http://127.0.0.1:8765). Đã có sẵn bản React được biên dịch. Khi sửa mã React, chạy `npm run build` trong demo.

1. Chọn giờ chưa có, bấm **Thêm giờ**. Xem dòng mới ở bảng slots và giờ khả dụng trên điện thoại mẫu. Có thể mở medicare.sqlite bằng DB Browser for SQLite để thêm trực tiếp, ví dụ `INSERT INTO slots(time) VALUES ('17:30')` nếu giờ này chưa tồn tại. Lưu thay đổi để app đọc được.
2. Ở **Bệnh nhân**, chọn giờ và đặt lịch. Mở bảng appointments, kiểm tra mã, slot_id và trạng thái pending. Cột time trong bảng này lấy từ slots.
3. Chuyển sang **Bác sĩ** hoặc **Quản trị viên**, xác nhận lịch. Trở về **Bệnh nhân** kiểm tra cùng mã đã xác nhận. Thử lại với một giờ khác và từ chối để thấy giờ đó mở lại.
4. Tải lại trang để kiểm tra dữ liệu vẫn còn. Có thể mở hai tab để xem cập nhật. Chạy `python3 demo/test_server.py -v` để kiểm tra backend với DB tạm riêng.
