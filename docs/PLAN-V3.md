# MediCare+ V3 · Từ quầy tiếp nhận đến lần tái khám

Đã triển khai V3.0 đến V3.3 trong bản thử ngày 22/12/2026. [Xem hướng dẫn chạy](../README.md) · [Xem kiểm thử](../TESTING.md). Phần dưới giữ kế hoạch và dự toán ban đầu.

Đề xuất ngày 21/12/2026 dựa trên [V2 tại a3210bd](https://github.com/htt1325abc/Medicare-UXUI/tree/a3210bd). [Mở mô phỏng ba vai trò](v3/index.html) trong trình duyệt sau khi tải về máy. Mô phỏng dùng dữ liệu giả, độc lập với ứng dụng V2.

**Ưu tiên bản V3.0 cho ngày đi khám.** Mở ba phiên trên cùng mã lịch. Lễ tân xác nhận người bệnh đã đến. Bệnh nhân nhận số thứ tự, thấy số người đang chờ trước mình. Bác sĩ gọi số và mở đúng hồ sơ. Lễ tân nhìn thấy phòng nào đang bận và ai còn chờ. Khi bác sĩ phát hành kết quả, cả ba màn cùng đổi trạng thái. Đây là kịch bản nghiệm thu đầu tiên.

## V2 đang dừng ở đâu?

| V2 đang có | Việc còn phải làm thủ công | Đề xuất |
|---|---|---|
| [Lịch hẹn](../server/schema.sql) đi từ đã xác nhận tới hoàn tất. [Màn lịch](../mobile/src/schedule.ts) xét trạng thái và giờ hẹn. | Đến giờ chưa cho biết bệnh nhân đã có mặt hay bác sĩ đang bận. | V3.0 · Tiếp nhận, xếp hàng, gọi lượt, ghi nhận vắng. |
| [Bác sĩ nhập ngày tái khám](../mobile/src/clinic.tsx) bằng văn bản. [Bệnh nhân](../mobile/src/care.tsx) xem lời dặn, tự tạo nhắc thuốc và tự tìm giờ mới. | Khó theo dõi tái khám nào chưa đặt, đã đặt hay bị hủy. | V3.1 · Kế hoạch sau khám theo đúng người, nối lần trước với lần sau. |
| [Ca làm và đổi giờ](../server/service.mjs) xử lý từng ngày hoặc từng lịch. Đổi giờ hiện giới hạn trong cùng bác sĩ. | Bác sĩ nghỉ đột xuất, nhân viên phải tìm từng lịch và liên hệ lại. Giờ vừa hủy chỉ hiện lại trong danh sách trống. | V3.2 · Lịch tuần, ngoại lệ, đề xuất đổi lịch và danh sách chờ giờ trống. |
| [Trợ lý hiện có](../server/service.mjs) trích câu từ tối đa ba lần khám trước của bác sĩ. Kết quả xét nghiệm nằm trong một ô chữ. | Khó bổ sung kết quả đến sau buổi khám, tra nguồn từng câu hay khôi phục phiếu đang soạn. | V3.3 · Phiếu kết quả nhiều đợt, lưu nháp, hỗ trợ soạn có nguồn và duyệt. |

## Thứ tự bàn giao

Ước tính theo ngày công của một lập trình viên quen dự án, gồm giao diện React Native, API, thay đổi dữ liệu, test tự động, kiểm tra web và máy ảo Android. Giả định một cơ sở, lịch hẹn trực tiếp, dữ liệu mẫu, thông báo trong app. Mỗi đợt có thể trình diễn riêng. Đánh giá lại dự toán sau V3.0.

| Đợt | Công sức | Bệnh nhân | Bác sĩ | Quản trị và lễ tân |
|---|---:|---|---|---|
| **V3.0** | 5–7 ngày | Phiếu chờ trực tiếp | Gọi lượt, khám đúng người | Tiếp nhận theo mã, bảng phòng, thống kê chờ |
| **V3.1** | 4–6 ngày | Việc hôm nay, đặt tái khám, nhật ký nhắc | Đề xuất thời gian tái khám | Theo dõi lịch hẹn lại chưa đặt |
| **V3.2** | 5–7 ngày | Xin giờ sớm, chấp nhận hoặc bỏ qua | Ca lặp, xin nghỉ, xem lịch bị ảnh hưởng | Duyệt nghỉ, điều phối đổi lịch và lấp giờ trống |
| **V3.3** | 4–6 ngày | Xem kết quả bổ sung, lịch sử phiên bản | Lưu nháp, trích dẫn AI, phát hành kết quả | Thống kê số phiếu đang xử lý theo quyền |

Tổng dự kiến **18–26 ngày công**. Nếu chỉ có một tuần, ưu tiên bản V3.0 dùng mã lịch. Để quét QR bằng camera cho phần mở rộng khi thao tác nhập mã đã ổn định. Không tính tích hợp ngân hàng, SMS, hạ tầng đám mây, nhiều chi nhánh hay phát hành lên cửa hàng vào ước lượng.

## V3.0 · Một lượt khám tại phòng khám

| Thời điểm minh họa | Thao tác | Phản hồi có thể kiểm chứng |
|---|---|---|
| 08:18 | Bệnh nhân đưa mã MC-1042 của lịch 08:30. Lễ tân tìm mã, đối chiếu người khám và chọn **Xác nhận đã đến**. | Chỉ một số A-017 được cấp tại phòng A. Trang chủ bệnh nhân hiển thị hai lượt phía trước. Bác sĩ thấy người vừa đến trong hàng chờ của mình. |
| 08:30 | Sau hai lượt trước, bác sĩ nhấn **Gọi A-017**. | Bệnh nhân thấy **Mời vào phòng A**, kèm thông báo trong app. Lễ tân thấy giờ gọi. Gọi lại giữ số cũ. |
| 08:31 | Bác sĩ kiểm tra người bệnh, bấm **Bắt đầu khám**. | Mở hồ sơ của người được đặt, kể cả người thân. Chặn thao tác đổi, hủy và gọi ca khác trong phòng đang bận. |
| 08:46 | Bác sĩ xác nhận hoàn tất. | Kết quả, sự kiện và trạng thái hoàn tất được ghi cùng giao dịch. Phòng sẵn sàng cho lượt tiếp. Nếu chưa thu phí thì khoản đó vẫn chưa thu. |

**Quy tắc đề xuất cho bản thử**

- Phòng có mã và được gán cho ca làm. Một phòng phục vụ một bác sĩ tại một thời điểm. Chỉ tiếp nhận lịch đã xác nhận đúng ngày, từ 30 phút trước giờ hẹn theo máy chủ. Lễ tân tra mã rồi đối chiếu người khám. Mã lịch chỉ dùng để tra cứu.
- Xếp người đã đến theo giờ hẹn, sau đó theo thời điểm tiếp nhận và mã lượt. Số phiếu cố định, số người phía trước tính lại theo hàng thực tế. Chỉ gọi khi tới giờ. Hiển thị số lượt, tránh hứa chính xác số phút chờ khi chưa có dữ liệu. Đây là sắp xếp hành chính cho ca theo hẹn.
- Sau khi tiếp nhận, khóa tự đổi hoặc hủy. Lễ tân được thu hồi tiếp nhận nhập nhầm trước khi gọi, có lý do và nhật ký. Khách đã được gọi nhưng chưa vào có thể **Tạm bỏ lượt → Gọi lại**. Quá giờ 15 phút chỉ hiện cảnh báo. Lễ tân xác nhận vắng sau khi kiểm tra, có thể khôi phục trong ngày nếu ca còn hiệu lực. Khoản đã thu cần đối soát riêng.
- Lịch đang khám chỉ có một bác sĩ phụ trách. Bấm hoàn tất hai lần trả về cùng kết quả. Lịch V2 đã hoàn tất vẫn đọc được. Lịch đã xác nhận từ trước khi nâng cấp cần gán phòng trước khi tiếp nhận. Giữ quy tắc chặn khám sớm của V2.

**Bố cục** · Giữ năm tab mỗi vai trò. Phiếu hẹn ở trang chủ bệnh nhân đổi thành phiếu chờ và sau đó thành lối mở kết quả. Bác sĩ mở **Hôm nay** với nhóm đang khám, đã đến, chưa đến. Quản trị mở **Tiếp nhận** từ Tổng quan, lọc theo phòng và tìm mã. Tách rõ **Chờ duyệt lịch**, **Đợi giờ trống** và **Chờ vào khám**.

**Chia nhỏ công việc**

1. Ngày 1–2 · Tạo phòng, cấp số trong giao dịch, kiểm tra quyền, xử lý chuyển trạng thái và lịch cũ. Viết kiểm thử cho hai máy cùng tiếp nhận và hai bác sĩ cùng chiếm phòng.
2. Ngày 3–4 · Nối quầy, phiếu bệnh nhân, hàng chờ bác sĩ và nút hoàn tất. Đồng bộ qua WebSocket, đọc lại trạng thái khi trở lại ứng dụng.
3. Ngày 5–7 · Vắng, gọi lại, thu hồi, thống kê và đối chiếu DB. Thử ba phiên, mất mạng, cỡ chữ lớn, đóng gói APK nội bộ.

## V3.1 · Sau khi rời phòng khám

- Bác sĩ chọn ngày hoặc khoảng ngày tái khám khi hoàn tất, được bỏ trống. Lưu nội dung tự do cũ để đọc. Không tự diễn giải ngày từ văn bản cũ.
- Trên **Việc hôm nay**, bệnh nhân chọn đúng hồ sơ, thấy lời dặn đã công bố và khung ngày được đề xuất. **Đặt tái khám** gợi ý ba giờ trống cùng bác sĩ. Chọn giờ rồi dùng lại quy trình giữ chỗ, kiểm tra phí và xác nhận hiện tại.
- Từ đơn đã phát hành, người dùng chọn giờ, ngày bắt đầu và ngày kết thúc lời nhắc. Nhật ký cho phép đánh dấu đã thực hiện, bỏ qua hoặc sửa lại. Tách từng người thân. Khi từ chối quyền thông báo, danh sách trong app vẫn hoạt động.
- Lễ tân chỉ xem danh sách cần liên hệ để đặt lịch khi được phép. Nếu lịch mới bị hủy, mở lại đề xuất cũ còn hạn. Một đề xuất chỉ có tối đa một lịch mới đang hiệu lực.
- **Nghiệm thu** · Đặt cho người thân ở hai tab đồng thời, hủy rồi đặt lại. Truy được mã lịch trước và sau, không phát sinh hai lịch đang hiệu lực, việc của người thân không lẫn với chủ tài khoản.

## V3.2 · Ca nghỉ và giờ trống

- Bác sĩ tạo mẫu tuần, ngày nghỉ và yêu cầu ngoại lệ. Quản lý xem trước số giờ trống, lịch đã đặt và khoản đã thu bị ảnh hưởng. Chặn nhận thêm trong ca nghỉ. Lịch cũ vẫn có lịch sử và được gắn cờ cần xử lý.
- Gửi tối đa ba giờ thay thế. Bệnh nhân chủ động chọn, từ chối hoặc yêu cầu liên hệ. Giữ lịch gốc đến khi giao dịch đổi thành công. Nếu ca gốc đã đóng thì ghi rõ đang chờ xếp lại, không gọi lượt cho ca đó.
- Khi hết giờ, bệnh nhân đăng ký khoảng ngày và buổi mong muốn. Lúc có người hủy, mời lần lượt theo thời điểm đăng ký của những người phù hợp. Một đề nghị giữ giờ độc quyền 5 phút theo đồng hồ máy chủ. Từ chối hoặc hết hạn thì mời tiếp. Đưa giờ về công khai khi hết danh sách.
- **Nghiệm thu** · Một người bỏ qua, người thứ hai nhận. Yêu cầu nhận trễ hoặc đặt trực tiếp cùng lúc không chiếm được giờ đã giữ. Sau khi khởi động lại server, xử lý được các lời mời đã hết hạn. Báo cáo tách giờ được lấp lại khỏi số đơn đặt thông thường.

## V3.3 · Hồ sơ khám và trợ lý

- Bác sĩ lưu nháp tự động theo ca, thấy lần lưu cuối, mở lại từ thiết bị khác. Nếu hai phiên cùng sửa, báo xung đột và giữ bản đang nhập. Bản nháp chỉ hiển thị cho bác sĩ phụ trách.
- Cho phép hẹn trả kết quả bổ sung, ghi nội dung, duyệt và phát hành từng phiên bản sau khi hoàn tất ca. Bệnh nhân nhận thông báo chung, mở xem bản mới và lịch sử sửa. Quản lý xem số phiếu tồn, không xem nội dung.
- Mở rộng TextRank cục bộ để mỗi câu trích dẫn dẫn về lần khám, trường dữ liệu và đoạn gốc. Bác sĩ chọn câu để đưa vào nháp, sửa và duyệt thủ công. Không tự đưa ra chẩn đoán, kê đơn hoặc gửi nội dung cho bệnh nhân. Khi không có nguồn phù hợp vẫn soạn tay được.
- **Nghiệm thu** · Đóng ứng dụng giữa lúc viết rồi mở lại bản đã lưu. Câu trích dẫn mở đúng lần khám của đúng người. Phát hành hai lần liên tiếp không tạo hai thông báo cho cùng một phiên bản.

## Kỹ thuật và cách chứng minh dữ liệu đồng bộ

Giữ React Native, Express, PostgreSQL/PGlite và WebSocket hiện có. Các tên bảng và thao tác sau là đề xuất. Chia phần xử lý theo nghiệp vụ phía sau [API hiện tại](../server/api.mjs). Kiểm tra quyền theo tài khoản trong từng thao tác, dùng giờ Việt Nam của máy chủ.

| Đợt | Bổ sung dữ liệu | Điểm cần giữ khi tích hợp |
|---|---|---|
| 3.0 | `rooms`, `slots.room_id`, `visit_queue`, mở rộng `events` | Một hàng đợi cho mỗi lịch, số duy nhất theo phòng và ngày. Lưu mốc đến, gọi, bắt đầu, kết thúc. Chặn hai lượt được gọi hoặc đang khám cùng phòng hay cùng bác sĩ. |
| 3.1 | `follow_ups`, `reminder_plans`, `reminder_logs` | Gắn mã lịch gốc, mã lịch tiếp theo, chủ tài khoản và người khám. Không tự gán nhắc cũ của tài khoản sang người thân. |
| 3.2 | `shift_templates`, `time_off`, `waitlist_entries`, `slot_offers` | Dùng chung kiểm tra và khóa khung giờ với đặt trực tiếp. Khi nhận lời mời phải chuyển giữ giờ sang lịch trong một giao dịch. |
| 3.3 | `encounter_drafts`, `result_versions`, nguồn trích dẫn theo ca | Kiểm tra phiên bản trước khi ghi. Chỉ trả kết quả đã phát hành về phiên bệnh nhân. Không đưa nội dung bệnh án vào bảng duyệt DB của admin. |

**Trạng thái V3.0** · Giữ `appointments.status = confirmed` trong lúc chờ và đang khám. Tách trạng thái quầy trong `visit_queue` theo chuỗi `waiting → called → in_progress → done`. Có nhánh `called → skipped → waiting`, thu hồi về `withdrawn` và ghi vắng `no_show` kể cả khi chưa cấp số. Phiếu đã thu hồi có thể được kích hoạt lại, giữ nhật ký. Ghi `completed` và `done` cùng lúc. Tách thanh toán khỏi tiếp nhận.

Cập nhật đồng thời [bộ lọc mobile](../mobile/src/schedule.ts), [xử lý trên server](../server/service.mjs) và báo cáo để lịch vắng, đã thu hồi hay đã qua giờ được hiển thị đúng nhóm. Tách danh sách **đã đến** khỏi phép lọc giờ sắp tới của V2. Khi ca đã được gọi, chặn đổi giờ kể cả qua API. Trước khi xử lý giao dịch, kiểm tra lại trạng thái và phiên bản. Khi có xung đột, tải lại và nêu rõ ai đã xử lý.

**Bài thử ba phiên và DB**

1. Tạo lịch mẫu đã xác nhận đúng ngày. Mở phiên bệnh nhân, bác sĩ và quản trị. Từ **Cài đặt → Cơ sở dữ liệu**, Super admin xem mã lịch, phòng và trạng thái hàng đợi. Chỉ hiện các cột vận hành.
2. Hai cửa sổ quầy cùng tiếp nhận một mã. Chỉ tạo một số. Sau khi ghi thành công, báo cho các phiên liên quan đọc lại dữ liệu theo quyền. Bệnh nhân chỉ nhận phiếu của mình và số đếm, không nhận danh sách người khác.
3. Ngắt mạng phía bệnh nhân, gọi lượt rồi mở lại mạng. Trạng thái phải khôi phục từ DB. Không hiện thành công nếu yêu cầu chưa được xác nhận. Thử lại thao tác với cùng mã yêu cầu không tạo bản ghi trùng.
4. Kết thúc ca, khởi động lại backend và đối chiếu `appointments`, `visit_queue`, `events` theo mã. Phiên bác sĩ và bệnh nhân thấy kết quả đúng quyền. Lễ tân không thấy nội dung khám hoặc doanh thu.
5. Chạy lại 15 bài kiểm thử V2 sau khi điều chỉnh dữ liệu đầu vào theo bước tiếp nhận mới. Bổ sung ca trùng số, sai bác sĩ, chưa tới giờ, thu hồi, vắng, ca qua ngày và sai người thân. So giao diện ở 360, 390 và 430 px, cỡ chữ 130%.

**Cách đánh giá** · Đo từ lúc mở quầy tới lúc cấp số, từ lúc xác nhận đến tới lúc bắt đầu khám, tỷ lệ lịch vắng trong số lịch đã đến hạn và tỷ lệ đề xuất tái khám được đặt trong hạn. Hiển thị riêng cỡ mẫu và khoảng ngày. Mục tiêu thử trong mạng cục bộ là cập nhật sang hai phiên còn lại trong 2 giây ở ít nhất 19/20 lần và không cấp trùng số trong thử nghiệm đồng thời. Kết quả đo trên máy phát triển được cập nhật trong [TESTING.md](../TESTING.md).

## Phần để sau

Ưu tiên tùy nhu cầu sau khi chạy thử bốn đợt. Quét QR có mã dùng một lần và nhập mã dự phòng. Sổ thu, hoàn và chốt quầy theo ca với lịch sử giao dịch, đối chiếu độc lập với ngày khám. Đánh giá được gắn với lần khám đã hoàn tất. Quản lý nhiều cơ sở với quyền và lịch riêng. Tích hợp xác thực, thanh toán, thông báo nền và thử thiết bị thật là phạm vi riêng trước khi cân nhắc sử dụng dữ liệu thật.
