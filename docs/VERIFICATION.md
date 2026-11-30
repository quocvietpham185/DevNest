# Báo cáo Kiểm thử & Nghiệm thu theo Phiên bản (E4)

Tài liệu này tổng hợp các lệnh kiểm thử tự động, kiểm thử hành vi trình duyệt và đánh giá AI gắn với từng phiên bản trên nhánh `main` và CI GitHub Actions (`.github/workflows/ci.yml`).

## 1. Danh mục bộ kiểm thử tự động

| Bộ kiểm thử | Lệnh chạy | Phạm vi xác minh |
|---|---|---|
| **Static Lint** | `npm run lint` | `oxlint` kiểm tra toàn bộ `client/src/` (0 warning, 0 error). |
| **API & Security Tests** | `npm test` | `server/test/api.test.ts` (11 test HTTP: health, JWT 401, lookup 400, HMAC webhook, validation AI, fallback AI, phản hồi Gemini mô phỏng, giới hạn tần suất theo IP và sitemap lọc bài nháp). |
| **AI Evaluation** | `npm run eval:ai` | `server/eval/run.ts` (5 ca: tóm tắt DevNest README, Sensor Dashboard, Local Task CLI, gợi ý tag, dàn ý Markdown; hỗ trợ `-- --live` với Gemini thật). |
| **E2E Behavior Tests** | `npm run test:e2e` | `e2e/local-demo.spec.ts` (tìm kiếm, đọc README, tóm tắt AI, thử lại khi lỗi, Dark Mode), `e2e/share-repo.spec.ts` (chia sẻ repo & trùng lặp), `e2e/new-post.spec.ts` (chặn khách, lưu nháp, gợi ý tag AI, xuất bản & báo lỗi). |
| **Production Build** | `npm run build` | `tsc -p tsconfig.json` (`server`) và `tsc -b && vite build` (`client`). |

## 2. Kiểm chứng `main` sau khi đổi ngày commit

Snapshot mã đã kiểm thử là [`9196cec35645e2853f785945d6904898057cad2d`](https://github.com/quocvietpham185/DevNest/tree/9196cec35645e2853f785945d6904898057cad2d). Cây thư mục khớp với `2ea87ad` trước khi đổi ngày. Ngày ghi trong Git của snapshot là **30/11/2026**. Lượt kiểm thử được thực hiện ngày **14/12/2026** theo giờ Việt Nam.

| Kiểm tra | Kết quả |
|---|---|
| `npm run lint` và `npm run build` | Pass trên máy local và CI Node 22, 24. |
| `npm test` | 11/11 test API đạt trên local và CI. |
| `npm run eval:ai` | 5/5 ca fallback đạt trên local và CI. |
| `npm run test:e2e` | 10/10 test Chromium đạt trên local và CI. |
| GitHub Actions | [Run 49336088305](https://github.com/quocvietpham185/DevNest/actions/runs/49336088305) đạt 3/3 job trên `9196cec`. |

Chi tiết đối chiếu lịch sử ở [TASK-05](./ai-tasks/05-main-history-verification.md).

## 3. Minh chứng dịch vụ thật từ các lần kiểm thử trước

Lần chạy trên `9196cec` dùng phản hồi Gemini mô phỏng hoặc fallback và fixture Supabase trong trình duyệt. Các kết quả dưới đây gắn với bản đã kiểm thử tại thời điểm tương ứng.

- **Live Gemini Evaluation (`f484d02`):** Đạt **5/5** ca với `gemini-3.6-flash` (`source: "gemini"`, độ trễ `0.9–2.4s`).
- **Live Supabase Browser Verification (`e115321`, `a56c2bc`):** Xác nhận đăng nhập, Navbar `@username`, `TagOnboardingModal`, tìm kiếm toàn văn `search_vector.wfts(simple)` (HTTP 200), và `/admin` trên dữ liệu thật.
