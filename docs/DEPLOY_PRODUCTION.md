# Hướng dẫn Deploy Production (Cloudflare Pages + D1 + SePay)

## 1. Tạo Cloudflare D1 & Apply Migrations Remote
```bash
# Tạo database (nếu chưa có) và cập nhật database_id trong wrangler.jsonc
npx wrangler d1 create galaxy-cinema-db

# Apply toàn bộ 4 file migration (0001..0004) lên remote D1
npx wrangler d1 migrations apply galaxy-cinema-db --remote
```

## 2. Kết nối GitHub -> Cloudflare Pages
Trong Cloudflare Dashboard -> **Workers & Pages -> Create -> Pages -> Connect to Git**:
- **Production branch**: `main`
- **Build command**: `npm run build`
- **Build output directory**: `dist`
- **Environment Variable**: `NODE_VERSION = 22` (hoặc `20`)

## 3. Gắn Binding D1 & Secrets trên Cloudflare Pages
Vào **Settings -> Functions / Environment variables** (cả Production & Preview):
1. **D1 database binding**: Variable name `DB` -> chọn `galaxy-cinema-db`.
2. **Encrypted Secrets**:
   - `JWT_SECRET`: chuỗi ngẫu nhiên >= 32 ký tự (dùng ký HMAC-SHA256 cho QR vé).
   - `SEPAY_WEBHOOK_SECRET`: API Key cấu hình trùng với SePay Dashboard.
3. **Plaintext Variables**:
   - `SEPAY_BANK_CODE`: mã ngân hàng (VD: `VCB`, `MB`, `ACB`).
   - `SEPAY_ACCOUNT_NO`: số tài khoản nhận tiền.
   - `SEPAY_ACCOUNT_NAME`: tên chủ tài khoản không dấu (VD: `GALAXY CINEMA`).

## 4. Cấu hình SePay Webhook
Trong SePay Dashboard -> **Webhooks -> Thêm Webhook**:
- **Webhook URL**: `https://<your-domain>/api/webhooks/sepay`
- **Authentication**: API Key (`Authorization: Apikey <SEPAY_WEBHOOK_SECRET>`)
- **Sự kiện**: Giao dịch tiền vào (`transferType = "in"`).

## 5. Nâng quyền Tài khoản Admin đầu tiên
Sau khi đăng ký tài khoản bình thường trên web production, chạy lệnh sau để nâng quyền `ADMIN`:
```bash
node scripts/promote-admin.mjs admin@yourdomain.com --remote
```
(Hoặc `--role=STAFF` cho nhân viên chỉ cần quyền soát vé QR.)
