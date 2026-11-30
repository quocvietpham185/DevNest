# CLAUDE.md — Quy tắc giao việc & kiểm soát trợ lý AI (DevNest)

Tài liệu này quy định **ngữ cảnh dự án, giới hạn quyền/dữ liệu và tiêu chí nghiệm thu** khi giao tác vụ lập trình cho trợ lý AI (Claude Code, Codex, Copilot, Antigravity) trong kho mã nguồn **DevNest**.

## 1. Ngữ cảnh kiến trúc
- `client/`: React 19 + TypeScript + Vite + Tailwind CSS v4 (giao tiếp Supabase qua `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`).
- `server/`: Express + TypeScript (tích hợp GitHub API, webhook HMAC-SHA256 và Google Gemini API).
- `supabase/`: PostgreSQL schema (`schema.sql`), migrations và chính sách Row Level Security (RLS).

## 2. Kiểm soát quyền & dữ liệu gửi trợ lý AI (Safety & Data Governance)
- **Cấm gửi bí mật & dữ liệu nhạy cảm:** Không dán hoặc truyền nội dung `.env`, `.env.local`, `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GITHUB_TOKEN`, `GITHUB_WEBHOOK_SECRET`, hay thông tin cá nhân/token phiên đăng nhập của người dùng thật vào prompt.
- **Tách dữ liệu khỏi chỉ thị ở runtime:** Khi backend gửi nội dung người dùng (`title`, `body`, `README`) tới Gemini API trong `server/src/routes/ai.ts`, luôn tuần tự hóa qua `JSON.stringify(...)` và giới hạn độ dài đầu vào (`<= 8000` ký tự cho README, `<= 2000` ký tự cho body).
- **Bảo vệ RLS & Schema:** Trợ lý AI không được tự ý nới lỏng chính sách RLS, cấp quyền `UPDATE` bảng `tags`/`profiles.role`, hoặc thay đổi trigger bảo mật (`is_banned()`, `is_admin()`) nếu chưa có review thủ công của thành viên nhóm.
- **Không tự ý thao tác phá hủy:** Cấm chạy `git push --force` lên `main` hoặc bỏ qua kiểm tra CI khi chưa có sự đồng ý của nhóm.

## 3. Quy chuẩn giao việc cho AI (Task Brief Contract)
Mỗi đầu việc giao cho trợ lý AI phải lưu trong `docs/ai-tasks/` và nêu đủ 4 phần:
1. **Ngữ cảnh & File phạm vi:** Chỉ định rõ file được sửa và file chỉ đọc.
2. **Giới hạn kỹ thuật:** Ràng buộc về bảo mật, fallback offline, và tương thích schema.
3. **Tiêu chí đạt (Acceptance Criteria):** Hành vi mong muốn và các ca lỗi cần xử lý.
4. **Lệnh kiểm chứng bắt buộc:** `npm run lint`, `npm test`, `npm run eval:ai`, `npm run test:e2e`, `npm run build`.
