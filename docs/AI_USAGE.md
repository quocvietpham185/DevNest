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
Mọi thay đổi do AI hỗ trợ đều được nhóm kiểm tra lại bằng:
- TypeScript compiler (`tsc -p tsconfig.json` cho server, `tsc -b` cho client).
- Production bundle (`vite build`).
- Linter (`oxlint`).
