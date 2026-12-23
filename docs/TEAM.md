# MediCare+ cho nhóm

Một dịch vụ Render phục vụ bản Expo web, API và WebSocket trên cùng tên miền. PostgreSQL của Supabase lưu dữ liệu chung trong schema `medicare`. Dùng dự án thử nghiệm riêng. Máy chủ không tải dữ liệu từ thư mục `server/data` lên Internet.

## Tạo bản thử

1. Tạo dự án trống tại [Supabase](https://supabase.com/dashboard). Ưu tiên Singapore để gần máy chủ ứng dụng. Lưu mật khẩu DB vào trình quản lý mật khẩu.
2. Trong **Connect**, chọn [Session pooler](https://supabase.com/docs/guides/database/connecting-to-postgres) cổng 5432. Dùng URI PostgreSQL, thay phần giữ chỗ bằng mật khẩu DB đã mã hóa URL nếu có ký tự đặc biệt. Bỏ tham số sau dấu hỏi. Máy chủ tự bật TLS và kiểm tra chứng chỉ.
3. Trong [Render Blueprints](https://dashboard.render.com/blueprints), chọn **New Blueprint**, repo `htt1325abc/Medicare-UXUI`, nhánh `main`, dùng [render.yaml](../render.yaml). Xem lại dịch vụ miễn phí tại Singapore trước khi triển khai.
4. Nhập hai [biến bí mật](https://render.com/docs/blueprint-spec#prompting-for-secret-values) trong Render. `DATABASE_URL` là URI ở bước 2. `TEAM_CODE` là mã riêng ngẫu nhiên 20–128 ký tự. Có thể tạo mã với `openssl rand -hex 24`. Không dùng mật khẩu DB làm mã mời. Không đưa hai giá trị vào Git, EXPO_PUBLIC hoặc ảnh chụp màn hình.
5. Khi dịch vụ báo Live, mở đường dẫn `/healthz` trên tên miền của dịch vụ. Kiểm tra phản hồi `{"status":"ok"}`. Mở **Supabase → Table Editor**, chọn schema `medicare`. Các bảng được tạo trong lần khởi động đầu tiên. Không cần mở schema qua Data API.

## Mời thành viên

Gửi riêng URL web và mã mời. Có thể dùng một đường dẫn dạng `https://TEN-DICH-VU.onrender.com/#invite=MA_MOI` nếu mã chỉ gồm chữ và số. Ứng dụng gỡ phần mã mời khỏi thanh địa chỉ khi đọc xong. Không đăng đường dẫn mời lên GitHub. Mã mời chỉ mở trực tiếp tài khoản bệnh nhân mẫu. Bác sĩ và quản trị cần thêm email và mật khẩu riêng. Trên database mới, tài khoản nhân viên mẫu có mật khẩu ngẫu nhiên, cần được quản trị hệ thống cấp lại trước khi dùng. Chỉ dùng với nhóm tin cậy. Đổi TEAM_CODE trên Render và khởi động lại để vô hiệu hóa phiên cũ.

Mở ba tab mới từ đường dẫn rồi chọn **Đăng nhập** rồi chọn **Bệnh nhân mẫu** hoặc **Tài khoản riêng**. Trên màn hình này, khi có mã mời, nút **Sao chép link mời nhóm** giúp bạn gửi lại đúng đường dẫn. Bệnh nhân đặt lịch, bác sĩ duyệt, quản trị đối chiếu mã MC trong **Cài đặt → Cơ sở dữ liệu → appointments**. Nút **Tạo hoặc mở lịch mẫu giờ này** có trong quầy tiếp nhận của Super admin bản thử. Khi dùng hết lịch mẫu, bác sĩ có thể thêm ca từ **Mẫu tuần**.

Bản nhóm yêu cầu mã mời để đăng nhập hoặc tạo tài khoản bệnh nhân. Mật khẩu thử trong README chỉ dành cho bản chạy riêng trên máy. Khôi phục bằng OTP giả đã tắt trên bản nhóm. Bản APK cũ vẫn dùng máy chủ cục bộ. Các thành viên dùng liên kết web trên điện thoại hoặc máy tính.

## Kiểm tra sau triển khai

Máy chủ xác minh tên miền và chứng chỉ của Session pooler bằng [Supabase Root 2021 CA](https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt). Chứng chỉ gốc công khai trong `server/supabase-ca.crt` hết hạn ngày 26/04/2031. Khi Supabase thay CA, tải bản mới từ **Database → Settings → SSL configuration → Download certificate** và cập nhật file này trước khi triển khai lại.

Từ thư mục gốc với Node 24 và các gói server đã cài, đặt TEAM_URL thành URL HTTPS và nhập mã qua lời nhắc ẩn trong Bash.

```bash
export TEAM_URL=https://TEN-DICH-VU.onrender.com
read -r -s -p 'Mã mời nhóm ' TEAM_CODE
echo
read -r -s -p 'Mật khẩu doctor@medicare.test ' DOCTOR_PASSWORD
echo
read -r -s -p 'Mật khẩu admin@medicare.test ' ADMIN_PASSWORD
echo
TEAM_CODE="$TEAM_CODE" ADMIN_PASSWORD="$ADMIN_PASSWORD" DOCTOR_PASSWORD="$DOCTOR_PASSWORD" npm run test:team --prefix server
unset TEAM_CODE ADMIN_PASSWORD DOCTOR_PASSWORD
```

Bài thử kiểm tra trang web, kết nối DB, từ chối người thiếu mã, quyền đọc bảng, các phiên có lịch chung và WebSocket bảo mật. Bài thử đóng các phiên vừa tạo. [Gói miễn phí Render](https://render.com/docs/free) có thể mất thời gian khởi động lại sau khi không hoạt động. Đợi trang tải xong trước khi vào nhóm.

Phạm vi là minh họa trên dữ liệu giả, một tiến trình Node và một kết nối PostgreSQL hoạt động mỗi lần. Không sử dụng hồ sơ bệnh nhân thật hoặc thông tin thanh toán thật.
