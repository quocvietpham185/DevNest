# Nhật ký Giao việc & Vòng lặp Review AI (`docs/ai-tasks/`)

Thư mục này lưu lại các **đầu việc phát triển thật** giao cho trợ lý AI lập trình kèm **vòng lặp phản biện – sửa – kiểm chứng lại** của nhóm DevNest.

| Mã | Đầu việc | Phạm vi | Trạng thái & Kiểm chứng |
|---|---|---|---|
| [TASK-01](./01-ai-endpoints-and-fallback.md) | Xây dựng 3 endpoint AI & tối ưu Gemini fallback | `server/src/routes/ai.ts`, `client/src/pages/RepoDetail.tsx`, `server/eval/run.ts` | Đạt (từ `2/5` lên `5/5` sau khi sửa `thinkingLevel` & `MAX_TOKENS`) |
| [TASK-02](./02-rls-and-sitemap-audit.md) | Rà soát RLS, link profile Navbar, `/sitemap.xml` & Full-Text Search | `Navbar.tsx`, `server/src/app.ts`, `client/src/lib/content.ts` | Đạt (`10/10` API test + kiểm thử Supabase thật HTTP 200) |
| [TASK-03](./03-new-post-behavioral-e2e.md) | Bổ sung test hành vi tự động cho luồng đăng bài (`NewPost`) | `e2e/new-post.spec.ts` | Đạt (kiểm tra khách, lưu nháp, gợi ý tag AI, xuất bản & ca lỗi) |
| [TASK-04](./04-ai-review-and-release-verification.md) | Kiểm chứng AI, Repo Share và quyền đọc bài nháp | API AI, Chromium, PostgreSQL và CI | [Kết quả theo SHA](../VERIFICATION.md) |
