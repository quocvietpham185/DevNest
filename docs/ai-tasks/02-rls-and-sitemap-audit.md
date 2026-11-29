# TASK-02: Rà soát bảo mật RLS, Navbar Profile Link, Sitemap & Full-Text Search

## 1. Giao việc cho AI (Ngữ cảnh, Giới hạn & Tiêu chí đạt)
- **Ngữ cảnh:** Kiểm tra lại toàn bộ luồng dữ liệu giữa `client/`, `server/src/app.ts` và `supabase/schema.sql` trước khi mở demo công khai.
- **Phạm vi file:** `client/src/components/Navbar.tsx`, `client/src/hooks/useAccountStatus.ts`, `client/src/lib/admin.ts`, `server/src/app.ts`, `client/src/lib/content.ts`.
- **Giới hạn & Kiểm soát (D3):** Không sửa nới lỏng RLS trên Supabase; mọi truy vấn công khai không được làm lộ bài nháp (`is_draft = true`) hay dữ liệu bị khóa.
- **Tiêu chí đạt:** User đăng ký Email vào đúng `/u/<username>`; `/sitemap.xml` không chứa bài nháp; tìm kiếm sử dụng GIN index `search_vector`.

## 2. Vấn đề AI / Code cũ để sót khi nhóm rà soát
1. **Link profile trên `Navbar.tsx`:** AI ban đầu dùng `session.user.user_metadata.user_name ?? session.user.email`. Với user đăng ký bằng Email (username mặc định là `user_<8 ký tự đầu id>`) hoặc user đã đổi username tại `/settings/profile`, bấm vào link trên Navbar dẫn tới `/u/<email>` và báo *"Không tìm thấy user này"*.
2. **Rò bài nháp ở `/sitemap.xml`:** `server/src/app.ts` dùng `supabaseServer` (`service_role` bỏ qua RLS) nhưng thiếu `.eq("is_draft", false)`.
3. **Tìm kiếm chỉ khớp tiêu đề:** `searchContent` dùng `.ilike("title", ...)` dù DB đã có cột `search_vector` đánh index GIN.

## 3. Quyết định sửa của nhóm & Kết quả kiểm lại
- **Quyết định sửa (`e115321`):**
  - Mở rộng `fetchAccountStatus` đọc `username` thật từ bảng `profiles` và lắng nghe sự kiện `devnest:profile-updated` từ `EditProfile.tsx`.
  - Thêm `.eq("is_draft", false)` trong `GET /sitemap.xml` và bổ sung unit test mới trong `server/test/api.test.ts`.
  - Nâng cấp `searchContent` dùng `search_vector.wfts(simple)` kết hợp `title.ilike` với `quotePostgrestValue()`.
- **Kết quả kiểm lại:**
  - `npm test`: tăng lên **10/10 pass** (test `/sitemap.xml` xác nhận tham số `is_draft=eq.false`).
  - Kiểm thử trình duyệt trực tiếp với Supabase thật: tìm kiếm `GIN` và `Pomodoro` trả HTTP 200; đăng nhập `viet.demo@devnest.local` hiển thị đúng `@quocvietpham185` trên Navbar.
