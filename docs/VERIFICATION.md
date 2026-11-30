# Báo cáo Kiểm thử & Nghiệm thu theo Phiên bản (E4)

Tài liệu này tổng hợp các lệnh kiểm thử tự động, kiểm thử hành vi trình duyệt và đánh giá AI gắn với từng phiên bản trên nhánh `main` và CI GitHub Actions (`.github/workflows/ci.yml`).

## 1. Danh mục bộ kiểm thử tự động

| Bộ kiểm thử | Lệnh chạy | Phạm vi xác minh |
|---|---|---|
| **Static Lint** | `npm run lint` | `oxlint` kiểm tra toàn bộ `client/src/` (0 warning, 0 error). |
| **API & Security Tests** | `npm test` | `server/test/api.test.ts` (10 test HTTP thật: health, JWT 401, lookup 400, HMAC webhook, validation AI 400, fallback AI, mock Gemini 503/`MAX_TOKENS`, `/sitemap.xml` lọc `is_draft`). |
| **AI Evaluation** | `npm run eval:ai` | `server/eval/run.ts` (5 ca: tóm tắt DevNest README, Sensor Dashboard, Local Task CLI, gợi ý tag, dàn ý Markdown; hỗ trợ `-- --live` với Gemini thật). |
| **E2E Behavior Tests** | `npm run test:e2e` | `e2e/local-demo.spec.ts` (tìm kiếm, đọc README, tóm tắt AI, thử lại khi lỗi, Dark Mode), `e2e/share-repo.spec.ts` (chia sẻ repo & trùng lặp), `e2e/new-post.spec.ts` (chặn khách, lưu nháp, gợi ý tag AI, xuất bản & báo lỗi). |
| **Production Build** | `npm run build` | `tsc -p tsconfig.json` (`server`) và `tsc -b && vite build` (`client`). |

## 2. Kết quả đã xác minh
- **CI GitHub Actions (Node 22 & Node 24 + Chromium E2E):** Tự động chạy trên mỗi Push / Pull Request vào `main`, kèm `npm audit --audit-level=high` (0 lỗ hổng mức cao/nghiêm trọng). Run xanh gần nhất trên `main`: [CI Run #49272351261](https://github.com/quocvietpham185/DevNest/actions/runs/49272351261) (`Lint, test and build` Node 22 & 24 pass, `Local demo (Chromium)` 10/10 Playwright E2E pass).
- **Live Gemini Evaluation (`f484d02`):** Đạt **5/5** ca với `gemini-3.6-flash` (`source: "gemini"`, độ trễ `0.9–2.4s`).
- **Live Supabase Browser Verification (`e115321`, `a56c2bc`):** Xác nhận đăng nhập, Navbar `@username`, `TagOnboardingModal`, tìm kiếm toàn văn `search_vector.wfts(simple)` (HTTP 200), và `/admin` trên dữ liệu thật.
