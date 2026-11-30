# AGENTS.md — Hướng dẫn tác vụ & kiểm chứng cho AI Coding Agents

Áp dụng cho mọi AI agent làm việc trên repository **DevNest**.

## Phạm vi & Quyền hạn
- **Được phép:** Đọc mã nguồn, tạo/sửa component React trong `client/src/`, thêm route/test trong `server/`, viết test Playwright trong `e2e/`, và cập nhật tài liệu trong `docs/`.
- **Cần review thủ công của nhóm trước khi merge:** Mọi thay đổi trong `supabase/schema.sql`, `supabase/migrations/`, `server/src/lib/auth.ts`, và `.github/workflows/`.
- **Cấm tuyệt đối:** Đọc hoặc xuất các tệp `.env`, `.env.local`; chèn khóa API thật vào mã nguồn/test; bỏ qua `requireUser` hoặc kiểm tra chữ ký webhook.

## Vòng lặp Review AI & Nghiệm thu (Closed-loop Verification)
Mọi kết quả do AI sinh ra chỉ được tính là hoàn thành khi đi qua đủ 5 bước:
1. **Giao việc:** Có phiếu mô tả tại `docs/ai-tasks/` (ngữ cảnh, giới hạn, tiêu chí đạt).
2. **Triển khai:** AI đề xuất mã nguồn/tài liệu.
3. **Phản biện & phát hiện lỗi:** Thành viên nhóm chạy thử, rà lỗi bảo mật/logic/hallucination.
4. **Quyết định sửa:** Ghi rõ lý do chỉnh sửa và commit khắc phục.
5. **Kiểm chứng lại:** Đính kèm kết quả pass từ `npm run lint`, `npm test`, `npm run eval:ai`, `npm run test:e2e`, và `npm run build`.
