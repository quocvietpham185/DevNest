<p align="center">
  <img src="./docs/readme/devnest.svg" width="64" height="64" alt="">
</p>

<h1 align="center">DevNest</h1>

<p align="center"><strong>A developer community for sharing what you build and learning from others.</strong></p>

<p align="center">
  <a href="./client/"><img src="./docs/readme/frontend.svg" width="122" height="32" alt="Frontend · React and Vite"></a>
  <a href="./server/"><img src="./docs/readme/backend.svg" width="143" height="32" alt="Backend · Node.js and Express"></a>
  <a href="./supabase/"><img src="./docs/readme/database.svg" width="108" height="32" alt="Database and authentication · Supabase"></a>
  <a href="./server/src/routes/github.ts"><img src="./docs/readme/github.svg" width="113" height="32" alt="Integration · GitHub API"></a>
</p>

<p align="center">
  <a href="#app-screenshots">App screenshots</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#features">Features</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#demo-walkthrough">Demo walkthrough</a>
</p>

---

## Overview

Developers often share write-ups, questions, projects, and useful repositories in different places. DevNest brings those four types of content into a single searchable feed. Tags connect related work, and each content type has its own publishing form and detail page. The app interface is primarily in Vietnamese.

## App screenshots

These screenshots show DevNest running locally with sample posts, projects, and discussions. Click an image to view it at full size.

### Community feed

[![DevNest home feed with a technical post, a project, a resolved question, and a shared repository](./docs/readme/screenshots/feed.png)](./docs/readme/screenshots/feed.png)

| Markdown editor | Developer Q&A |
| --- | --- |
| [![Markdown editor with a side-by-side preview and draft and publish controls](./docs/readme/screenshots/editor.png)](./docs/readme/screenshots/editor.png) | [![A resolved React question with two replies and an accepted answer](./docs/readme/screenshots/qa.png)](./docs/readme/screenshots/qa.png) |

| Project showcase | GitHub repository preview |
| --- | --- |
| [![StudyFlow project detail with its status, tags, and community feedback](./docs/readme/screenshots/project.png)](./docs/readme/screenshots/project.png) | [![DevNest repository detail showing a Gemini summary and the rendered GitHub README](./docs/readme/screenshots/repo-readme.png)](./docs/readme/screenshots/repo-readme.png) |

## Features

| Feature | What you can do |
| --- | --- |
| ✍️ **Technical blog** | Write Markdown posts, save drafts, and publish articles with syntax-highlighted code blocks. Configure Supabase Storage to upload images from the editor. |
| 🚀 **Project showcase** | Describe a project, set its status, and link to its source code and live demo. |
| 💬 **Developer Q&A** | Ask a tagged question, reply in the discussion, and accept an answer as the question author. |
| 📦 **Repository sharing** | Share a public GitHub repository, preview its README, and view cached metadata. |
| 🧭 **Discovery and engagement** | Browse the feed, filter by tag, search across content types, comment, like, bookmark, and follow people or tags. |
| 🛡️ **Accounts and moderation** | Sign in with email and password or GitHub OAuth, manage your profile, and report content. Admins can review reports, remove content, and manage accounts. |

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

## Quick start

You'll need **Node.js 22.12 or later**, npm, and a Supabase project. Run the commands below from the repository root.

### 1. Install dependencies

```sh
npm ci
```

### 2. Set up Supabase

1. In the SQL Editor of a new Supabase project, run [`supabase/schema.sql`](./supabase/schema.sql). For a database already initialized with an older DevNest schema, use the [November 15 catch-up migration](./supabase/migrations/2026_11_15_security_fixes.sql).
2. Enable the Email provider for password-based sign-in. For local development, set the Auth **Site URL** to `http://localhost:5173`. [Supabase redirect URL guide](https://supabase.com/docs/guides/auth/redirect-urls)
3. To enable GitHub sign-in, register a GitHub OAuth app with the callback URL shown in Supabase's GitHub provider settings. Enter the OAuth app's client ID and secret in Supabase. [Supabase GitHub sign-in guide](https://supabase.com/docs/guides/auth/social-sign-in/auth-github)
4. To enable editor image uploads, create a public Storage bucket named `post-images`. Configure `INSERT`, `SELECT`, and `UPDATE` policies on `storage.objects` for authenticated users, scoped to that bucket and each user's own directory (`<user-id>/`). The editor uses upsert and embeds the public image URL. [Supabase Storage access control](https://supabase.com/docs/guides/storage/security/access-control)

### 3. Configure environment variables

Copy [`client/.env.example`](./client/.env.example) to `client/.env.local` and [`server/.env.example`](./server/.env.example) to `server/.env`. Use the same Supabase project on both sides.

| File | Variable | Value |
| --- | --- | --- |
| `client/.env.local` | `VITE_SUPABASE_URL` | Supabase project URL |
| `client/.env.local` | `VITE_SUPABASE_ANON_KEY` | Supabase public anon key |
| `client/.env.local` | `VITE_API_BASE_URL` | Defaults to `http://localhost:4000` |
| `server/.env` | `SUPABASE_URL` | Supabase project URL |
| `server/.env` | `SUPABASE_SERVICE_ROLE_KEY` | Server-only key for repository refreshes and GitHub profile updates |
| `server/.env` | `CLIENT_ORIGIN` | Defaults to `http://localhost:5173`. Match the browser origin if you change the frontend port. |
| `server/.env` | `SERVER_PORT` | Defaults to `4000` |
| `server/.env` | `GITHUB_TOKEN` | Optional token for authenticated GitHub API requests |
| `server/.env` | `GITHUB_WEBHOOK_SECRET` | Required when receiving GitHub webhooks at `POST /api/github/webhook` |

Keep the service-role key, GitHub token, and webhook secret in `server/.env`.

### 4. Run the app

```sh
npm run dev
```

Open [DevNest](http://localhost:5173). The [API health endpoint](http://localhost:4000/api/health) should return `{"status":"ok"}` once Express is listening.

## Demo walkthrough

1. **Publish and discover.** Sign in, create a tagged Markdown post at `/blog/new`, and save it as a draft. In a signed-out browser, check that the draft stays out of the feed. As the author, edit and publish it from the post detail page, then find it by tag or through `/search`.
2. **Showcase a project.** Go to `/projects/new`, add a title, project status, and repository or demo links, then open the published detail page.
3. **Ask and answer.** Create a question at `/questions/new`. Reply from a second account, then return to the question author's account and accept the answer.
4. **Share a repository.** Go to `/share-repo`, look up a public GitHub URL, and publish the result. Open its detail page from `/repos` and inspect the metadata and README.
5. **Review a report.** Report a demo item as a member, then sign in as an admin and review it at `/admin`.

<details>
<summary>Set up the first admin for the moderation demo</summary>

Register a demo account, then run the following in the Supabase SQL Editor using the account's DevNest username.

```sql
update public.profiles
set role = 'admin'
where username = '<your-devnest-username>';
```

</details>

## Development checks

| Command | What it runs |
| --- | --- |
| `npm run dev` | Express and Vite development servers |
| `npm run build` | TypeScript compilation and production builds for both workspaces |
| `npm run lint` | Client lint checks with Oxlint |

For project background and future scope, see the [Product Requirements Document](./PRD.md) and [Feature Roadmap](./FEATURES.md).
