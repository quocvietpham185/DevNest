# TASK-01: Xây dựng 3 endpoint AI & cơ chế Fallback an toàn

## 1. Giao việc cho AI (Ngữ cảnh, Giới hạn & Tiêu chí đạt)
- **Ngữ cảnh:** DevNest cần 3 tính năng hỗ trợ lập trình viên ở Phase 3: tóm tắt README (`POST /api/ai/summarize`), gợi ý tag (`POST /api/ai/suggest-tags`), và tạo dàn ý Markdown (`POST /api/ai/assist-doc`).
- **Phạm vi file:** `server/src/routes/ai.ts`, `server/src/index.ts`, `client/src/lib/api.ts`, `client/src/pages/NewPost.tsx`, `client/src/pages/RepoDetail.tsx`.
- **Giới hạn & Kiểm soát (D3):**
  - Không để lộ `GEMINI_API_KEY` xuống `client/`; toàn bộ lệnh gọi Gemini phải đi qua `server/`.
  - Phải giới hạn độ dài input (`<= 8000` ký tự cho README, `<= 2000` ký tự cho body) và đặt timeout HTTP (`AbortSignal.timeout`).
  - Khi thiếu key hoặc API lỗi, hệ thống phải trả về nhánh fallback xác định (`source: "extractive-fallback" | "keyword-fallback" | "template-fallback"`), không trả 500 làm treo giao diện.
- **Tiêu chí đạt:** Validation trả 400 khi thiếu/sai kiểu dữ liệu; hoạt động ở cả chế độ có key và không có key; đạt `5/5` ca trong `npm run eval:ai`.

## 2. Kết quả AI sinh ban đầu & Lỗi phát hiện (Review AI)
- **Phiên bản đầu (`3174f4f` → `a1e63ff`):** AI cấu hình `maxOutputTokens: 600` và chưa kiểm tra `finishReason`.
- **Phát hiện khi chạy thực tế với `gemini-3.6-flash`:**
  1. Chỉ đạt **2/5 ca** trong `eval:ai -- --live` do phần suy luận (thinking) tiêu thụ hết ngân sách 600 token, làm câu trả lời bị cắt giữa chừng (`finishReason: "MAX_TOKENS"`).
  2. Khi tóm tắt README Vite, Gemini gọi đích danh TypeScript dù README gốc mô tả API JavaScript có kiểu dữ liệu.
  3. Cần lọc bỏ các part `thought: true` trước khi nối chuỗi trả về UI.

## 3. Quyết định sửa của nhóm & Kết quả kiểm lại
- **Quyết định sửa (`f484d02`):**
  - Đặt `thinkingConfig: { thinkingLevel: "MINIMAL" }` cho model mặc định, tăng `maxOutputTokens: 2048`.
  - Bỏ qua các part có `part.thought === true`, và nếu `finishReason !== "STOP"` thì tự động chuyển về `extractiveSummary()` thay vì trả đoạn văn cụt.
  - Hiển thị rõ nhãn nguồn trên UI (`Tóm tắt bởi Gemini` vs `Tóm tắt bằng trích đoạn README`) để người dùng đối chiếu nguồn gốc.
- **Kết quả kiểm lại:**
  - `npm test` (`server/test/api.test.ts`): **pass 9/9** (gồm mock lỗi 503 và `MAX_TOKENS`).
  - `npm run eval:ai`: **pass 5/5** ca fallback.
  - `npm run eval:ai -- --live`: **pass 5/5** ca Gemini thật (độ trễ `0.9–2.4s`).
