# TASK-03: Kiểm thử hành vi tự động cho luồng Đăng bài (`NewPost`)

## 1. Giao việc cho AI (Ngữ cảnh, Giới hạn & Tiêu chí đạt)
- **Ngữ cảnh:** Đã có test Playwright cho luồng tìm kiếm/tóm tắt repo (`e2e/local-demo.spec.ts`) và chia sẻ repo (`e2e/share-repo.spec.ts`), nhưng còn thiếu test hành vi tự động cho luồng **đăng bài viết (`NewPost`)**.
- **Phạm vi file:** `e2e/new-post.spec.ts`.
- **Giới hạn & Kiểm soát:** Chạy hoàn toàn độc lập với Supabase thật bằng cách mock `http://127.0.0.1:4190/rest/v1/**` và `/auth/v1/token`, đồng thời gọi thật backend Express tại `http://127.0.0.1:4180/api/ai/suggest-tags` cho bước gợi ý tag AI.
- **Tiêu chí đạt:**
  1. Khách chưa đăng nhập vào `/blog/new` bị chặn và thấy thông báo yêu cầu đăng nhập.
  2. Người dùng đã đăng nhập có thể lưu nháp (`is_draft: true`, `published: false`) và điều hướng tới `/blog/:id`.
  3. Người dùng có thể bấm `✨ AI gợi ý tag` (gọi Express API thật) rồi xuất bản bài viết (`is_draft: false`, `published: true`), và thấy thông báo lỗi rõ ràng khi lưu thất bại (`403`).

## 2. Kết quả kiểm lại
- Triển khai tại `e2e/new-post.spec.ts` và chạy qua `npm run test:e2e` trên GitHub Actions CI.
