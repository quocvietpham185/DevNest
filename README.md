<h1 align="center">DevNest</h1>

<p align="center"><strong>A developer community for sharing what you build and learning from others.</strong></p>

## Overview

Developers often share write-ups, questions, projects, and useful repositories in different places. DevNest brings those four types of content into a single searchable feed. Tags connect related work, and each content type has its own publishing form and detail page. The app interface is primarily in Vietnamese.

## Features

| Feature | What you can do |
| --- | --- |
| **Technical blog** | Write Markdown posts, save drafts, and publish articles with syntax-highlighted code blocks. Configure Supabase Storage to upload images from the editor. |
| **Project showcase** | Describe a project, set its status, and link to its source code and live demo. |
| **Developer Q&A** | Ask a tagged question, reply in the discussion, and accept an answer as the question author. |
| **Repository sharing** | Share a public GitHub repository, preview its README, and view cached metadata. |
| **Discovery and engagement** | Browse the feed, filter by tag, search across content types, comment, like, bookmark, and follow people or tags. |
| **Accounts and moderation** | Sign in with email and password or GitHub OAuth, manage your profile, and report content. Admins can review reports, remove content, and manage accounts. |

## Architecture

```mermaid
flowchart LR
    Client["React client"] -->|Auth, content and uploads| Supabase["Supabase Auth, Postgres and Storage"]
    Client -->|Repository and profile requests| API["Express API"]
    API -->|Cache and profile updates| Supabase
    API -->|Octokit| GitHub["GitHub API"]
```

- **Frontend** uses React, Vite, TypeScript, Tailwind CSS, and React Router. It reads and writes community data through Supabase.
- **Backend** uses Express, TypeScript, and Octokit for GitHub lookups, repository refreshes, profile synchronization, and webhook handling. GitHub API credentials stay on the server.
- **Database** uses a shared `content_items` table for feed entries and links each item to a type-specific record. PostgreSQL full-text search uses a GIN index on the shared table. Row-level security governs access to community data.

| Path | Purpose |
| --- | --- |
| [`client/`](./client/) | Pages, UI components, and browser-side data access |
| [`server/`](./server/) | HTTP API and GitHub integration |
| [`supabase/schema.sql`](./supabase/schema.sql) | Database schema for a new Supabase project |
| [`supabase/migrations/`](./supabase/migrations/) | SQL upgrades for existing databases |

## Bắt đầu

### 1. Cài dependency (workspaces — cài một lần ở root)

```bash
npm install
```

### 2. Tạo project Supabase

1. Tạo project mới tại [supabase.com](https://supabase.com).
2. Bật GitHub làm OAuth provider: **Authentication → Providers → GitHub**.
3. Áp schema: mở **SQL Editor**, dán nội dung [`supabase/schema.sql`](./supabase/schema.sql) và chạy — hoặc `npx supabase db push` nếu dùng Supabase CLI.
   - **Tạo admin đầu tiên**: đăng ký một tài khoản bình thường trên app, rồi chạy trong SQL Editor `update public.profiles set role = 'admin' where username = '<username của bạn>';`. Sau đó admin này cấp/gỡ quyền cho người khác ngay trong trang `/admin` → Người dùng. Cột `role` không thể tự sửa từ client (đã chặn bằng column-level grant).
   - **DB đã tạo từ schema cũ** (bất kỳ phiên bản nào trước 15/11/2026): chạy [`supabase/migrations/2026_11_15_security_fixes.sql`](./supabase/migrations/2026_11_15_security_fixes.sql) trong SQL Editor. File này chạy lại nhiều lần vẫn an toàn. Nó vá lỗ hổng RLS (user sửa được bài người khác, tự nâng quyền admin), bổ sung role/ban/reports/cột Phase 2, ẩn bài nháp, và thêm hàm `accept_answer`. Client hiện tại **cần** migration này (cột `content_items.is_draft`). Migration này đã bao gồm `ban_accounts.sql` và `phase2_github.sql`.
4. Copy `client/.env.example` → `client/.env.local`, điền `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY` từ **Project Settings → API**.
5. Copy `server/.env.example` → `server/.env`, rồi điền các biến sau:
   - `SUPABASE_URL` và `SUPABASE_SERVICE_ROLE_KEY` (**Project Settings → API**). Bắt buộc để server ghi được vào DB khi làm mới repo, đồng bộ GitHub profile, nhận webhook. Không bao giờ đưa key này vào client.
   - `GITHUB_TOKEN` (tuỳ chọn): personal access token để nâng rate limit từ 60 lên 5.000 request/giờ.
   - `GITHUB_WEBHOOK_SECRET`: secret cấu hình trên GitHub webhook. Thiếu biến này thì endpoint webhook trả 503.

### 3. Chạy dev server

```bash
npm run dev
```

Lệnh này chạy song song `server` (http://localhost:4000) và `client` (http://localhost:5173).
