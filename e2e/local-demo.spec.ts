import { expect, test, type Page } from "@playwright/test";

const repoId = "37429671-2125-4e91-bcf1-47d2cbdda231";
const repo = {
  id: repoId,
  author_id: "60a91e24-a0ca-4ea2-9497-940da93b70f4",
  kind: "repo",
  title: "DevNest demo toolkit",
  created_at: "2026-01-01T00:00:00Z",
  profiles: null,
  content_tags: [],
  posts: null,
  projects: null,
  questions: null,
  comments: [],
  repos: {
    description: "A set of examples for local DevNest development.",
    owner: "example",
    name: "devnest-toolkit",
    github_url: "https://github.com/example/devnest-toolkit",
  },
};

const readme = [
  "# DevNest toolkit",
  "The toolkit includes examples for a local DevNest installation.",
  "The examples exercise repository discovery and Markdown rendering.",
].join("\n");

async function openRepository(page: Page) {
  await page.goto("/search?q=toolkit");
  await page.getByRole("link", { name: `${repo.repos.owner}/${repo.repos.name}` }).click();
  await expect(page).toHaveURL(new RegExp(`/repos/${repoId}$`));
  await page.getByRole("button", { name: /Read README in app/i }).click();
  await expect(page.getByRole("heading", { name: "DevNest toolkit" })).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.route("http://127.0.0.1:4190/rest/v1/**", async (route) => {
    const url = new URL(route.request().url());
    const isContent = url.pathname.endsWith("/content_items");
    const isDetail = url.searchParams.get("id") === `eq.${repo.id}`;
    const filter = url.searchParams.get("or") ?? url.searchParams.get("title");
    const matchesSearch = !filter || filter.toLowerCase().includes("toolkit");
    await route.fulfill({ json: isContent && matchesSearch ? (isDetail ? repo : [repo]) : [] });
  });
  await page.route("http://127.0.0.1:4180/api/repos/readme?**", (route) =>
    route.fulfill({ json: { name: "README.md", content: readme, size: Buffer.byteLength(readme) } }),
  );
});

test("search opens a repository and summarizes its README through the real local API", async ({ page }) => {
  await openRepository(page);
  const response = page.waitForResponse((reply) => reply.url().endsWith("/api/ai/summarize"));
  await page.getByRole("button", { name: /Summarize with AI/i }).click();

  const summary = await response;
  expect(summary.status()).toBe(200);
  expect(await summary.json()).toMatchObject({ source: "extractive-fallback" });
  await expect(page.getByText("README Excerpt Summary")).toBeVisible();
  await expect(page.getByText(readme.split("\n")[1], { exact: false })).toHaveCount(2);
});

test("README HTML renders with repository-relative assets and safe markup", async ({ page }) => {
  const htmlReadme = [
    '<p align="center"><img src="./logo.svg" width="64" alt="DevNest logo"></p>',
    '<h1 align="center" style="color: red">DevNest toolkit</h1>',
    '<p><a href="/client/">Frontend source</a></p>',
    '<iframe title="Embedded preview"></iframe>',
    "",
    "[Setup guide](./setup.md)",
  ].join("\n");
  await page.route("http://127.0.0.1:4180/api/repos/readme?**", (route) =>
    route.fulfill({
      json: {
        name: "README.md",
        content: htmlReadme,
        size: Buffer.byteLength(htmlReadme),
        path: "docs/README.md",
        htmlUrl: "https://github.com/example/devnest-toolkit/blob/main/docs/README.md",
        downloadUrl: "https://raw.githubusercontent.com/example/devnest-toolkit/main/docs/README.md",
      },
    }),
  );
  const logoUrl = "https://raw.githubusercontent.com/example/devnest-toolkit/main/docs/logo.svg";
  await page.route(logoUrl, (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><circle cx="32" cy="32" r="20"/></svg>',
    }),
  );

  await openRepository(page);
  const heading = page.getByRole("heading", { name: "DevNest toolkit" });
  await expect(heading).toHaveAttribute("align", "center");
  expect(await heading.getAttribute("style")).toBeNull();
  await expect(page.getByRole("img", { name: "DevNest logo" })).toHaveAttribute("src", logoUrl);
  await expect(page.getByRole("link", { name: "Frontend source" })).toHaveAttribute(
    "href",
    "https://github.com/example/devnest-toolkit/tree/main/client/",
  );
  await expect(page.getByRole("link", { name: "Setup guide" })).toHaveAttribute(
    "href",
    "https://github.com/example/devnest-toolkit/blob/main/docs/setup.md",
  );
  await expect(page.locator("iframe")).toHaveCount(0);
});

test("the repository page displays a summary error and supports retry", async ({ page }) => {
  await openRepository(page);
  await page.route(
    "**/api/ai/summarize",
    (route) => route.fulfill({ status: 503, json: { error: "Summary temporarily unavailable." } }),
    { times: 1 },
  );
  const summarize = page.getByRole("button", { name: /Summarize with AI/i });
  await summarize.click();
  await expect(page.getByText("Summary temporarily unavailable.")).toBeVisible();
  await summarize.click();
  await expect(page.getByText("README Excerpt Summary")).toBeVisible();
  await expect(page.getByText("Summary temporarily unavailable.")).toHaveCount(0);
});

test("guest routes are gated and dark mode persists on reload", async ({ page }) => {
  await page.goto("/blog/new");
  await expect(page.getByText("Please sign in to write an article.")).toBeVisible();
  await page.goto("/admin");
  await expect(page.getByText("Please sign in.", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Switch to Dark theme" }).click();
  await expect(page.locator("html")).toHaveClass("dark");
  await page.reload();
  await expect(page.locator("html")).toHaveClass("dark");
});
