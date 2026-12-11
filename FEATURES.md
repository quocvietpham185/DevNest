# DevNest — Feature Roadmap

> Kế hoạch tính năng chia theo giai đoạn, khớp [PRD.md](./PRD.md) v1.0. Hiện tại đã hoàn thành **Phase 1 (MVP)**, **Phase 2 (GitHub)** và **Phase 3 (AI)**; **Phase 4** là định hướng mở rộng dài hạn.

| Giai đoạn | Mục tiêu |
|---|---|
| **Phase 1 — MVP** | Vòng lặp cốt lõi: đăng nội dung (blog/project/Q&A/repo) → được khám phá → được tương tác |
| **Phase 2 — GitHub sâu hơn** | Auto-sync profile, cache/refresh repo, README, activity — chỉ làm sau khi có dữ liệu thực tế cho thấy đáng đầu tư |
| **Phase 3 — AI** | Gợi ý & tóm tắt bằng AI |
| **Phase 4 — Community Platform** | Reputation, job board, API công khai |

---

## Phase 1 — MVP

### Auth & Profile
- [x] Đăng ký/đăng nhập bằng **email + password**
- [x] Đăng nhập bằng **GitHub OAuth** (lựa chọn song song, không bắt buộc)
- [x] Nếu đăng nhập qua GitHub: lấy avatar + username làm giá trị mặc định (không sync sâu thêm)
- [x] Onboarding lần đầu: chọn 3–5 tag quan tâm (modal popup gợi ý chọn 3–5 chủ đề & đồng bộ vào `tag_follows`)
- [x] Trang profile công khai: thông tin cơ bản + danh sách Blog/Project/Q&A/Repo đã đăng
- [x] Trang chỉnh sửa profile (username, GitHub username & auto-sync, avatar URL, bio)
- [x] Đăng xuất

### Blog (trọng tâm chính)
- [x] Editor Markdown (soạn + xem trước song song)
- [x] Upload ảnh trong bài viết (Supabase Storage kèm nút tải/chèn ảnh tự động)
- [x] Gắn tag cho bài viết (tối đa 5)
- [x] Lưu nháp (draft) / xuất bản (publish)
- [x] Trang đọc bài viết: syntax highlighting, copy mã nguồn, thanh tiến trình đọc (progress bar), SEO meta/OpenGraph động, ước tính thời gian đọc
- [x] Sửa / xoá bài viết đã đăng (có UI chỉnh sửa / xoá tại `/post/:id/edit`)

### Project Showcase
- [x] Form tạo project: tên, mô tả, tech stack (tag), link repo, link demo
- [x] Trạng thái project: Đang phát triển / Hoàn thành / Tìm cộng tác viên
- [x] Trang chi tiết project
- [x] UI sửa / xoá project đã đăng (form sửa tại `/project/:id/edit` và nút xoá với xác nhận)

### Q&A / Thảo luận (mới)
- [x] Đăng câu hỏi: title + nội dung Markdown + tag
- [x] Trả lời câu hỏi (comment gắn vào câu hỏi)
- [x] Người hỏi đánh dấu 1 câu trả lời là "Best answer"
- [x] Trạng thái câu hỏi: Chưa giải quyết / Đã giải quyết
- [x] Sắp xếp: mới nhất / nhiều câu trả lời nhất
- [x] Bảng Cần trợ giúp cho câu hỏi chưa có câu trả lời, lọc theo công nghệ và sắp xếp mới nhất hoặc chờ lâu nhất

### Repo Share (đơn giản hoá)
- [x] Dán link GitHub repo, tự nhập title/mô tả/ghi chú cá nhân
- [x] Fetch nhẹ một lần lúc submit để gợi ý điền sẵn (tên, mô tả, stars, ngôn ngữ) — không bắt buộc, không chặn đăng bài nếu lỗi/timeout
- [x] Hiển thị thông tin nguồn dữ liệu đồng bộ trên UI (đã nâng cấp lên hệ thống GitHub Cache & Sync ở Phase 2)

### Feed & Khám phá
- [x] Trang chủ dạng feed: Mới nhất
- [x] Lọc feed theo loại nội dung (`Blog / Project / Q&A / Repo`), theo tag và theo các chủ đề đang theo dõi (`tag_follows`)
- [x] Feed phân biệt rõ 4 loại nội dung (blog/project/Q&A/repo)
- [x] Pagination / tải thêm (feed tải theo từng trang 20 item)
- [x] Empty state & error state

### Tương tác xã hội
- [x] Like bài viết/project/Q&A/repo
- [x] Bình luận (phẳng; riêng Q&A có thêm đánh dấu best answer)
- [x] Bookmark (lưu để đọc sau) — có tab "Đã lưu" trên profile
- [x] Follow user khác — nút Theo dõi trên trang profile
- [x] Follow tag — nút theo dõi khi lọc feed theo tag

### Tìm kiếm
- [x] Tìm kiếm toàn văn (`tsvector` full-text search trên `search_vector` kết hợp khớp tiêu đề `ilike`) trên cả 4 loại nội dung
- [x] Trang kết quả tìm kiếm có filter theo loại nội dung

### Vận hành
- [x] Report / flag nội dung (nút "Báo cáo" trên trang chi tiết → bảng `reports`)
- [x] Trang quản trị `/admin` (chỉ admin): tổng quan số liệu, hàng đợi báo cáo (xóa nội dung / đã xử lý / bỏ qua), danh sách & xóa nội dung, quản lý người dùng (cấp/gỡ admin)
- [x] Ban / khóa tài khoản: admin khóa kèm lý do, người bị khóa chỉ đọc được (chặn đăng bài, sửa bài, bình luận, báo cáo bằng RLS) và thấy banner thông báo; admin không thể bị khóa trực tiếp. Chưa chặn like/bookmark/follow
- [x] Sitemap.xml + metadata/OpenGraph động
- [x] Logging request/error cơ bản

### Việc cần làm ở schema trước khi code Q&A
- [x] Thêm bảng `questions` (body_markdown, status, accepted_comment_id) vào `supabase/schema.sql`
- [x] Mở rộng `content_items_kind_check` để nhận `'question'`
- [x] Thêm cột `is_accepted_answer boolean` vào `comments` + RLS tương ứng

---

## Phase 2 — GitHub sâu hơn

- [x] Auto-sync GitHub profile (followers, company, location, public repos — có nút "Đồng bộ GitHub" và API `/api/github/sync-profile`)
- [x] Cache + refresh định kỳ metadata repo trong Postgres (background worker định kỳ + nút "Làm mới từ GitHub" tại trang RepoDetail)
- [x] Fetch & hiển thị README trong app (hỗ trợ đọc README với định dạng Markdown và syntax highlighting)
- [x] GitHub activity, pinned repositories (hiển thị danh sách pinned repos và timeline hoạt động gần đây tại Profile)
- [x] GitHub webhook (`POST /api/github/webhook` xác thực chữ ký HMAC-SHA256, tự động đồng bộ khi có push, star/watch)
- [x] Rate-limit handling nâng cao (hàng đợi concurrency-controlled request queue, exponential backoff + jitter khi gặp 403/429, TTL in-memory cache)

## Phase 3 — AI & Developer Intelligence

- [x] AI đọc README, tạo project summary (`POST /api/ai/summarize` + nút "Tóm tắt bằng AI" trên `RepoDetail`)
- [x] AI gợi ý tag tự động (`POST /api/ai/suggest-tags` + nút "AI gợi ý tag" trên `NewPost`)
- [x] AI hỗ trợ viết documentation (`POST /api/ai/assist-doc` + nút "AI tạo dàn ý" trên `NewPost`)

## Phase 4 — Community Platform

- [x] Huy hiệu Q&A công khai trên hồ sơ theo số câu trả lời được chấp nhận (1, 5, 25)
- [x] Mục Tìm cộng tác cho dự án cộng đồng, có bộ lọc theo công nghệ và trao đổi ở trang dự án
- [x] Việc nhỏ cho người mới trong mục Tìm cộng tác, có người phụ trách và trạng thái trên từng dự án
- [x] Thử thách cộng đồng với đề bài, hạn nộp, dự án dự thi và bình chọn bằng lượt thích
- [x] DevNest Pulse với số liệu cộng đồng, biểu đồ theo ngày và top chủ đề cho kỳ 7 hoặc 30 ngày
- [x] Repo nổi bật tuần này, xếp hạng theo lượt lưu và bình luận trong 7 ngày, có lọc theo ngôn ngữ
- [ ] Job board cho tin tuyển dụng
- [ ] Public API cho bên thứ ba
- [ ] Cross-post sang Twitter/X, LinkedIn
- [x] Thông báo trong app khi nội dung có bình luận, câu hỏi có câu trả lời hoặc khi có người theo dõi, cập nhật qua Supabase Realtime
- [ ] RSS feed cho blog cá nhân và theo tag
- [ ] Analytics cho tác giả (views, read time)
- [ ] Weekly digest email

---

## Ghi chú thứ tự triển khai Phase 1

Gợi ý thứ tự build để có sản phẩm chạy được sớm nhất:

1. **Auth** (email/password + GitHub OAuth) — mọi tính năng khác phụ thuộc vào việc có user
2. **Blog** (tạo, đọc, sửa, xoá) — loại nội dung đơn giản nhất để dựng xong luồng CRUD + feed
3. **Feed + Tag** — có nội dung để hiển thị trước khi làm thêm loại nội dung khác
4. **Project Showcase** — tái dùng phần lớn UI/luồng từ Blog
5. **Q&A** — tái dùng luồng CRUD tương tự Blog, thêm cơ chế "best answer" trên comment
6. **Repo Share** (bản đơn giản) — form nhập tay + fetch nhẹ tuỳ chọn
7. **Like / Comment / Bookmark / Follow** — lớp tương tác phủ lên trên nội dung đã có
8. **Search** — cần đủ dữ liệu thật để test có ý nghĩa
9. **Profile hoàn chỉnh** — gom lại mọi loại nội dung của một user
