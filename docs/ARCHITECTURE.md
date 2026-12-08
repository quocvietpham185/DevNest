# Kiến trúc & Thiết kế hệ thống DevNest

Tài liệu đặc tả kiến trúc tổng thể, mô hình cơ sở dữ liệu (ERD), cơ chế phân quyền bảo mật (RLS), luồng xử lý chính (Sequence Diagrams) và đặc tả HTTP API của **DevNest**. Mọi thành phần dưới đây khớp trực tiếp với mã nguồn tại `client/`, `server/` và `supabase/schema.sql`.

---

## 1. Kiến trúc tổng thể

DevNest áp dụng mô hình **Client–Server kết hợp Supabase BaaS** nhằm tối ưu tốc độ phát triển mà vẫn tách biệt hoàn toàn các khóa bí mật (`SUPABASE_SERVICE_ROLE_KEY`, `GITHUB_TOKEN`, `GITHUB_WEBHOOK_SECRET`, `GEMINI_API_KEY`) ở phía máy chủ Express:

```mermaid
flowchart LR
    Browser["React 19 + Vite + Tailwind v4"] -->|Auth, CRUD, Storage, FTS| Supabase["Supabase (Auth, Postgres + RLS, Storage)"]
    Browser -->|AI, GitHub, README, Sitemap| Express["Express API (TypeScript)"]
    Express -->|Service Role Sync & Cache| Supabase
    Express -->|Rate-Limit Queue + Octokit| GitHub["GitHub REST API"]
    Express -->|x-goog-api-key + Timeout| Gemini["Google Gemini API"]
    GitHub -->|HMAC-SHA256 Webhook| Express
```

### Nguyên tắc phân tầng
- **Frontend (`client/`):** SPA React + TypeScript + React Router; tách code (code-splitting) theo từng route Markdown nặng (`PostDetail`, `QuestionDetail`, `RepoDetail`, `NewPost`, `EditContent`) giúp giảm chunk chính còn ~311 kB.
- **Backend (`server/`):** Express tách `app.ts` (HTTP app có thể kiểm thử độc lập) khỏi `index.ts` (khởi chạy server + background job làm mới repo định kỳ).
- **Database (`supabase/`):** Thiết kế **Class Table Inheritance (bảng cha `content_items` + 4 bảng con)** giúp feed, tìm kiếm toàn văn (`search_vector`), like, bình luận, bookmark, tag và báo cáo vi phạm tái sử dụng chung một khóa ngoại duy nhất.

---

## 2. Sơ đồ cơ sở dữ liệu (ERD)

```mermaid
erDiagram
    profiles ||--o{ content_items : "authors"
    profiles ||--o{ comments : "writes"
    profiles ||--o{ likes : "gives"
    profiles ||--o{ bookmarks : "saves"
    profiles ||--o{ user_follows : "follows"
    profiles ||--o{ tag_follows : "subscribes"
    profiles ||--o{ reports : "submits"

    content_items ||--o| posts : "blog detail"
    content_items ||--o| projects : "project detail"
    content_items ||--o| repos : "repo detail"
    content_items ||--o| questions : "question detail"
    content_items ||--o{ content_tags : "tagged"
    content_items ||--o{ comments : "receives"
    content_items ||--o{ likes : "receives"
    content_items ||--o{ bookmarks : "bookmarked in"
    content_items ||--o{ reports : "flagged by"

    tags ||--o{ content_tags : "maps"
    tags ||--o{ tag_follows : "followed by"
    questions }o--o| comments : "accepted_comment_id"

    profiles {
        uuid id PK
        text username UK
        text github_username
        text avatar_url
        text bio
        text role
        boolean is_banned
        text banned_reason
        text company
        text location
        int followers_count
        int following_count
        int public_repos_count
        jsonb pinned_repos
        jsonb github_activity
        timestamptz github_synced_at
        timestamptz created_at
    }

    content_items {
        uuid id PK
        uuid author_id FK
        text kind
        text title
        boolean is_draft
        tsvector search_vector
        timestamptz created_at
        timestamptz updated_at
    }

    posts {
        uuid id PK,FK
        text body_markdown
        text cover_image_url
        boolean published
        timestamptz published_at
    }

    projects {
        uuid id PK,FK
        text description
        text status
        text repo_url
        text demo_url
        text cover_image_url
    }

    repos {
        uuid id PK,FK
        text github_url UK
        text owner
        text name
        text description
        int stars
        text primary_language
        text note
        text readme_markdown
        timestamptz metadata_fetched_at
        timestamptz last_synced_at
    }

    questions {
        uuid id PK,FK
        text body_markdown
        text status
        uuid accepted_comment_id FK
    }

    tags {
        uuid id PK
        text name UK
        text slug UK
    }

    comments {
        uuid id PK
        uuid content_id FK
        uuid author_id FK
        text body
        boolean is_accepted_answer
        timestamptz created_at
    }

    reports {
        uuid id PK
        uuid content_id FK
        uuid reporter_id FK
        text reason
        text status
        timestamptz created_at
    }
```

### Trigger & Chỉ mục (Indexes) quan trọng
- **Full-Text Search (`content_items_search_idx`):** GIN index trên `content_items.search_vector`. Trigger `sync_content_search_vector()` chạy sau mỗi `INSERT/UPDATE` trên `posts`, `projects`, `repos`, `questions`, đánh trọng số `A` cho `title` và `B` cho nội dung (`body_markdown` / `description` / `note`) với cấu hình `'simple'`.
- **Đồng bộ trạng thái nháp (`posts_draft_sync`):** Trigger `sync_post_draft_flag()` đồng bộ `posts.published` ngược sang `content_items.is_draft` để RLS và `/sitemap.xml` lọc bài nháp nhất quán.
- **Bảo mật Row Level Security (RLS):**
  - Tài khoản bị khóa (`public.is_banned()`) vẫn giữ quyền đọc nhưng bị chặn mọi thao tác ghi nội dung, bình luận và báo cáo ngay ở tầng Postgres.
  - Đổi vai trò (`set_user_role`) và khóa tài khoản (`set_user_banned`) chỉ thực thi qua hàm `SECURITY DEFINER`, chặn leo thang đặc quyền từ phía client.

---

## 3. Sơ đồ tuần tự (Sequence Diagrams)

### 3.1. Luồng tóm tắt README bằng AI kèm cơ chế dự phòng an toàn

```mermaid
sequenceDiagram
    actor User as Người dùng
    participant UI as RepoDetail (React)
    participant API as Express (/api/ai/summarize)
    participant LLM as Google Gemini API

    User->>UI: Nhấn "Tóm tắt bằng AI"
    UI->>API: POST /api/ai/summarize { title, content }
    API->>API: Kiểm tra kiểu dữ liệu & cắt tối đa 8.000 ký tự
    alt Có GEMINI_API_KEY
        API->>LLM: generateContent (timeout 12s, thinkingLevel=MINIMAL, maxTokens=2048)
        alt HTTP 200 và finishReason == STOP
            LLM-->>API: Bản tóm tắt + tối đa 3 điểm nổi bật
            API-->>UI: 200 { summary, highlights, source: "gemini" }
        else Lỗi mạng / HTTP 5xx / bị cắt giữa chừng
            API->>API: Chạy extractiveSummary() bỏ code fence, HTML & badge
            API-->>UI: 200 { summary, highlights, source: "extractive-fallback" }
        end
    else Không có GEMINI_API_KEY
        API->>API: Chạy extractiveSummary()
        API-->>UI: 200 { summary, highlights, source: "extractive-fallback" }
    end
    UI-->>User: Hiển thị thẻ tóm tắt kèm nhãn nguồn rõ ràng
```

### 3.2. Luồng đồng bộ GitHub Webhook bảo mật HMAC-SHA256

```mermaid
sequenceDiagram
    participant GH as GitHub Webhook
    participant API as Express (/api/github/webhook)
    participant Q as RateLimitQueue + Octokit
    participant DB as Supabase Postgres

    GH->>API: POST /api/github/webhook (rawBody + x-hub-signature-256)
    API->>API: Kiểm tra GITHUB_WEBHOOK_SECRET (fail-closed 503 nếu thiếu)
    API->>API: timingSafeEqual(HMAC-SHA256(rawBody), signature)
    alt Chữ ký không khớp
        API-->>GH: 401 Invalid webhook signature
    else Chữ ký hợp lệ
        alt Event == "ping"
            API-->>GH: 200 { message: "pong", zen }
        else Event in ["star", "watch", "push"]
            API->>Q: fetchRepoMetadata(full_name)
            Q-->>API: { stars, description, primaryLanguage }
            API->>DB: UPDATE public.repos (escape LIKE wildcards)
            API-->>GH: 200 { received: true, event }
        end
    end
```

---

## 4. Đặc tả HTTP API (`server/`)

| Method | Endpoint | Xác thực | Chức năng |
|---|---|---|---|
| `GET` | `/api/health` | Công khai | Kiểm tra trạng thái máy chủ (`{ status: "ok" }`) |
| `GET` | `/sitemap.xml` | Công khai | Sinh XML sitemap động từ bài viết đã xuất bản (`is_draft = false`) và profile |
| `POST` | `/api/repos/lookup` | Công khai | Tra cứu metadata GitHub repo để gợi ý điền sẵn form `/share-repo` |
| `GET` | `/api/repos/readme?repoUrl=...` | Công khai | Tải nội dung `README` của repo (có cache + rate-limit queue) |
| `POST` | `/api/repos/:id/refresh` | Bearer JWT (`requireUser`) | Làm mới metadata repo từ GitHub và cập nhật bảng `repos` |
| `GET` | `/api/github/profile/:username` | Công khai | Lấy thông tin công khai của tài khoản GitHub |
| `GET` | `/api/github/pinned/:username` | Công khai | Lấy danh sách pinned repositories của user GitHub |
| `GET` | `/api/github/activity/:username` | Công khai | Lấy timeline hoạt động GitHub gần đây |
| `POST` | `/api/github/sync-profile` | Bearer JWT (`userId === req.userId`) | Đồng bộ company, location, followers, pinned repos và activity vào `profiles` |
| `POST` | `/api/github/webhook` | `x-hub-signature-256` (HMAC-SHA256) | Nhận sự kiện `ping`, `push`, `star`, `watch` từ GitHub |
| `POST` | `/api/ai/summarize` | Công khai | Tóm tắt nội dung README/dự án tiếng Việt (`gemini` hoặc `extractive-fallback`) |
| `POST` | `/api/ai/suggest-tags` | Công khai | Gợi ý 3–5 tag kỹ thuật từ tiêu đề & nội dung (`gemini` hoặc `keyword-fallback`) |
| `POST` | `/api/ai/assist-doc` | Công khai | Tạo dàn ý Markdown kỹ thuật 4 phần (`gemini` hoặc `template-fallback`) |
