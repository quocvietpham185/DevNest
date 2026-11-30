import { expect, test, type Page } from "@playwright/test";

const userId = "60a91e24-a0ca-4ea2-9497-940da93b70f4";
const repoId = "37429671-2125-4e91-bcf1-47d2cbdda232";
const repository = "https://github.com/vitejs/vite";
const supabase = "http://127.0.0.1:4190";

async function signIn(page: Page, options: { duplicate?: boolean } = {}) {
  await page.addInitScript((id) => localStorage.setItem(`devnest_onboarded_${id}`, "true"), userId);
  await page.route(`${supabase}/auth/v1/token?**`, (route) => route.fulfill({
    json: {
      access_token: "fixture-access-token",
      refresh_token: "fixture-refresh-token",
      expires_in: 3600,
      token_type: "bearer",
      user: { id: userId, email: "member@example.test", user_metadata: { user_name: "member" } },
    },
  }));
  await page.route(`${supabase}/rest/v1/**`, (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname.endsWith("/profiles")) return route.fulfill({ json: { role: "user", is_banned: false } });
    if (request.method() === "DELETE") return route.fulfill({ status: 204 });
    if (request.method() === "POST" && url.pathname.endsWith("/content_items")) {
      return route.fulfill({ status: 201, json: { id: repoId } });
    }
    if (request.method() === "POST" && url.pathname.endsWith("/repos")) {
      return options.duplicate
        ? route.fulfill({ status: 409, json: { code: "23505", message: "Duplicate repository" } })
        : route.fulfill({ status: 201 });
    }
    if (url.pathname.endsWith("/content_items") && url.searchParams.has("id")) {
      return route.fulfill({
        json: {
          id: repoId, author_id: userId, kind: "repo", title: "vitejs/vite", created_at: "2026-01-01T00:00:00Z",
          repos: { owner: "vitejs", name: "vite", github_url: repository },
        },
      });
    }
    return route.fulfill({ json: [] });
  });
  await page.goto("/login");
  await page.getByPlaceholder("Email").fill("member@example.test");
  await page.getByPlaceholder("Mật khẩu").fill("fixture-password");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page.getByRole("button", { name: "+ Đăng", exact: true })).toBeVisible();
}

test("a signed-in user can share from the publish menu without a GitHub lookup", async ({ page }) => {
  await signIn(page);
  const publishMenu = page.getByRole("button", { name: "+ Đăng", exact: true });
  await publishMenu.press("Enter");
  const shareLink = page.getByRole("link", { name: "Chia sẻ repo", exact: true });
  await shareLink.focus();
  await shareLink.press("Enter");
  await expect(page.getByRole("heading", { name: "Chia sẻ repo" })).toBeVisible();
  const share = page.getByRole("button", { name: "Chia sẻ repo", exact: true });
  await expect(share).toBeEnabled();
  await page.getByRole("textbox", { name: "Link repo GitHub" }).fill("github.com/vitejs/vite.git/tree/main?from=demo");
  await page.getByRole("textbox", { name: "Ghi chú" }).fill("Một công cụ build frontend.");
  const writeRequest = page.waitForRequest((request) =>
    request.method() === "POST" && request.url() === `${supabase}/rest/v1/repos`,
  );
  await share.click();
  expect((await writeRequest).postDataJSON()).toMatchObject({ github_url: repository, owner: "vitejs", name: "vite" });
  await expect(page.getByRole("heading", { name: "vitejs/vite" })).toBeVisible();
});

test("a failed lookup leaves the form usable and a duplicate gets a clear message", async ({ page }) => {
  await signIn(page, { duplicate: true });
  await page.route("**/api/repos/lookup", (route) => route.fulfill({ status: 503, json: { error: "Unavailable" } }));
  await page.goto("/repos");
  await page.getByRole("link", { name: /^(?:\+\s*)?Chia sẻ repo$/i }).click();
  await page.getByRole("textbox", { name: "Link repo GitHub" }).fill("vitejs/vite");
  await page.getByRole("button", { name: "Lấy thông tin từ GitHub" }).click();
  await expect(page.getByRole("status")).toContainText("Bạn vẫn có thể chia sẻ");
  await page.getByRole("textbox", { name: "Ghi chú" }).fill("Ghi chú để giữ lại khi thao tác thất bại.");
  await page.getByRole("button", { name: "Chia sẻ repo", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("Repo này đã được chia sẻ trên DevNest.");
  await expect(page.getByRole("textbox", { name: "Ghi chú" })).toHaveValue("Ghi chú để giữ lại khi thao tác thất bại.");
});
