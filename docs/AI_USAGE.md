# Bằng chứng áp dụng AI trong dự án DevNest

Tài liệu này tổng hợp đầy đủ các bằng chứng về việc **áp dụng AI vào quy trình phát triển** và **tích hợp tính năng AI trực tiếp vào sản phẩm** DevNest.

---

## 1. Tính năng AI tích hợp trong sản phẩm (Phase 3)

| Tính năng | Endpoint Backend | Giao diện Frontend | Cơ chế hoạt động |
|---|---|---|---|
| **AI tóm tắt README & Project** | `POST /api/ai/summarize` (`server/src/routes/ai.ts`) | `RepoDetail.tsx` (nút *Tóm tắt bằng AI*) | Gửi nội dung README tới Gemini API để sinh tóm tắt tiếng Việt + 3 điểm nổi bật; có extractive fallback khi không có API key. |
| **AI gợi ý Tag tự động** | `POST /api/ai/suggest-tags` (`server/src/routes/ai.ts`) | `NewPost.tsx` (nút *AI gợi ý tag*) | Phân tích tiêu đề + nội dung Markdown để đề xuất 3–5 tag kỹ thuật phù hợp. |
| **AI hỗ trợ viết Documentation** | `POST /api/ai/assist-doc` (`server/src/routes/ai.ts`) | `NewPost.tsx` (nút *AI tạo dàn ý*) | Sinh cấu trúc dàn ý Markdown chuẩn kỹ thuật (Giới thiệu, Kiến trúc, Ví dụ, Kết luận). |

---

## 2. Quy trình áp dụng AI trong phát triển phần mềm

### 2.1. Thiết kế kiến trúc & Cơ sở dữ liệu
- **Công việc:** Thiết kế schema đa hình `content_items` liên kết 4 loại nội dung (`posts`, `projects`, `repos`, `questions`) kèm Row Level Security (RLS) trên Supabase.
- **Cách dùng AI:** Dùng AI rà soát ràng buộc khóa ngoại, trigger đồng bộ `search_vector` (`sync_content_search_vector`), và kiểm tra lỗ hổng phân quyền RLS trước khi chạy migration.

### 2.2. Xây dựng giao diện & Trải nghiệm người dùng
- **Công việc:** Hoàn thiện Dark Mode (`ThemeToggle`, `useTheme`), Onboarding chọn 3–5 tag (`TagOnboardingModal`), Upload ảnh Markdown (`ImageUploadButton`), và `CodeBlock` có nút copy.
- **Cách dùng AI:** Sinh khung component React + Tailwind CSS v4, sau đó nhóm kiểm tra thủ công bằng `tsc -b`, `vite build`, và `oxlint`.

### 2.3. Tích hợp GitHub & Xử lý Rate Limit (Phase 2)
- **Công việc:** Xây dựng `rateLimitQueue.ts` với exponential backoff + TTL cache, webhook HMAC-SHA256, và đồng bộ profile/pinned repos.
- **Cách dùng AI:** Hỗ trợ viết logic hàng đợi concurrency-controlled và kiểm thử các edge-case khi GitHub API trả về `403`/`429`.

---

## 3. Kiểm chứng chất lượng & Build

### Ví dụ có thể kiểm tra lại trong repo

| Giai đoạn | Yêu cầu đưa cho AI | Quyết định và cách kiểm chứng |
| --- | --- | --- |
| Thiết kế kiểm thử | Thiết lập CI và kiểm tra các luồng quan trọng khi chạy local. | Dùng HTTP thật tới Express và mô phỏng riêng phản hồi Gemini để CI chạy lặp lại mà không cần khóa. [Workflow](../.github/workflows/ci.yml) · [Test API](../server/test/api.test.ts) |
| Triển khai | Cập nhật Gemini và làm rõ khi app chuyển sang dự phòng. | Đặt model trong cấu hình server, giới hạn thời gian chờ và giữ trường `source`. Test xác nhận phản hồi Gemini mô phỏng, lỗi từ nhà cung cấp và trường hợp thiếu khóa. [Mã xử lý AI](../server/src/routes/ai.ts) · [Giao diện kết quả](../client/src/pages/RepoDetail.tsx) |
| Bàn giao | Cho phép người chấm chạy và kiểm chứng tại localhost. | Ghi rõ cách khởi tạo Supabase, cấu hình biến môi trường và thử cả chế độ Gemini lẫn dự phòng. [Hướng dẫn chạy local](../README.md#hướng-dẫn-chạy-local) |

Kiểm tra tự động gồm TypeScript, production build, Oxlint và test API. Test mô phỏng Gemini xác minh hợp đồng giữa ứng dụng và API. Chất lượng tóm tắt cần đánh giá riêng bằng README thực tế và khóa Gemini hợp lệ.

### Phiếu kiểm chứng đầu ra Gemini

Chọn 3 README thuộc các loại dự án khác nhau. Với mỗi README, ghi link repo, nguồn kết quả hiện trên giao diện, các ý chính đúng và chi tiết nào không có căn cứ trong README. Thử thêm một bài Markdown để xác nhận các tag liên quan và dàn ý có thể biên tập. Có thể dùng kịch bản trong README để lặp lại đối chiếu khi đổi model.
