# VPN Auto / Local SMS Dashboard

Dashboard Next.js chay local de thao tac HeroSMS va theo doi trang thai VPN da
cau hinh. Ung dung mac dinh chi bind vao `127.0.0.1` va khong commit secret.

## Chay Dashboard

Yeu cau: Node.js 24.x.

```powershell
cd frontend
Copy-Item .env.example .env.local
```

Dien `APP_LOCAL_PASSWORD`, `APP_SESSION_SECRET` va `HEROSMS_API_KEY` trong
`frontend/.env.local`, sau do:

```powershell
npm.cmd install
npm.cmd run dev
```

Mo `http://127.0.0.1:3000`.

## Surfshark OpenVPN

Repo kem hai config OpenVPN TCP tai root:

```text
sg-sng.prod.surfshark.comsurfshark_openvpn_tcp.ovpn
hk-hkg.prod.surfshark.comsurfshark_openvpn_tcp.ovpn
```

Lay username/password rieng tai Surfshark `VPN -> Manual Setup -> OpenVPN`.
Tao file credential ben ngoai repo, gom dung hai dong:

```powershell
notepad "$env:USERPROFILE\surfshark-auth.txt"
```

Mo PowerShell bang **Run as administrator**, roi chay Singapore:

```powershell
& "C:\Program Files\Surfshark\Resources\x64\openvpn.exe" `
  --config "$PWD\sg-sng.prod.surfshark.comsurfshark_openvpn_tcp.ovpn" `
  --auth-user-pass "$env:USERPROFILE\surfshark-auth.txt"
```

Doi sang file `hk-hkg.prod.surfshark.comsurfshark_openvpn_tcp.ovpn` de dung
Hong Kong. Ket noi thanh cong khi log hien:

```text
Initialization Sequence Completed
```

`manualsetup.txt`, file auth, `.env.local`, database va output build deu la du
lieu local, khong duoc dua len Git.
