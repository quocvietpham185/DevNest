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
  <a href="#demo-walkthrough">Demo walkthrough</a> ·
  <a href="./docs/ARCHITECTURE.md">System design</a> ·
  <a href="./docs/AI_USAGE.md">AI usage &amp; evidence</a>
</p>

---

## Overview

Developers often share write-ups, questions, projects, and useful repositories in different places. DevNest brings those four types of content into a single searchable feed. Tags connect related work, and each content type has its own publishing form and detail page. The interface supports **English (default) and Vietnamese (`EN | VI`)** with Light, Dark, and System themes.

## App screenshots

These screenshots show the redesigned minimalist editorial UI of DevNest running locally (`EN` default with instant `EN | VI` switching and Light/Dark themes). Click an image to view it at full size.

### Community feed (Light mode · English default)

[![DevNest editorial bento home feed with community overview metrics, content filters, and quick actions](./docs/readme/screenshots/feed.png)](./docs/readme/screenshots/feed.png)

| Dark mode | Vietnamese (`EN \| VI`) localization |
| --- | --- |
| [![DevNest home feed in warm monochrome dark mode](./docs/readme/screenshots/feed-dark.png)](./docs/readme/screenshots/feed-dark.png) | [![DevNest home feed switched to Vietnamese language](./docs/readme/screenshots/feed-vi.png)](./docs/readme/screenshots/feed-vi.png) |

| GitHub repository catalog | Repository detail, AI summary &amp; README |
| --- | --- |
| [![Featured GitHub repository catalog with weekly trending link, domain filters, language and star filters](./docs/readme/screenshots/repos.png)](./docs/readme/screenshots/repos.png) | [![Repository detail view with GitHub metadata sync, AI summary, and rendered README](./docs/readme/screenshots/repo-readme.png)](./docs/readme/screenshots/repo-readme.png) |

| Developer Q&amp;A | Find collaborators &amp; micro-tasks |
| --- | --- |
| [![Developer Q&amp;A and discussions view with needs-help tab and sorting](./docs/readme/screenshots/qa.png)](./docs/readme/screenshots/qa.png) | [![Collaborations view for recruiting projects and micro-tasks](./docs/readme/screenshots/collaborations.png)](./docs/readme/screenshots/collaborations.png) |

## Features

| Feature | What you can do |
| --- | --- |
| ✍️ **Technical blog** | Write Markdown posts, save drafts, and publish articles with syntax-highlighted code blocks. Configure Supabase Storage to upload images from the editor. |
| 🚀 **Project showcase** | Describe a project, set its status, and link to its source code and live demo. |
| 💬 **Developer Q&A** | Ask a tagged question, reply in the discussion, and accept an answer as the question author. |
| 📦 **Repository sharing** | Share a public GitHub repository, preview its README, and view cached metadata. |
| 🧭 **Discovery and engagement** | Browse the feed, filter by content type, tag, or followed topics, run PostgreSQL full-text search, comment, like, bookmark, toggle dark mode, and follow people or tags. |
| ✨ **AI developer assistant** | Summarize GitHub READMEs, suggest technical tags, and generate Markdown outlines via Gemini API with deterministic local fallbacks. See [AI usage &amp; evidence](./docs/AI_USAGE.md). |
| 🛡️ **Accounts and moderation** | Sign in with email and password or GitHub OAuth, manage your profile, and report content. Admins can review reports, remove content, and manage accounts. |

## Architecture

```mermaid
flowchart LR
    Client["React client"] -->|Auth, content and uploads| Supabase["Supabase Auth, Postgres and Storage"]
    Client -->|Repository, profile and AI requests| API["Express API"]
    API -->|Cache and profile updates| Supabase
    API -->|Octokit| GitHub["GitHub API"]
    API -->|Summarization, tags & outlines| Gemini["Google Gemini API"]
```

- **Frontend** uses React, Vite, TypeScript, Tailwind CSS, and React Router. It reads and writes community data through Supabase.
- **Backend** uses Express, TypeScript, and Octokit for GitHub lookups, repository refreshes, profile synchronization, webhook handling, and Gemini AI endpoints. API keys and secrets stay on the server.
- **Database** uses a shared `content_items` table for feed entries and links each item to a type-specific record. PostgreSQL full-text search uses a GIN index on the shared table. Row-level security governs access to community data.

| Path | Purpose |
| --- | --- |
| [`client/`](./client/) | Pages, UI components, and browser-side data access |
| [`server/`](./server/) | HTTP API, GitHub integration, AI routes, unit tests, and AI evaluation |
| [`supabase/schema.sql`](./supabase/schema.sql) | Database schema for a new Supabase project |
| [`supabase/migrations/`](./supabase/migrations/) | SQL upgrades for existing databases |
| [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) | Full ERD, sequence diagrams, RLS design, and REST API specification |
| [`docs/AI_USAGE.md`](./docs/AI_USAGE.md) | Prompt engineering log, AI critique/verification record, and team roles |

## Quick start

You'll need **Node.js 22.12 or later**, npm, and a Supabase project. Run the commands below from the repository root.

### 1. Install dependencies

```sh
npm ci
```

### 2. Set up Supabase

1. In the SQL Editor of a new Supabase project, run [`supabase/schema.sql`](./supabase/schema.sql). For a database already initialized with an older DevNest schema, use the [November 15 catch-up migration](./supabase/migrations/2026_11_15_security_fixes.sql).
   For an existing database, also apply the [notifications migration](./supabase/migrations/20261210000000_notifications.sql) to enable the inbox. Notifications start with new activity after the migration.
   Apply the [project tasks migration](./supabase/migrations/20261211000000_project_tasks.sql) to enable beginner tasks for existing databases.
   Apply the [community challenges migration](./supabase/migrations/20261211010000_challenges.sql) to let admins host challenges and members submit projects.
   Apply the [Community Pulse migration](./supabase/migrations/20261211020000_community_pulse.sql) to enable the public activity dashboard.
   Apply the [weekly repo rankings migration](./supabase/migrations/20261211030000_weekly_trending_repos.sql) to enable trending repositories.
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
| `server/.env` | `GEMINI_API_KEY` | Optional Google Gemini API key for live AI summaries, tag suggestions, and outlines (falls back cleanly when unset) |
| `server/.env` | `GEMINI_MODEL` | Optional Gemini model override (defaults to `gemini-3.6-flash`) |

Keep the service-role key, GitHub token, webhook secret, and Gemini key in `server/.env`.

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
| `npm test` | Express HTTP API unit & integration tests (`server/test/api.test.ts`) |
| `npm run eval:ai` | Reproducible local evaluation of AI endpoints (add `-- --live` to evaluate with `GEMINI_API_KEY`) |
| `npm run test:e2e` | Playwright browser end-to-end tests (`e2e/local-demo.spec.ts`) |

For your first browser test run, install Chromium with `npx playwright install chromium` after `npm ci`. Playwright starts its own local app and API servers and uses test data, so this check can run without a Supabase project or Gemini API key.

## Team & documentation

| Member (GitHub) | Primary ownership |
| --- | --- |
| **Phạm Quốc Việt** (`quocvietpham185`) | Frontend UI/UX, feed/search/onboarding/dark mode, moderation & admin dashboard, architecture & AI docs |
| **Nguyễn Quốc Viễn** (`quocvien0123`) | Backend Express API, Supabase schema & RLS security, Phase 2 GitHub sync/webhooks, Gemini live eval & CI/E2E |

**AI development support.**
- **Antigravity** assisted with the minimalist editorial UI/UX redesign, motion and layout refinements, full `EN | VI` internationalization across the client and AI/GitHub endpoints, Playwright E2E updates, and refreshed documentation screenshots.
- **OpenAI Codex** assisted with GitHub Actions, Playwright tests, live Gemini evaluation, and fixes to repository sharing and README rendering.

For detailed system design, AI prompt engineering logs, and product specs, see [System Architecture](./docs/ARCHITECTURE.md), [AI Usage & Evidence](./docs/AI_USAGE.md), the [Product Requirements Document](./PRD.md), and the [Feature Roadmap](./FEATURES.md).
