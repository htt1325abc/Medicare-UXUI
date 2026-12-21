# Medicare-UXUI

MediCare+ là ứng dụng React Native cho bệnh nhân, bác sĩ và quản trị viên. Ba vai trò cùng dùng lịch khám trong PostgreSQL. Xem [kế hoạch một ngày](PLAN.md).

## Chạy thử

Dùng Node.js 24. Máy chủ mặc định chạy tại 127.0.0.1, cổng 4310. Dữ liệu thử được tạo tự động trong server/data với PGlite.

```sh
cd server
npm ci
npm start
```

Mở terminal thứ hai tại thư mục gốc và chạy

```sh
cd mobile
npm ci
npm run export
```

Xem [ứng dụng trên web](http://127.0.0.1:4310) hoặc chạy `npm run android` trong mobile khi có Android SDK, JDK 17 và máy ảo. Trên Android Emulator, app gọi máy chủ qua 10.0.2.2.

Chọn Đăng nhập và một trong ba tài khoản trải nghiệm. Chỉ sử dụng dữ liệu giả lập. Không đưa môi trường demo lên Internet và không dùng thông tin bệnh nhân thật.
