import { defineConfig, devices } from "@playwright/test";

const clientURL = "http://127.0.0.1:4178";
const apiURL = "http://127.0.0.1:4180";
const supabaseFixtureURL = "http://127.0.0.1:4190";

export default defineConfig({
  testDir: "./e2e",
  forbidOnly: Boolean(process.env.CI),
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: clientURL,
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: "npm run build -w client -- --outDir .playwright-dist && npm run preview -w client -- --outDir .playwright-dist --host 127.0.0.1 --port 4178 --strictPort",
      url: clientURL,
      timeout: 90_000,
      env: {
        VITE_API_BASE_URL: apiURL,
        VITE_SUPABASE_URL: supabaseFixtureURL,
        VITE_SUPABASE_ANON_KEY: "devnest-browser-test",
      },
    },
    {
      command: "npm run build -w server && npm run start -w server",
      url: `${apiURL}/api/health`,
      timeout: 90_000,
      env: {
        SERVER_PORT: "4180",
        CLIENT_ORIGIN: clientURL,
        SUPABASE_URL: supabaseFixtureURL,
        SUPABASE_ANON_KEY: "devnest-browser-test",
        SUPABASE_SERVICE_ROLE_KEY: "",
        GEMINI_API_KEY: "",
      },
    },
  ],
});
