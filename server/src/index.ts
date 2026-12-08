import "dotenv/config";
import { app } from "./app.js";
import { refreshAllSharedRepos } from "./routes/repos.js";

const port = process.env.SERVER_PORT ? Number(process.env.SERVER_PORT) : 4000;

// Phase 2: Periodic background metadata refresh (every 30 minutes)
setInterval(() => {
  console.log("[Phase 2 Background Job] Refreshing repo metadata...");
  refreshAllSharedRepos().catch((err) => console.error("Background repo refresh failed:", err));
}, 30 * 60 * 1000);

app.listen(port, () => {
  console.log(`DevNest API listening on http://localhost:${port}`);
});
