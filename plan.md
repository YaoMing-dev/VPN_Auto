# Ke hoach: Local SMS Dashboard

## Muc tieu

Xay dung dashboard chay tai `http://127.0.0.1:3000` de nguoi dung quan ly tai
khoan HeroSMS cua minh, xem SMS/OTP cua activation da mua va xem trang thai VPN
local. Trinh duyet va cac website ben thu ba van duoc thao tac thu cong.

## Gioi han an toan

- Ung dung chi bind vao `127.0.0.1`, khong deploy public.
- API key va mat khau local chi nam trong `.env.local`, khong dua ra frontend/log.
- Khong tu dong tao tai khoan, nhap OTP, dieu khien website ben thu ba, hoac
  xoay VPN de tranh gioi han/chong chan.
- VPN mac dinh o che do `manual`. Che do `command` chi chay lenh da cau hinh
  san trong bien moi truong.

## Kien truc da chon

`frontend/` chua mot ung dung Next.js full-stack:

- React/Tailwind dashboard va login page.
- Next.js Route Handlers lam backend noi bo.
- SQLite local luu `activations` va `logs`.
- Server-only adapters cho HeroSMS va VPN.

Plan ban dau dung Next.js API Routes, vi vay khong can mot server rieng trong
`backend/` o phien ban nay. Folder `backend/` duoc giu lai nhung khong dat
secret tai do; cau hinh runtime nam tai `frontend/.env.local`.

## Chuc nang MVP

- Login local bang `APP_LOCAL_PASSWORD` va cookie session HTTP-only.
- Hien thi ghi chu Chrome profile can dung thu cong.
- Xem so du HeroSMS.
- Nhap country/service/operator, tim cac option con so va sap xep gia tang dan.
- Mua so sau khi nguoi dung xac nhan.
- Poll SMS co gioi han tan suat, hien thi va copy phone/OTP.
- Huy activation neu API ho tro.
- Luu activation history va log vao SQLite.
- VPN panel: manual mode hoac command mode da cau hinh truoc.

## Bien moi truong

Tao `frontend/.env.local` tu `frontend/.env.example`:

```env
APP_LOCAL_PASSWORD=
APP_BIND_HOST=127.0.0.1
APP_PORT=3000
APP_SESSION_SECRET=

CHROME_PROFILE_NAME=minhly

HEROSMS_API_KEY=
HEROSMS_BASE_URL=https://hero-sms.com/stubs/handler_api.php

DEFAULT_COUNTRY=
DEFAULT_SERVICE=
DEFAULT_OPERATOR=
POLL_INTERVAL_MS=5000
MAX_POLL_MINUTES=20

VPN_MODE=manual
VPN_DEFAULT_LOCATION=
VPN_STATUS_COMMAND=
VPN_CONNECT_COMMAND=
VPN_DISCONNECT_COMMAND=
```

## HeroSMS adapter

Adapter duoc xay dung theo tai lieu API chinh thuc HeroSMS tai
`https://hero-sms.com/api`:

- `getBalance`
- `getPrices` de tim availability/gia theo country va service.
- `getNumberV2` de mua activation va nhan chi phi tu response co cau truc.
- `getStatus` de kiem tra co ma, sau do `getAllSms` de lay noi dung SMS.
- `cancelActivation` de huy activation.

Neu HeroSMS su dung API/response khac, chi can cap nhat adapter
`src/lib/hero-sms.ts`, UI va database khong bi anh huong.

## Trinh tu trien khai

- [x] Chuan hoa ke hoach va chon kien truc.
- [x] Scaffold Next.js/Tailwind tai `frontend/`.
- [x] Them SQLite, auth, logging va validation.
- [x] Them HeroSMS/VPN adapters va API routes.
- [x] Tao dashboard UI va polling OTP.
- [x] Kiem tra lint/build, viet huong dan chay.

## Dieu kien hoan thanh

- App build va chay local tai `127.0.0.1:3000`.
- Dashboard bat buoc login, secret khong lo ra client/log.
- HeroSMS actions, OTP polling, cancel, logs va lich su activation hoat dong khi
  duoc cap API key hop le.
- VPN khong tu dong xoay location; command mode chi dung cau hinh local co san.

## Trang thai xac minh

Da qua `npm.cmd run lint`, `npm.cmd run build` va `npm.cmd audit` ngay
2026-05-24. Chua test ket noi HeroSMS that vi workspace chua co API key; can
xac nhan response thuc te cua nha cung cap khi cau hinh tai khoan.
