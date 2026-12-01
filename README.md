# Mèo Nổ Trực Tuyến

Tựa game bài Mèo Nổ (Exploding Kittens) chơi trực tuyến nhiều người cùng lúc theo thời gian thực qua WebSocket.

## Yêu cầu môi trường

- **Node.js 22.0.0 trở lên**

## Chạy thử trên máy cá nhân

```bash
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:3000`.

## Đưa mã nguồn lên GitHub

1. Tải toàn bộ mã nguồn dự án về máy (hoặc mở thư mục dự án trong terminal).
2. Khởi tạo Git và đẩy lên repository GitHub mới của bạn:

```bash
git init
git add .
git commit -m "Initial commit: Meo No Truc Tuyen"
git branch -M main
git remote add origin https://github.com/<ten-tai-khoan>/<ten-repo>.git
git push -u origin main
```

## Triển khai online từ GitHub

> **Lưu ý:** GitHub Pages chỉ chạy được web tĩnh (HTML/CSS/JS), không chạy được máy chủ Node.js và WebSocket phòng chơi. Để bạn bè vào chơi chung qua mạng, hãy kết nối repository GitHub của bạn với một nền tảng hỗ trợ Node.js như **Render**, **Railway**, hoặc **Fly.io**:

- **Build Command:** `npm install && npm run build`
- **Start Command:** `npm start`
- **Environment Variables:** `NODE_ENV=production`

Sau khi triển khai xong, bạn chỉ cần mở đường dẫn web được cấp, tạo phòng mới và gửi mã phòng hoặc link mời (`/?room=MÃ_PHÒNG`) cho bạn bè.
