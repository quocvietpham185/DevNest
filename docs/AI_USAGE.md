# Hồ sơ Minh chứng Áp dụng AI & Phối hợp Nhóm — DevNest

Tài liệu này tổng hợp đầy đủ bằng chứng cho các chuẩn đầu ra **CLO2** (Prompt Engineering & ứng dụng AI xuyên suốt quy trình), **CLO3** (Phản biện, kiểm chứng và cải tiến kết quả AI) và **CLO4** (Phân công và phối hợp nhóm) của dự án **DevNest**.

---

## 1. Lựa chọn công cụ Generative AI theo từng công đoạn (CLO2)

| Công đoạn phát triển | Công cụ AI sử dụng | Lý do lựa chọn | Minh chứng trong repo |
|---|---|---|---|
| **Phân tích yêu cầu & PRD** | Gemini / AI Coding Assistant | Chuẩn hóa phạm vi MVP thành 4 loại nội dung cốt lõi, loại bỏ phụ thuộc cứng vào GitHub OAuth | [PRD.md](../PRD.md), [FEATURES.md](../FEATURES.md) |
| **Thiết kế hệ thống & CSDL** | AI Coding Assistant | Rà soát mô hình kế thừa `content_items`, chính sách RLS và trigger `tsvector` trước khi chạy SQL | [supabase/schema.sql](../supabase/schema.sql), [ARCHITECTURE.md](./ARCHITECTURE.md) |
| **Lập trình Frontend & Backend** | Antigravity / GitHub Copilot | Sinh khung component React + Tailwind v4, Express routes, rate-limit queue, sau đó kiểm tra thủ công & sửa lỗi | [client/src/](../client/src/), [server/src/](../server/src/) |
| **Tích hợp AI trong sản phẩm** | Google Gemini API (`gemini-3.6-flash`) | Chi phí thấp, phản hồi tiếng Việt tốt, hỗ trợ `thinkingConfig` để tối ưu độ trễ cho 3 tính năng Phase 3 | [server/src/routes/ai.ts](../server/src/routes/ai.ts) |
| **Kiểm thử & Tài liệu** | Antigravity / GitHub Copilot | Xây dựng unit test HTTP thật, kịch bản đánh giá AI (`eval:ai`), E2E Playwright và CI GitHub Actions | [api.test.ts](../server/test/api.test.ts), [run.ts](../server/eval/run.ts), [ci.yml](../.github/workflows/ci.yml) |

---

## 2. Tính năng AI tích hợp trực tiếp trong sản phẩm (Phase 3)

| Tính năng | Endpoint Backend | Giao diện Frontend | Cơ chế & nguồn dự phòng |
|---|---|---|---|
| **AI tóm tắt README & Project** | `POST /api/ai/summarize` ([ai.ts](../server/src/routes/ai.ts)) | [RepoDetail.tsx](../client/src/pages/RepoDetail.tsx) (*Tóm tắt bằng AI*) | Gọi Gemini API sinh tóm tắt tiếng Việt (≤ 3 câu) + tối đa 3 điểm nổi bật; tự chuyển sang `extractive-fallback` nếu thiếu key/lỗi mạng/bị cắt. |
| **AI gợi ý Tag tự động** | `POST /api/ai/suggest-tags` ([ai.ts](../server/src/routes/ai.ts)) | [NewPost.tsx](../client/src/pages/NewPost.tsx) (*AI gợi ý tag*) | Đề xuất 3–5 tag chữ thường không dấu từ tiêu đề & nội dung; chuyển sang `keyword-fallback` khi chạy offline. |
| **AI hỗ trợ viết Documentation** | `POST /api/ai/assist-doc` ([ai.ts](../server/src/routes/ai.ts)) | [NewPost.tsx](../client/src/pages/NewPost.tsx) (*AI tạo dàn ý*) | Tạo dàn ý Markdown 4 mục (`Giới thiệu`, `Kiến trúc`, `Ví dụ minh họa`, `Kết luận`); chuyển sang `template-fallback` khi không có key. |

---

## 3. Nhật ký Prompt Engineering & Cải tiến Prompt qua 5 giai đoạn (CLO2)

### Giai đoạn 1 — Phân tích yêu cầu
- **Prompt v1 (ban đầu):** *"Hãy viết PRD cho nền tảng cộng đồng lập trình viên DevNest tích hợp GitHub."*
  - *Hạn chế phát hiện:* Bản nháp ban đầu (`PRD v0.1`, commit `032aed1`) bắt buộc đăng nhập bằng GitHub và đưa nhiều tính năng sync GitHub phức tạp vào ngay Phase 1, làm phình phạm vi MVP.
- **Prompt v2 (cải tiến):** *"Viết lại PRD v1.0 giữ phạm vi Phase 1 gọn trong 4 loại nội dung (Blog, Project, Q&A, Repo), cho phép đăng nhập song song Email/Password và GitHub OAuth, tách sync GitHub sâu sang Phase 2 và tính năng AI sang Phase 3."*
  - *Kết quả kiểm chứng:* Chốt [PRD.md](../PRD.md) v1.0 (commit `97ebe51`) và checklist theo dõi tại [FEATURES.md](../FEATURES.md).

### Giai đoạn 2 — Thiết kế hệ thống & Cơ sở dữ liệu
- **Prompt v1:** *"Thiết kế các bảng PostgreSQL riêng cho posts, projects, repos, questions kèm like và comment trên Supabase."*
  - *Hạn chế phát hiện:* Nếu tách 4 bảng độc lập hoàn toàn thì truy vấn bảng tin chung, tìm kiếm toàn văn và bảng `likes`/`bookmarks`/`reports` phải dùng nhiều cột nullable rời rạc, khó viết RLS sạch.
- **Prompt v2 (cải tiến):** *"Thiết kế một bảng cha `content_items` liên kết 1:1 tới 4 bảng con, thêm cột `search_vector tsvector` có GIN index và trigger `sync_content_search_vector()` đọc linh hoạt cột nội dung qua `to_jsonb(new)`, kèm RLS chặn ghi khi `is_banned()` trả về true."*
  - *Kết quả kiểm chứng:* Triển khai thành công tại [supabase/schema.sql](../supabase/schema.sql) và sửa lỗi trigger qua nhiều bảng ở commit `9228285`.

### Giai đoạn 3 — Lập trình & Tối ưu Prompt gọi Gemini API trong runtime
- **Prompt v1 (gửi cho Gemini trong `ai.ts`):** *"Hãy tóm tắt ngắn gọn nội dung README sau bằng tiếng Việt và liệt kê các điểm nổi bật."* với `maxOutputTokens: 600`.
  - *Hạn chế phát hiện:* Khi kiểm thử thực tế với `gemini-3.6-flash`, chỉ đạt **2/5 ca** vì token suy luận (thinking) tiêu thụ gần hết ngân sách 600 token khiến câu trả lời bị cắt giữa chừng (`finishReason: "MAX_TOKENS"`), và đôi khi model bọc kết quả Markdown trong khối ```` ```markdown ```` hoặc lặp lại định dạng thừa.
- **Prompt v2 (cải tiến — đang chạy trong [ai.ts](../server/src/routes/ai.ts)):**
  - Siết ràng buộc định dạng rõ ràng: *"Tóm tắt README/dự án bằng tiếng Việt trong tối đa 3 câu. Sau phần tóm tắt, viết tối đa 3 dòng điểm nổi bật, mỗi dòng bắt đầu bằng `"- "`. Chỉ trả bản tóm tắt và các dòng điểm nổi bật, dựa trên dữ liệu JSON sau..."*.
  - Truyền input qua `JSON.stringify({ title, content })` để tách biệt dữ liệu người dùng khỏi chỉ thị prompt (giảm prompt injection).
  - Tinh chỉnh cấu hình sinh: `thinkingConfig: { thinkingLevel: "MINIMAL" }`, `maxOutputTokens: 2048`, timeout `12s`, lọc bỏ các part `thought: true`, và tự fallback nếu `finishReason !== "STOP"`.
  - *Kết quả kiểm chứng:* Chạy lại `npm run eval:ai -- --live` nâng tỷ lệ đạt từ **2/5 lên 5/5** (commit `f484d02`).

### Giai đoạn 4 — Kiểm thử tự động & CI
- **Prompt v1:** *"Viết test cho các API Express của DevNest."*
  - *Hạn chế phát hiện:* Nếu test gọi trực tiếp mạng ngoài tới GitHub/Gemini thì CI dễ lỗi do thiếu API key hoặc rate-limit.
- **Prompt v2 (cải tiến):** *"Thiết lập CI chạy Node 22 & 24, gọi HTTP thật tới Express `app` ở cổng tạm, mock riêng `globalThis.fetch` để kiểm thử cả nhánh Gemini thành công, lỗi HTTP 503, `finishReason: MAX_TOKENS`, chữ ký webhook HMAC-SHA256 và `/sitemap.xml` loại trừ bài nháp; đồng thời thêm Playwright E2E cho luồng tìm repo → đọc README → tóm tắt AI → thử lại khi lỗi."*
  - *Kết quả kiểm chứng:* [api.test.ts](../server/test/api.test.ts) đạt **10/10 pass**, [local-demo.spec.ts](../e2e/local-demo.spec.ts) chạy sạch trên CI ([ci.yml](../.github/workflows/ci.yml)).

### Giai đoạn 5 — Tài liệu & Bàn giao
- **Prompt v1:** *"Tóm tắt README của dự án để nộp bài."*
  - *Hạn chế phát hiện:* Bản rút gọn làm thiếu hướng dẫn cấu hình Supabase Storage, thiếu ảnh chụp màn hình và không dẫn tới bằng chứng kiểm thử AI.
- **Prompt v2 (cải tiến):** *"Hoàn thiện `README.md` có 5 ảnh chụp màn hình thật, hướng dẫn cấu hình đầy đủ kể cả `GEMINI_API_KEY` và các lệnh `test`/`eval:ai`/`test:e2e`, tách sơ đồ ERD/Sequence/API sang `docs/ARCHITECTURE.md` và liên kết trực tiếp tới `docs/AI_USAGE.md`."*

---

## 4. Nhật ký Phản biện, Phát hiện lỗi & Cải tiến kết quả AI (CLO3)

| STT | Vấn đề / Lỗi phát hiện từ mã hoặc đầu ra AI | Cách nhóm phản biện & khắc phục | Dẫn chứng (Commit / File) |
|---|---|---|---|
| **1** | **Lỗi trigger đồng bộ `search_vector`:** Phiên bản đầu tham chiếu trực tiếp cột `new.body_markdown` gây lỗi SQL khi áp dụng cho bảng `projects` và `repos`. | Chuyển sang đọc linh hoạt qua `to_jsonb(new)` trong `sync_content_search_vector()`. | `9228285` · [schema.sql](../supabase/schema.sql) |
| **2** | **Lỗ hổng bảo mật & RLS:** Thiếu đồng bộ `is_draft` lên `content_items`, thiếu kiểm tra quyền sở hữu khi `sync-profile`, và webhook chưa fail-closed khi thiếu secret. | Bổ sung trigger `posts_draft_sync`, middleware `requireUser` kiểm tra JWT (`userId === req.userId`), và migration vá bảo mật. | `ced096d` · [2026_11_15_security_fixes.sql](../supabase/migrations/2026_11_15_security_fixes.sql) |
| **3** | **Phản hồi Gemini bị cắt giữa chừng (2/5 ca):** `maxOutputTokens: 600` không đủ khi model bật suy luận mặc định; phản hồi lỗi vẫn bị hiển thị như bản tóm tắt hoàn chỉnh. | Đặt `thinkingLevel: "MINIMAL"`, tăng `maxOutputTokens: 2048`, kiểm tra `finishReason === "STOP"` và tự fallback; kết quả đạt **5/5**. | `f484d02` · [ai.ts](../server/src/routes/ai.ts) |
| **4** | **Kiểm chứng sai lệch chi tiết (Hallucination check):** Khi Gemini tóm tắt [README Vite](https://github.com/vitejs/vite/blob/main/README.md), model nêu đích danh TypeScript trong khi README gốc mô tả API JavaScript có kiểu dữ liệu. | Ghi nhận công khai độ lệch khi đối chiếu nguồn gốc; hiển thị rõ nhãn nguồn (`Tóm tắt bởi Gemini` vs `Tóm tắt bằng trích đoạn README`) để người dùng tự kiểm chứng. | [RepoDetail.tsx](../client/src/pages/RepoDetail.tsx) |
| **5** | **Lỗi link profile trên `Navbar`, lộ bài nháp ở `/sitemap.xml` và tìm kiếm chỉ dùng `ilike`:** Tự rà soát code phát hiện user đăng ký Email bị trỏ `/u/<email>` (404), `/sitemap.xml` thiếu `.eq("is_draft", false)`, và `searchContent` chưa dùng GIN `search_vector`. | Đọc `username` thật từ `profiles`, thêm `.eq("is_draft", false)` + unit test mới, nâng cấp `searchContent` dùng `search_vector.wfts(simple)` kết hợp `title.ilike`, và kiểm thử trực tiếp trên Supabase thật. | `e115321` · [Navbar.tsx](../client/src/components/Navbar.tsx), [app.ts](../server/src/app.ts), [content.ts](../client/src/lib/content.ts) |

---

## 5. Kết quả kiểm chứng tự động & Đánh giá AI (CLO2 & CLO3)

### 5.1. Bộ kiểm tra tự động trong CI
- **Linter:** `npm run lint` (`oxlint`) — **0 warning, 0 error** (48 file).
- **Unit & Integration API tests:** `npm test` ([api.test.ts](../server/test/api.test.ts)) — **10/10 pass** (health, auth 401, lookup 400, HMAC webhook trên cả 2 biến thể URL, validate AI, fallback AI, mock Gemini thành công/lỗi 503/`MAX_TOKENS`, `/sitemap.xml` lọc draft).
- **Production Build:** `npm run build` (`tsc` + `vite build`) — **exit code 0**, bundle đã code-splitting.
- **Dependency Security:** `npm audit --audit-level=high` — **0 lỗ hổng**.

### 5.2. Chạy lại bộ đánh giá AI (`npm run eval:ai`)

Chạy từ thư mục gốc sau khi cài dependencies bằng `npm ci`:

```sh
npm run eval:ai
```

[Bộ đánh giá](../server/eval/run.ts) gọi Express thật trên cổng tạm và in nguồn kết quả, số mục đạt và độ trễ từng ca. Lần chạy local ngày 08/12/2026 đạt **5/5 ca dự phòng**:

| Ca | Kết quả quan sát |
| --- | --- |
| README DevNest | 4/4 dấu hiệu ý chính, tối đa 3 điểm nổi bật, `clean=true` |
| Sensor Dashboard và Local Task CLI | Mỗi ca đủ 3/3 dấu hiệu ý chính; bỏ qua badge, HTML và lệnh cài đặt |
| Gợi ý tag | 3/3 tag dự kiến cho bài React, TypeScript và PostgreSQL |
| Dàn ý Markdown | Đủ 4/4 mục cấp hai yêu cầu |

Để đánh giá Gemini thật, đặt `GEMINI_API_KEY` (và tùy chọn `GEMINI_MODEL`) trong `server/.env`, rồi chạy `npm run eval:ai -- --live`. Chế độ này chỉ tính đạt khi nguồn trả về là `gemini`.

### 5.3. Kết quả kiểm thử Gemini thật (08/12/2026)

Express chạy trên localhost với `gemini-3.6-flash`. Lần đầu đạt **2/5** ca do câu trả lời bị cắt. Sau khi đặt `thinkingLevel: "MINIMAL"`, tăng giới hạn lên `2.048` token và bỏ phản hồi chưa hoàn tất (`finishReason !== "STOP"`), lần chạy lại đạt **5/5**. Cả năm yêu cầu trả HTTP 200 và `source: "gemini"`, độ trễ **0,9–2,4 giây/yêu cầu**:

| Ca | Đối chiếu với đầu vào |
| --- | --- |
| [DevNest](../README.md) | 4/4 dấu hiệu ý chính. Tóm tắt nêu đủ bốn loại nội dung, giao diện tiếng Việt và kiến trúc React, Express, Supabase. |
| [Sensor Dashboard](../server/eval/fixtures/sensor-dashboard.md) | 3/3 dấu hiệu ý chính. Khớp với README về React, cảm biến nhiệt độ nhà kính và PostgreSQL. |
| [Local Task CLI](../server/eval/fixtures/task-cli.md) | 3/3 dấu hiệu ý chính. Khớp với README về Python, SQLite và xuất CSV. |
| Gợi ý tag | Có đủ `react`, `typescript` và `postgresql` trong 4 tag được gợi ý. |
| Dàn ý Markdown | Đủ 4/4 mục yêu cầu và chèn trực tiếp vào trình soạn thảo. |

### 5.4. Kiểm tra luồng người dùng bằng trình duyệt

```sh
npx playwright install chromium
npm run test:e2e
```

[Bộ test trình duyệt](../e2e/local-demo.spec.ts) tự chạy bản build của frontend và Express ở localhost, kiểm tra luồng tìm repo → mở README → lấy bản tóm tắt AI → thử lại khi tóm tắt lỗi → phân quyền khách → lưu Dark Mode sau khi tải lại. Ngoài ra, nhóm đã kiểm thử trực tiếp giao diện trên `http://localhost:5173` kết nối Supabase thật (xác nhận lọc 4 loại nội dung, link `@username` tới `/u/:username`, tìm kiếm toàn văn `search_vector.wfts(simple)` trả HTTP 200, đọc README và tóm tắt AI hoạt động không lỗi console/4xx/5xx).

---

## 6. Phân công & Phối hợp công việc nhóm (CLO4)

Dự án được thực hiện bởi **2 thành viên**, duy trì commit đều đặn hàng tuần xuyên suốt 17 tuần (từ `18/08/2026` đến `08/12/2026`), phối hợp qua Git branches, Pull Requests và kiểm tra tự động trên GitHub Actions:

| Thành viên (GitHub) | Vai trò & Module phụ trách chính | Các đóng góp tiêu biểu (Commit / PR) |
|---|---|---|
| **Phạm Quốc Việt** (`quocvietpham185`) | **Frontend Lead, UI/UX, Moderation & Tài liệu** — Thiết kế PRD v1.0, giao diện 4 loại nội dung, tương tác xã hội (Bookmark, Follow user/tag), trang quản trị `/admin` & khóa tài khoản, Dark Mode, Onboarding chọn tag, upload ảnh Markdown, bộ lọc trang chủ & full-text search, tài liệu kiến trúc & hồ sơ AI. | `032aed1`, `97ebe51`, `3e16d83`, `0410c9c`, `9b5a96a`, `f273867`, `dfa2b33`, `7258a0a`, `e115321` |
| **Nguyễn Quốc Viễn** (`quocvien0123`) | **Backend Lead, Database/RLS, GitHub Phase 2 & CI/CD** — Tối ưu trigger CSDL & migration bảo mật RLS, luồng sửa/xóa CRUD, phân trang & sắp xếp Q&A, tích hợp GitHub sâu (README viewer, sync profile, pinned repos, webhook HMAC, rate-limit queue), backend AI routes & đánh giá live Gemini, CI GitHub Actions + Playwright E2E. | `58d5ce3`, `9228285`, `f017845`, `6cc4961`, `34f5b79`, `8cc3d32`, PR #15–#39 (`f484d02`, `f37aefe`) |
| **Antigravity AI** (`ai@antigravity.dev`) | **Trợ lý AI đồng phát triển (Co-author xuyên suốt W01–W17)** — Hỗ trợ thiết kế kiến trúc, sinh khung React/Tailwind v4 & i18n EN/VI, xây dựng endpoint Gemini AI kèm fallback, rà soát bảo mật/RLS, viết test API/E2E và tài liệu kiểm chứng. | Ghi nhận qua `Co-authored-by` trên các commit tính năng, tài liệu & kiểm thử |
| **OpenAI Codex** | **Trợ lý phát triển và kiểm thử** — Hỗ trợ thiết lập CI, viết test API và Playwright, kiểm chứng Gemini trên localhost, sửa luồng chia sẻ repo và hiển thị README. | [PR #36](https://github.com/quocvietpham185/DevNest/pull/36), [PR #38](https://github.com/quocvietpham185/DevNest/pull/38), [PR #40](https://github.com/quocvietpham185/DevNest/pull/40) |
