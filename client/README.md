# DevNest Web Client

The React and Vite workspace contains the feed, publishing forms, search, profiles, and moderation UI. Start with the [repository setup guide](../README.md#quick-start) to install dependencies and configure Supabase and the Express API.

## Workspace commands

Run these commands from the repository root.

| Command | Purpose |
| --- | --- |
| `npm run dev -w client` | Start the frontend on port 5173 by default |
| `npm run dev` | Start the frontend and Express API together |
| `npm run build -w client` | Type-check and build the frontend into `client/dist/` |
| `npm run preview -w client` | Preview the built frontend locally |
| `npm run lint -w client` | Run Oxlint on the frontend |

## Source layout

| Path | Purpose |
| --- | --- |
| [`src/App.tsx`](./src/App.tsx) | Application routes |
| [`src/pages/`](./src/pages/) | Route-level screens |
| [`src/components/`](./src/components/) | Shared UI and content interactions |
| [`src/hooks/`](./src/hooks/) | Session, account status, and theme hooks |
| [`src/lib/`](./src/lib/) | Supabase queries, file uploads, and Express API requests |
