# MediCare+ cho nhóm

Một dịch vụ Render phục vụ bản Expo web, API và WebSocket trên cùng tên miền. PostgreSQL của Supabase lưu dữ liệu chung tại cơ sở chính trong schema `medicare`. Dùng dự án thử nghiệm riêng. Máy chủ không tải dữ liệu từ thư mục `server/data` lên Internet.

## Vận hành V4.5

- Giữ mã **DN** cho cơ sở gốc. Khi nâng cấp từ V4.4, mọi phiên online cần đăng nhập lại. Tải lại trang web hoặc cài APK V4.5. Tài khoản mẫu thuộc DN. Mỗi địa điểm có tài khoản, hồ sơ, lịch hẹn, đánh giá và sổ thu hoàn riêng. Cùng email tại hai nơi có thể mang hai mật khẩu khác nhau.
- Trong **Cài đặt → Quản lý cơ sở**, Super admin DN tạo cơ sở và cấp quản trị đầu tiên. Gửi thông tin đăng nhập riêng cho người phụ trách. Chỉ danh mục chuyên khoa đang hoạt động được sao chép. Quản trị mới cần thêm bác sĩ, mở giờ và mời người dùng đăng ký tại cơ sở ấy. Đăng xuất để đổi cơ sở.
- Tạm ngừng loại cơ sở khỏi danh sách đăng nhập và thu hồi phiên, vẫn giữ dữ liệu. Bật lại yêu cầu đăng nhập mới. DN không thể bị tắt. Sửa tên và địa chỉ không đổi mã.
- Trong Supabase Table Editor, xem `medicare.clinic_sites` để đối chiếu ID. ID 1 dùng schema `medicare`, các ID khác dùng `medicare_branch_<id>`. Máy chủ cần quyền tạo schema. Các truy vấn trong phiên dùng schema đã chọn trong giao dịch. Không mở schema ra Data API. Khi sao lưu, bao gồm cả danh mục, tất cả schema và sequence.
- Mở `cash_shifts`, `ledger`, `reviews` và `visit_queue` tại đúng cơ sở để đối chiếu. Đánh giá có `appointment` rỗng là góp ý ứng dụng. Mã QR chỉ lưu dưới dạng băm trong `arrival_passes`. Để thử nghiệm, ưu tiên ghi qua ứng dụng để các quy tắc và đồng bộ trực tiếp được áp dụng.
- Trước khi nâng cấp database dùng lâu dài, sao lưu và thử khôi phục trên bản riêng. Khi gặp sự cố, dừng thao tác ghi và đối chiếu sổ. Tránh quay lại API cũ sau khi đã ghi sổ vì API cũ không hạch toán các giao dịch mới. Sửa tiến trên bản sao, chạy lại kiểm thử và triển khai đồng bộ web, API, APK.

## Tạo bản thử

1. Tạo dự án trống tại [Supabase](https://supabase.com/dashboard). Ưu tiên Singapore để gần máy chủ ứng dụng. Lưu mật khẩu DB vào trình quản lý mật khẩu.
2. Trong **Connect**, chọn [Session pooler](https://supabase.com/docs/guides/database/connecting-to-postgres) cổng 5432. Dùng URI PostgreSQL, thay phần giữ chỗ bằng mật khẩu DB đã mã hóa URL nếu có ký tự đặc biệt. Bỏ tham số sau dấu hỏi. Máy chủ tự bật TLS và kiểm tra chứng chỉ.
3. Trong [Render Blueprints](https://dashboard.render.com/blueprints), chọn **New Blueprint**, repo `htt1325abc/Medicare-UXUI`, nhánh `main`, dùng [render.yaml](../render.yaml). Xem lại dịch vụ miễn phí tại Singapore trước khi triển khai.
4. Nhập `DATABASE_URL` trong Render bằng URI ở bước 2. Chỉ lưu ở phía máy chủ. Không đưa giá trị vào Git, EXPO_PUBLIC hoặc ảnh chụp màn hình.
5. Khi dịch vụ báo Live, mở đường dẫn `/healthz` trên tên miền của dịch vụ. Kiểm tra phản hồi `{"status":"ok"}`. Mở **Supabase → Table Editor**, chọn schema `medicare`. Các bảng được tạo trong lần khởi động đầu tiên. Không cần mở schema qua Data API.

## Chia sẻ bản online

Chỉ gửi URL gốc HTTPS. Người mới chọn **Đăng ký** rồi nhập họ tên, email và mật khẩu. Nhân viên đăng nhập bằng tài khoản riêng do quản trị cấp. Web và APK V4.5 dùng cùng API. Mở ba phiên riêng, đăng nhập đúng cơ sở, đối chiếu lịch qua **Cài đặt → Cơ sở dữ liệu → appointments**. Nếu trình diễn nút **Tạo hoặc mở lịch mẫu giờ này**, dùng tài khoản patient@medicare.test tại DN với mật khẩu riêng. Lịch mẫu không chuyển sang bệnh nhân khác vừa đăng ký.

- Tài khoản nhân viên cũ giữ mật khẩu. Trên database hoàn toàn mới, các tài khoản mẫu online được tạo với mật khẩu ngẫu nhiên. Quản trị hệ thống phải cấp thông tin đăng nhập riêng trước khi sử dụng. Chỉ Super admin DN sau khi xác nhận lại mật khẩu mới có thể cấp mật khẩu đầu tiên cho bệnh nhân mẫu còn dùng giá trị khởi tạo chung.
- Biến TEAM_CODE cũ không còn được đọc. Có thể gỡ trong Render. Địa chỉ email và số điện thoại được dùng làm tên đăng nhập. Việc tự đăng ký không xác minh quyền sở hữu các địa chỉ này. Hướng dẫn người dùng tạo mã dự phòng từ mục **Mã khôi phục** khi còn đăng nhập. Chỉ bản băm của mã được lưu trong bảng accounts.
- Mỗi địa chỉ IP được phép tối đa 10 yêu cầu đăng ký trong 10 phút và 40 yêu cầu xác thực mỗi phút. Sau 6 lần thất bại với cùng định danh, cơ sở và IP trong 10 phút, các lần tiếp theo bị giới hạn cho đến khi hết cửa sổ. Thành công sẽ xóa bộ đếm lỗi tương ứng. Bộ đếm nằm trong bộ nhớ của một tiến trình và được làm mới khi khởi động lại. Nếu nhân rộng nhiều máy chủ, cần kho giới hạn dùng chung.
- Giữ khóa API và mật khẩu ngoài Git. Không mở quyền truy vấn trực tiếp database cho người đăng ký.

## Kiểm tra sau triển khai

Máy chủ xác minh tên miền và chứng chỉ của Session pooler bằng [Supabase Root 2021 CA](https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt). Chứng chỉ gốc công khai trong `server/supabase-ca.crt` hết hạn ngày 26/04/2031. Khi Supabase thay CA, tải bản mới từ **Database → Settings → SSL configuration → Download certificate** và cập nhật file này trước khi triển khai lại.

Từ thư mục gốc với Node 24 và các gói server đã cài, đặt TEAM_URL thành URL HTTPS và nhập mật khẩu qua lời nhắc ẩn trong Bash.

```bash
export TEAM_URL=https://TEN-DICH-VU.onrender.com
read -r -s -p 'Mật khẩu patient@medicare.test ' PATIENT_PASSWORD
echo
read -r -s -p 'Mật khẩu doctor@medicare.test ' DOCTOR_PASSWORD
echo
read -r -s -p 'Mật khẩu admin@medicare.test ' ADMIN_PASSWORD
echo
PATIENT_PASSWORD="$PATIENT_PASSWORD" ADMIN_PASSWORD="$ADMIN_PASSWORD" DOCTOR_PASSWORD="$DOCTOR_PASSWORD" npm run test:team --prefix server
unset PATIENT_PASSWORD ADMIN_PASSWORD DOCTOR_PASSWORD
```

Bài thử kiểm tra trang web, kết nối DB, đăng nhập trực tiếp cả ba vai trò, loại bỏ đường vào cũ, quyền đọc bảng, các phiên có lịch chung và WebSocket bảo mật. Bài thử đóng các phiên vừa tạo. [Gói miễn phí Render](https://render.com/docs/free) có thể mất thời gian khởi động lại sau khi không hoạt động. Đợi trang tải xong trước khi vào nhóm.

Phạm vi là minh họa trên dữ liệu giả, một tiến trình Node và một kết nối PostgreSQL hoạt động mỗi lần. Không sử dụng hồ sơ bệnh nhân thật hoặc thông tin thanh toán thật.
