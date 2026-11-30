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

```bash
# 1. Cài đặt dependencies
npm install

# 2. Cấu hình biến môi trường (.env cho server và client)
# server/.env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY (tùy chọn)
# client/.env: VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, VITE_API_BASE_URL

# 3. Build toàn bộ dự án
npm run build

# 4. Chạy dev server & client
npm run dev -w server
npm run dev -w client
```
