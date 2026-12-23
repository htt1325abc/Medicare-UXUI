# MediCare+ · Kế hoạch và tiêu chí nghiệm thu V4.1–V4.4

Bản nền là V4.0, commit fbbc4dd. Bốn đợt cùng dùng giao diện React Native và API Express hiện có. Bản nhóm dùng dữ liệu giả, các khoản tiền chỉ mô phỏng. Mỗi đợt có kiểm thử riêng trước khi ghép và phát hành.

| Đợt | Công việc và quyền | Tình huống buộc phải kiểm tra |
|---|---|---|
| V4.1 · Tiếp nhận | Bệnh nhân lấy mã trong 30 phút trước giờ hẹn đến cuối ngày. Quầy quét QR hoặc nhập dãy số, đối chiếu người và giờ rồi xác nhận. Giữ lối tra cứu MC thủ công. | Mã ngẫu nhiên không chứa hồ sơ, hết hạn sau 5 phút, mã mới thay mã cũ. Chặn sai chủ, lịch đổi, ca đóng, trễ ngày, quét lại và hai quầy tranh cùng mã. Chỉ một phiếu được cấp. |
| V4.2 · Sổ thu hoàn | Quản lý mở ca, thu và hoàn, kiểm đếm tiền mặt, ghi lý do chênh lệch rồi chốt. Tách tiền tại quầy và thanh toán trực tuyến mô phỏng. | Mỗi khoản chỉ ghi một lần trong giao dịch đổi trạng thái. Sổ theo thời điểm thu hoàn giờ Việt Nam, không đổi khi dời lịch. Chốt lại hoặc chốt số cũ phải bị từ chối. Lễ tân không thấy doanh thu. |
| V4.3 · Đánh giá | Người đặt cho bản thân hoặc người thân đánh giá lần khám đã hoàn thành. Trang bác sĩ chỉ hiển thị điểm và số lượt theo từng nhãn có sẵn. Quản lý trả lời, người gửi xem phản hồi. | Không nhận sai người, sai trạng thái, điểm ngoài 1–5 hay đánh giá trùng. Không tự gán đánh giá cũ cho bác sĩ. Tách góp ý ứng dụng khỏi điểm bác sĩ. |
| V4.4 · Cơ sở | Super admin trung tâm mở cơ sở, cấp tài khoản quản trị riêng, cập nhật thông tin và quản lý trạng thái. Người dùng chọn cơ sở khi đăng nhập hoặc đăng ký. | Tách dữ liệu, quyền, lịch và mã tiếp nhận giữa các cơ sở kể cả khi trùng ID. Kiểm tra đăng nhập, phiên bị thu hồi, WebSocket, hồ sơ, đặt lịch cùng giờ, báo cáo và nâng cấp DB cũ. |

[Cách thử từng chức năng](../README.md#dùng-thử-v41v44) · [Bằng chứng kiểm thử](../TESTING.md) · [Hướng dẫn vận hành](TEAM.md)

## Thứ tự và điểm kiểm soát

1. Ghi quy tắc ở API trước khi nối giao diện. Dùng giao dịch và ràng buộc PostgreSQL cho những thao tác có thể bị gửi đồng thời. Không ghi lại bí mật vào log hay bảng tra cứu.
2. Dùng dữ liệu tạm qua API và Chrome, cố định đồng hồ cho các mốc thời gian. Kiểm tra cả thao tác thành công, dữ liệu trống, thiếu quyền, tải lại, nhập sai và xử lý lặp. Đọc lại bảng sau khi ghi.
3. Chạy kiểm thử cũ, TypeScript, xuất Expo, thử ba chiều rộng và chữ lớn. Đánh giá ảnh chụp và sửa lỗi trước khi đưa lên main. Không dùng dữ liệu bệnh nhân thật hoặc giao dịch thật.
4. Kiểm tra nâng cấp từ V4.0, khởi động lại, sau đó phát hành. Đối chiếu dữ liệu bản nhóm bằng các thao tác chỉ đọc, đăng nhập và đăng xuất. Nếu có lỗi nghiêm trọng thì ngừng phát hành, giữ nguyên dữ liệu, sửa theo hướng tương thích rồi chạy lại.
5. Lưu lệnh và kết quả trong TESTING.md. Phân biệt kiểm thử tự động, camera mô phỏng, thiết bị thật và phản hồi người dùng.
