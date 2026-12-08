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
  await page.getByRole("button", { name: /Đọc README/ }).click();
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
  await page.getByRole("button", { name: /Tóm tắt bằng AI/ }).click();

  const summary = await response;
  expect(summary.status()).toBe(200);
  expect(await summary.json()).toMatchObject({ source: "extractive-fallback" });
  await expect(page.getByText("Tóm tắt bằng trích đoạn README")).toBeVisible();
  await expect(page.getByText(readme.split("\n")[1], { exact: false })).toHaveCount(2);
});

test("the repository page displays a summary error and supports retry", async ({ page }) => {
  await openRepository(page);
  await page.route("**/api/ai/summarize", (route) =>
    route.fulfill({ status: 503, json: { error: "Tóm tắt tạm thời gián đoạn." } }), { times: 1 },
  );
  const summarize = page.getByRole("button", { name: /Tóm tắt bằng AI/ });
  await summarize.click();
  await expect(page.getByText("Tóm tắt tạm thời gián đoạn.")).toBeVisible();
  await summarize.click();
  await expect(page.getByText("Tóm tắt bằng trích đoạn README")).toBeVisible();
  await expect(page.getByText("Tóm tắt tạm thời gián đoạn.")).toHaveCount(0);
});

test("guest routes are gated and dark mode persists on reload", async ({ page }) => {
  await page.goto("/blog/new");
  await expect(page.getByText("Bạn cần đăng nhập để viết bài.")).toBeVisible();
  await page.goto("/admin");
  await expect(page.getByText("Bạn cần đăng nhập.", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Chuyển sang giao diện Tối" }).click();
  await expect(page.locator("html")).toHaveClass("dark");
  await page.reload();
  await expect(page.locator("html")).toHaveClass("dark");
});
