# Local SMS Dashboard

Ứng dụng Next.js chạy local để thao tác với tài khoản HeroSMS của người dùng,
nhận SMS/OTP và kiểm tra VPN đã cấu hình sẵn. Dashboard không tự động thao tác
website bên thứ ba và không xoay VPN để vượt giới hạn dịch vụ.

## Yêu cầu

- Node.js 24.x (dự án dùng module `node:sqlite` tích hợp trong Node).
- API key HeroSMS hợp lệ.

## Cấu hình

```powershell
Copy-Item .env.example .env.local
```

Điền tối thiểu:

```env
APP_LOCAL_PASSWORD=your-password
APP_SESSION_SECRET=a-long-random-secret
HEROSMS_API_KEY=your-api-key
```

`HEROSMS_BASE_URL` mặc định trỏ tới endpoint ghi trong kế hoạch. Adapter hiện
theo tài liệu HeroSMS: `getBalance`, `getPrices`, `getNumberV2`, `getStatus`,
`getAllSms` và `cancelActivation`. Nếu provider thay đổi response, chỉnh riêng
`src/lib/hero-sms.ts`.

## Chạy local

```powershell
npm.cmd run dev
```

Mở `http://127.0.0.1:3000`. Script `dev` và `start` luôn bind vào
`127.0.0.1`, không expose dashboard ra mạng.

SQLite được tạo tự động tại `data/dashboard.sqlite`; thư mục này và các file
`.env*` đều bị bỏ qua bởi Git.

## VPN

Mặc định:

```env
VPN_MODE=manual
```

Khi đó dashboard chỉ nhắc dùng ứng dụng VPN đã cài. Để gọi lệnh local đã kiểm
tra trước, cấu hình `VPN_MODE=command` cùng các biến `VPN_STATUS_COMMAND`,
`VPN_CONNECT_COMMAND`, `VPN_DISCONNECT_COMMAND`. Lệnh connect có thể chứa
placeholder `{location}`; giá trị nhập từ UI chỉ chấp nhận chữ, số, dấu cách,
`_` và `-`.
