# DevNest

Nền tảng cộng đồng chia sẻ kiến thức lập trình, dự án cá nhân, hỏi đáp (Q&A) và kho lưu trữ GitHub dành cho lập trình viên.

## Kiến trúc & Công nghệ

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, `react-markdown` + `rehype-highlight`
- **Backend:** Node.js, Express, TypeScript
- **Database & Auth:** Supabase (PostgreSQL, Row Level Security, Auth Email/Password + GitHub OAuth, Storage)
- **AI Integration (Phase 3):** Gemini API (kèm extractive/keyword fallback khi chạy local)

## Tính năng đã hoàn thành

### Phase 1 — MVP
- **Auth & Profile:** Đăng ký/đăng nhập Email & GitHub OAuth, Onboarding chọn 3–5 tag quan tâm, trang Profile công khai & chỉnh sửa thông tin.
- **Nội dung đa dạng:** Blog Markdown (xem trước song song, upload ảnh Supabase Storage, syntax highlighting, copy code, thanh tiến trình đọc), Project Showcase, Q&A (đánh dấu Best Answer), Chia sẻ GitHub Repo.
- **Khám phá & Tương tác:** Feed phân trang, lọc theo tag, tìm kiếm theo loại nội dung, Like, Bookmark, Follow user/tag, Dark Mode.
- **Quản trị:** Báo cáo nội dung, trang `/admin`, khóa tài khoản vi phạm bằng RLS.

### Phase 2 — GitHub Integration
- Đồng bộ thông tin GitHub Profile, Pinned Repos & Activity timeline.
- Xem README trực tiếp trong app với syntax highlighting.
- Hàng đợi xử lý Rate-limit (`rateLimitQueue.ts`) với exponential backoff & TTL cache.
- GitHub Webhook (`/api/github/webhook`) xác thực HMAC-SHA256 và `sitemap.xml` động.

### Phase 3 — AI & Developer Intelligence
- **AI tóm tắt README:** `POST /api/ai/summarize` + nút **Tóm tắt bằng AI** trên trang chi tiết Repo.
- **AI gợi ý Tag tự động:** `POST /api/ai/suggest-tags` + nút **AI gợi ý tag** khi soạn bài.
- **AI hỗ trợ viết Documentation:** `POST /api/ai/assist-doc` + nút **AI tạo dàn ý** trong Markdown Editor.

> Chi tiết bằng chứng áp dụng AI xem tại [docs/AI_USAGE.md](./docs/AI_USAGE.md).

## Hướng dẫn chạy Local

### 1. Cài đặt dependencies

Dùng Node.js 24 hoặc Node.js 22.12 trở lên trong dòng 22. Chạy các lệnh từ thư mục gốc.

```sh
npm ci
```

### 2. Khởi tạo Supabase

1. Tạo dự án Supabase và chạy [schema đầy đủ](./supabase/schema.sql) trong SQL Editor. Với database DevNest cũ chưa có bản cập nhật ngày 15/11, dùng [migration cập nhật](./supabase/migrations/2026_11_15_security_fixes.sql).
2. Bật đăng nhập bằng email và đặt Site URL của Supabase Auth thành `http://localhost:5173`. Để thử GitHub OAuth, bật provider GitHub và điền thông tin OAuth app như Supabase hướng dẫn.
3. Để thử tải ảnh, tạo Storage bucket công khai tên `post-images`. Cấp quyền `INSERT`, `SELECT` và `UPDATE` trong bucket cho người dùng đã đăng nhập, giới hạn theo thư mục `<user-id>/` của họ.

### 3. Điền biến môi trường

Sao chép [client/.env.example](./client/.env.example) sang `client/.env.local` và [server/.env.example](./server/.env.example) sang `server/.env`.

| Tệp | Biến | Giá trị |
| --- | --- | --- |
| `client/.env.local` | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | URL và anon key của dự án Supabase |
| `client/.env.local` | `VITE_API_BASE_URL` | Địa chỉ Express, mặc định `http://localhost:4000` |
| `server/.env` | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Cùng dự án Supabase với client. Service role key dùng cho các tác vụ ghi của API. |
| `server/.env` | `GEMINI_API_KEY`, `GEMINI_MODEL` | Tùy chọn. Dùng khóa Gemini để tạo đầu ra thật, model mặc định là `gemini-3.6-flash`. |

Giữ service role key, Gemini key và tùy chọn `GITHUB_TOKEN` hoặc `GITHUB_WEBHOOK_SECRET` trong `server/.env`.

### 4. Chạy và kiểm thử

```sh
npm run dev
```

Mở [DevNest](http://localhost:5173/) và kiểm tra [API health](http://localhost:4000/api/health) trả về `{"status":"ok"}`. Nếu Node trên Windows báo lỗi chuỗi chứng chỉ khi gọi GitHub hoặc Supabase, bật kho chứng chỉ của Windows cho phiên PowerShell hiện tại bằng `$env:NODE_USE_SYSTEM_CA = '1'` rồi chạy lại lệnh.

| Lệnh | Nội dung kiểm tra |
| --- | --- |
| `npm run lint` | Kiểm tra mã frontend bằng Oxlint |
| `npm test` | Kiểm tra API Express trên cổng tạm, gồm xác thực, GitHub webhook và nhánh Gemini hoặc dự phòng |
| `npm run build` | Kiểm tra kiểu và tạo bản build của client và server |

[GitHub Actions](./.github/workflows/ci.yml) chạy các bước này trên Node.js 22 và 24 khi mở hoặc cập nhật PR hay push lên `main`. Bộ test tự động dùng dữ liệu mô phỏng cho Gemini và chạy được khi thiếu khóa Supabase, GitHub và Gemini.

### Kịch bản demo local

1. Đăng nhập bằng tài khoản thử nghiệm, viết một bài Markdown và lưu nháp. Mở cửa sổ ẩn danh để kiểm tra bài nháp vắng khỏi feed. Xuất bản bài bằng tài khoản tác giả và tìm lại bằng tag.
2. Chia sẻ một repo GitHub công khai, mở trang chi tiết, tải README và chọn **Tóm tắt bằng AI**. Kiểm tra nhãn **Tóm tắt bởi Gemini** và đối chiếu nội dung với README gốc.
3. Khởi động lại dev server khi bỏ `GEMINI_API_KEY` khỏi môi trường thử nghiệm. Lặp lại bước 2 để kiểm tra nhãn **Tóm tắt bằng trích đoạn README**. Trong trình soạn bài, thử **AI gợi ý tag** và **AI tạo dàn ý** để kiểm tra thông báo cho nguồn dự phòng.
