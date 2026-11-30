import { expect, test, type Page } from "@playwright/test";

const userId = "60a91e24-a0ca-4ea2-9497-940da93b70f4";
const postId = "37429671-2125-4e91-bcf1-47d2cbdda239";
const supabase = "http://127.0.0.1:4190";

async function signIn(page: Page, options: { failInsert?: boolean } = {}) {
  await page.addInitScript((id) => {
    localStorage.setItem(`devnest_onboarded_${id}`, "true");
  }, userId);

  await page.route(`${supabase}/auth/v1/token?**`, (route) =>
    route.fulfill({
      json: {
        access_token: "fixture-access-token",
        refresh_token: "fixture-refresh-token",
        expires_in: 3600,
        token_type: "bearer",
        user: { id: userId, email: "member@example.test", user_metadata: { user_name: "member" } },
      },
    }),
  );

  await page.route(`${supabase}/rest/v1/**`, (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname.endsWith("/profiles")) {
      return route.fulfill({ json: { username: "member", role: "user", is_banned: false } });
    }
    if (request.method() === "DELETE") return route.fulfill({ status: 204 });
    if (request.method() === "POST" && url.pathname.endsWith("/content_items")) {
      if (options.failInsert) {
        return route.fulfill({ status: 403, json: { message: "Account is banned from publishing" } });
      }
      return route.fulfill({ status: 201, json: { id: postId } });
    }
    if (request.method() === "POST" && url.pathname.endsWith("/posts")) {
      return route.fulfill({ status: 201 });
    }
    if (url.pathname.endsWith("/tags") && request.method() === "GET") {
      return route.fulfill({ json: { id: "tag-react" } });
    }
    if (request.method() === "POST" && url.pathname.endsWith("/content_tags")) {
      return route.fulfill({ status: 201 });
    }
    if (url.pathname.endsWith("/content_items") && url.searchParams.has("id")) {
      return route.fulfill({
        json: {
          id: postId,
          author_id: userId,
          kind: "post",
          title: "React with TypeScript guide",
          created_at: "2026-01-01T00:00:00Z",
          profiles: { id: userId, username: "member", avatar_url: null },
          content_tags: [{ tags: { name: "react" } }],
          posts: { body_markdown: "## Intro\n\nBody content", published: true },
          projects: null,
          repos: null,
          questions: null,
          comments: [],
        },
      });
    }
    return route.fulfill({ json: [] });
  });

  await page.goto("/login");
  await page.getByPlaceholder("Email").fill("member@example.test");
  await page.getByPlaceholder("Password").fill("fixture-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.getByRole("button", { name: "New", exact: true })).toBeVisible();
}

test("guest visitors are blocked from /blog/new", async ({ page }) => {
  await page.goto("/blog/new");
  await expect(page.getByText("Please sign in to write an article.")).toBeVisible();
});

test("a signed-in user can save a draft article", async ({ page }) => {
  await signIn(page);
  await page.goto("/blog/new");

  await page.getByPlaceholder("Article title...").fill("Draft PostgreSQL notes");
  await page.getByPlaceholder("Write your article in Markdown (or upload images)...").fill("Draft body content");

  const contentReq = page.waitForRequest(
    (req) => req.method() === "POST" && req.url().startsWith(`${supabase}/rest/v1/content_items`),
  );
  const postReq = page.waitForRequest(
    (req) => req.method() === "POST" && req.url().startsWith(`${supabase}/rest/v1/posts`),
  );

  await page.getByRole("button", { name: "Save draft", exact: true }).click();

  expect((await contentReq).postDataJSON()).toMatchObject({
    kind: "post",
    title: "Draft PostgreSQL notes",
    is_draft: true,
  });
  expect((await postReq).postDataJSON()).toMatchObject({
    published: false,
  });
  await expect(page).toHaveURL(new RegExp(`/blog/${postId}$`));
});

test("a signed-in user can suggest tags via AI and publish an article", async ({ page }) => {
  await signIn(page);
  await page.goto("/blog/new");

  await page.getByPlaceholder("Article title...").fill("React with TypeScript guide");
  await page.getByPlaceholder("Write your article in Markdown (or upload images)...").fill("Using PostgreSQL with React.");

  const aiResponse = page.waitForResponse((res) => res.url().endsWith("/api/ai/suggest-tags"));
  await page.getByRole("button", { name: "AI suggest tags", exact: true }).click();
  expect((await aiResponse).status()).toBe(200);
  await expect(page.getByPlaceholder("Tags, comma-separated (up to 5)")).toHaveValue(/react/);

  const postReq = page.waitForRequest(
    (req) => req.method() === "POST" && req.url().startsWith(`${supabase}/rest/v1/posts`),
  );
  await page.getByRole("button", { name: "Publish", exact: true }).click();
  expect((await postReq).postDataJSON()).toMatchObject({ published: true });
  await expect(page).toHaveURL(new RegExp(`/blog/${postId}$`));
});

test("article publish error is shown clearly to the user", async ({ page }) => {
  await signIn(page, { failInsert: true });
  await page.goto("/blog/new");

  await page.getByPlaceholder("Article title...").fill("Blocked article");
  await page.getByPlaceholder("Write your article in Markdown (or upload images)...").fill("Some body");
  await page.getByRole("button", { name: "Publish", exact: true }).click();

  await expect(page.getByText("Account is banned from publishing")).toBeVisible();
});
