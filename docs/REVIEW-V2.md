# MediCare+ · Đánh giá trải nghiệm và kế hoạch phát triển

**Mốc đánh giá** · 21/12/2026 · [Mã nguồn 0669aad](https://github.com/htt1325abc/Medicare-UXUI/tree/0669aad) · [Bản đồ luồng gốc](../PLAN.md) · [Kiểm thử bản đầu](../TESTING.md)

**Quyết định đề xuất**. Dành ngày cải tiến đầu tiên cho hành trình bệnh nhân từ lúc mở app đến khi biết lịch đã được duyệt hay chưa. Tạm giữ phạm vi AI, video và thanh toán như hiện tại. Đo mức dễ dùng trước khi mở thêm tính năng.

![Đề xuất ba trang chủ MediCare+](v2/overview.png)

[Mở trang so sánh khi đã tải repo về máy](v2/index.html) · [Chưa có lịch](v2/first.png) · [Đã có lịch](v2/patient.png) · [Chọn giờ](v2/booking.png) · [Bác sĩ](v2/doctor.png) · [Quản trị](v2/admin.png)

Năm hình là đề xuất bố cục ở 390 × 844 với dữ liệu minh họa tại thời điểm đánh giá V1. Xem [ảnh Android V2 đã triển khai](../README.md) và [kết quả kiểm thử V2](../TESTING.md). Để xem lại đề xuất, mở tệp HTML trong trình duyệt, hoặc chạy `python3 -m http.server 4311 --bind 127.0.0.1 --directory docs` từ thư mục gốc rồi mở [trang so sánh](http://127.0.0.1:4311/v2/). GitHub chỉ hiển thị mã của tệp HTML.

## 1. Chẩn đoán

Bản đầu làm tốt việc nối ba vai trò bằng một mã lịch. Bản thử đã chứng minh được thêm giờ, đặt lịch, tránh trùng giờ, duyệt, xem kết quả và lưu dữ liệu qua lần khởi động lại. Điểm yếu dễ thấy nhất là màn hình gần như giữ nguyên khi nhu cầu người dùng thay đổi. Một người vừa cài app cần tìm đúng bác sĩ. Người đã đặt lịch muốn biết khi nào đi và đến đâu. Hiện cả hai đều nhìn thấy cùng ảnh quảng bá, hai nút đặt lịch và nhiều lối tắt trước thông tin cá nhân.

| Khía cạnh | Nhận định | Ảnh hưởng |
|---|---|---|
| Chức năng nền | Khá ở luồng chính với dữ liệu mẫu. Có giữ chỗ, đổi, hoàn tiền thử, phân quyền và nhật ký. | Giữ backend hiện tại trong đợt đổi giao diện. Thêm kiểm thử cho các trường hợp gián đoạn. |
| Thị giác | Màu xanh và chữ tiếng Việt dễ nhận diện. Quá nhiều thẻ có bóng, tiêu đề đậm và ô màu cùng độ nổi. | Khó thấy việc quan trọng. Dành nền đậm cho phiếu hẹn, dùng hàng phẳng cho danh sách. |
| Thao tác | Trở lại để sửa làm mất dữ liệu. Cuộn ngang nhiều dải lọc. Một số trạng thái thiếu đường xử lý tiếp theo. | Dễ nhập lại hoặc chọn sai. Ưu tiên sửa trạng thái biểu mẫu và giữ ngữ cảnh. |
| Tính riêng theo vai trò | Bác sĩ và quản trị dùng chung phần đầu và danh sách. Các chỉ số thiếu ngữ cảnh. | Ca chờ duyệt lẫn ca đã hẹn. Quản trị khó thấy việc đang tồn. |
| Độ sẵn sàng | Dữ liệu mẫu, OTP và giao dịch mô phỏng. Chưa kiểm thử iOS, hai máy gọi video hoặc thông báo nền. | Chỉ trình diễn bằng dữ liệu giả. Tách các yêu cầu triển khai thật thành đợt riêng. |

**Căn cứ**. Đã xem lại ảnh Android, đối chiếu ba bản PDF xuất từ Figma và kiểm tra luồng đặt giờ trên web. TypeScript và 6/6 nhóm kiểm thử server đã qua tại mốc đánh giá. Đây là đánh giá của người rà sản phẩm, chưa có kết quả thử nghiệm người dùng. PDF cho biết cấu trúc và hình ảnh, chưa xác minh được tương tác trong prototype Figma gốc.

## 2. Những điểm cần xử lý

Ưu tiên P0 cho lỗi gây mất dữ liệu hoặc dễ hiểu sai trạng thái. P1 cho việc cản trở quyết định thường gặp. P2 cho việc mở rộng và hoàn thiện sau khi luồng chính ổn định.

| Mức | Bằng chứng | Thay đổi và tiêu chí đạt |
|---|---|---|
| P0 · Đặt lịch | Đã thử trên web. Đi từ Đặt lịch ngay → Nội khoa → BS. Nguyễn Văn Minh → Đặt lịch khám → 08:30. Nhập ghi chú, chọn Tiếp tục rồi Quay lại. Giờ chọn và ghi chú mất, nút Tiếp tục bị vô hiệu hóa. [Điều hướng](../mobile/app/index.tsx#L245) và [trạng thái cục bộ](../mobile/src/visits.tsx#L125). | Giữ bản nháp trong phiên theo người khám và bác sĩ. Trở lại vẫn còn ngày, giờ, ghi chú. Nếu giờ bị lấy thì chỉ bỏ giờ, nêu lý do và gợi ý giờ mới. Xóa nháp khi đặt xong, bỏ hẳn luồng hoặc đăng xuất. |
| P0 · Ca tiếp theo | [Ảnh bác sĩ](Doctor.png) cho thấy lịch chờ duyệt nằm dưới “Lịch khám tiếp theo”. [Danh sách](../mobile/src/home.tsx#L100) trộn pending và confirmed. [Sắp tới](../mobile/src/visits.tsx#L476) chỉ lọc theo trạng thái. | Ca tiếp theo phải đã xác nhận, còn hiệu lực. Tách hàng duyệt và lịch quá giờ cần xử lý. Kiểm tra ngày giao nhau, ca bị hủy và danh sách trống. |
| P0 · Hoàn tất khám | Đã xác minh trên PGlite tạm. Một lịch đã duyệt ngày 22/12 được [server](../server/service.mjs#L384) cho hoàn tất ngày 21/12. | Đề xuất dùng đồng hồ máy chủ, chặn hoàn tất lịch tương lai ở chế độ vận hành. Chốt ngoại lệ tiếp nhận sớm với cơ sở. Demo dùng lịch đúng ngày hoặc chế độ mô phỏng có nhãn. Bài kiểm thử phải xác nhận không tạo kết quả khi bị chặn. |
| P1 · Chọn bác sĩ | Đã thấy bộ lọc “Phí thấp” nhưng [thẻ kết quả](../mobile/src/ui.tsx#L646) thiếu giá và giờ cụ thể. Hai khoa có 0 bác sĩ trong lần thử. [Tìm kiếm](../mobile/src/home.tsx#L412) gắn cứng một bệnh viện dù [danh bạ](../mobile/src/care.tsx#L46) có ba nơi. | Hiện phí, cơ sở và giờ gần nhất trước khi mở chi tiết. Ưu tiên khoa nhận lịch. Khoa trống có đường xem khoa khác. Chỉ cho lọc cơ sở khi có liên kết thật giữa bác sĩ, cơ sở và ca. |
| P1 · Lịch và thanh toán | [Ô giờ bận](../mobile/src/visits.tsx#L309) thay số giờ bằng “Đã đặt”. [Quay lại khi thanh toán](../mobile/app/index.tsx#L173) trả chỗ và chuyển thẳng tới Lịch hẹn. | Giữ số giờ, gạch ngang và đọc “09:00, đã kín”. Hiện ba bước. Nút quay lại nói rõ hành động trả chỗ, cho quay về sửa. Khi hết 5 phút, đưa về giờ còn trống và giữ ghi chú. |
| P1 · Quản trị | [Ba lối tắt trùng tab](../mobile/src/home.tsx#L328). [Báo cáo](../mobile/src/office.tsx#L380) đổi số tổng theo 7/30/90 ngày nhưng [biểu đồ](../mobile/src/home.tsx#L362) vẫn hiển thị 7 ngày. | Đưa hàng chờ lên trước biểu đồ, chạm mở đúng bộ lọc và quyền. Bộ lọc chung cập nhật tên kỳ, trục, tổng và tệp xuất. Ghi rõ số lịch theo ngày khám và số tiền đã thu theo ngày khám. Không dùng số bác sĩ hiển thị thay cho số người trực. |
| P1 · Bản sắc và độ tin cậy | [Đăng nhập](../mobile/src/auth.tsx#L148) có ba nút demo lớn. [Trang chủ](../mobile/src/home.tsx#L107) ưu tiên cố định bác sĩ số 4 và dùng chung ảnh cho bệnh nhân. | Đưa tài khoản thử vào mục riêng có nhãn. Đặt ảnh thật do người dùng chọn hoặc chữ cái đầu. Xếp bác sĩ theo giờ trống, phí và bộ lọc đã chọn. |
| P2 · Hồ sơ và AI | [Người thân](../mobile/src/care.tsx#L367) lưu trong hồ sơ cá nhân nhưng [đặt lịch](../server/service.mjs#L293) của bệnh nhân luôn dùng tài khoản chính. [Trợ lý](../mobile/src/clinic.tsx#L349) chọn ca qua dải nhãn dài. | Tách chủ tài khoản và người được khám sau khi thiết kế quyền. Mở tóm tắt ngay trong hồ sơ đúng ca, ghi nguồn từng đoạn, cho sửa và duyệt. Giữ TextRank và quyền nhập tay. |

## 3. Hướng giao diện

Giữ 5 tab theo từng vai trò và các điểm đến trong bản đồ 96 lượt màn. Dùng cùng từ vựng, biểu tượng và màu trạng thái. Bố cục từng vai trò phục vụ một việc chính.

- **Bệnh nhân mới** thấy tìm kiếm, khoa, bác sĩ, phí và giờ trống. Chạm giờ có sẵn để chọn trước, vẫn có đường xem hồ sơ. Khi không còn giờ hôm nay, ghi ngày khả dụng tiếp theo.
- **Bệnh nhân đã đặt** thấy phiếu hẹn có giờ lớn, trạng thái bằng chữ, tên bác sĩ và cơ sở. Đường cắt nét đứt phân tách dữ liệu với thao tác. Khi chờ duyệt, ưu tiên xem yêu cầu. Sau khám, ưu tiên kết quả mới. Khôi phục chuyên khoa, bác sĩ, kiến thức và bệnh viện phía dưới hoặc trong tìm kiếm.
- **Bác sĩ** thấy tuần làm việc và danh sách theo giờ. Chỉ ca kế tiếp có nút mở hồ sơ nổi bật. Hàng đợi duyệt tách riêng. Giữ lối vào ca làm và AI qua lịch và hồ sơ.
- **Quản trị** thấy công việc chờ xử lý trước báo cáo. Bảng PostgreSQL vẫn nằm trong Cài đặt của quản trị có quyền, có nhãn công cụ thử nghiệm. Hàng ngày thêm ca qua lịch làm việc.
- **Đặt lịch** dùng ba bước chọn giờ → xem lại → thanh toán. Trang sau đó hiển thị kết quả gửi yêu cầu. Trạng thái thanh toán và trạng thái duyệt là hai dòng độc lập.

| Quy tắc | Đề xuất để triển khai |
|---|---|
| Màu | Chữ #102F3B, hành động #00766D, nền nhấn #E2F6F0, nền phụ #F4F8F8, chú thích #546C75, chờ xử lý #975008. Mỗi trạng thái có chữ hoặc biểu tượng. |
| Chữ | Giữ Be Vietnam Pro. Tiêu đề 26–28 đậm, nội dung 15–16, nhãn 13–14, giờ khám 36–42. Chỉ dữ liệu quan trọng dùng cỡ lớn. |
| Khoảng cách | Lề 20, giảm còn 16 trên màn nhỏ. Nhóm cách 24, hàng cách 12. Nút cao tối thiểu 48. Trên máy hẹp giảm số ngày nhìn thấy và cho cuộn để giữ vùng chạm. |
| Phản hồi | Giữ vị trí cuộn khi xem chi tiết rồi quay lại. Lỗi ở cạnh trường nhập. Đang gửi chỉ khóa thao tác liên quan. Hiển thị lần cập nhật cuối khi mất mạng. Tôn trọng giảm chuyển động. |

## 4. Kế hoạch theo đợt

**Ngày đầu · 8 giờ dự kiến cho một người phát triển.** Mục tiêu là một luồng có thể trưng bày và dùng thử trên Android. Lịch là ước lượng, cần điều chỉnh sau khi kiểm thử. Không tính các mốc sau vào cam kết trong ngày.

| Thời lượng | Công việc | Điều kiện kết thúc |
|---|---|---|
| 1 giờ | Chốt màu, cỡ chữ, khoảng cách, trạng thái nút, thẻ lịch và nhãn dùng chung trong ui.tsx. Chuẩn bị dữ liệu chưa có lịch, chờ duyệt, đã duyệt, hết chỗ. | Có thể chuyển các trạng thái bằng dữ liệu thử, không sửa tay nội dung giao diện. |
| 2 giờ | Thay phần đầu trang bệnh nhân, tách trạng thái có lịch và chưa có lịch. Sửa thẻ bác sĩ và tìm kiếm. | Thấy giờ, nơi khám và trạng thái khi mở app. Người mới thấy ngay giá và giờ còn trống. |
| 3 giờ | Cập nhật chọn giờ, xem lại, thanh toán và quay lại. Giữ bản nháp, xử lý giờ bị lấy, lưu ý trước khi trả chỗ. | Tái hiện ca 08:30 theo bảng trên và giữ được dữ liệu. Hai người tranh chỗ chỉ tạo một lịch hợp lệ. |
| 2 giờ | So ảnh 360/390/430, thử chữ 130%, bàn phím, mạng gián đoạn, chạy bộ test và đóng gói Android nếu đạt. | Không che nút chính, không tràn tên dài, thao tác quay lại đúng. Lưu ảnh và kết quả từng ca. Nếu có lỗi P0, dành thời gian sửa trước khi mở rộng. |

**Các đợt kế tiếp**. Ước tính riêng, thực hiện lần lượt khi phạm vi một ngày được mở rộng.

| Đợt | Phạm vi và phụ thuộc | Nghiệm thu |
|---|---|---|
| 2 · 1 ngày | Bác sĩ, quy tắc trạng thái và thời điểm hoàn tất. Chốt quy định tiếp nhận sớm, thêm kiểm thử server trước khi đổi màn. | Không lẫn ca chờ và đã xác nhận. Không hoàn tất sai ngày ngoài ngoại lệ. Vào ca kế tiếp trong một chạm. Ghi chú còn nguyên khi sửa đơn. |
| 3 · 1 ngày | Quản trị, phân quyền hàng chờ và báo cáo. Chốt định nghĩa trực, doanh thu và ngày tính. | Bấm số đếm mở đúng danh sách. Đối chiếu báo cáo với dữ liệu mẫu ở 7/30/90 ngày. Lễ tân không thấy doanh thu. |
| 4 · 1–2 ngày | Đăng nhập, hồ sơ, tin nhắn, AI theo ca và kiểm thử xuyên vai trò. Dùng chung các thành phần đã ổn định. | Thử lại cùng một mã lịch trên 3 phiên. Kiểm tra dữ liệu rỗng, lỗi tải và mất mạng. Ghi kết quả từng luồng, không suy từ số màn hình. |

**Điều kiện trước khi dùng với dữ liệu thật**. Tách môi trường trình diễn, bỏ tài khoản và OTP mẫu, triển khai xác thực và thanh toán qua nhà cung cấp, rà quyền truy cập và sao lưu, thử thiết bị thật, video và thông báo nền. Cần thiết kế riêng cho hồ sơ người thân và nhiều cơ sở. Chưa đưa các phần này vào ước lượng trên.

## 5. Cách biết bản mới đã tốt hơn

Đây là mục tiêu đề xuất, chưa phải số liệu đo được. Thử cùng dữ liệu ở hai bản, đổi thứ tự xem để hạn chế học thuộc thao tác.

1. Cho 5 người xem màn bệnh nhân trong 5 giây. Ít nhất 4 người nói đúng giờ, nơi và trạng thái mà không cần hướng dẫn.
2. Từ trang chủ chưa có lịch, chọn một giờ gợi ý và mở màn xem lại trong tối đa 3 lần chạm, không tính nhập liệu. So với đường đã thử ở bản cũ là 6 lần qua nút Đặt lịch ngay.
3. Cả 5 người sửa được lý do hoặc giờ mà không nhập lại phần còn hợp lệ. Không ai đọc “Đã gửi yêu cầu” thành “Đã xác nhận”.
4. Nhờ người thử theo vai bác sĩ mở đúng hồ sơ ca tiếp theo, quản trị mở hàng chờ. Mỗi tác vụ chỉ cần một lần chạm từ trang chủ tương ứng.
5. Ghi riêng đánh giá thẩm mỹ và mức dễ dùng. Hỏi “Bạn thấy điểm nào còn giống bản demo?” trước khi gợi ý câu trả lời. Nếu hai người cùng nêu một điểm, rà lại trước khi áp dụng rộng.
