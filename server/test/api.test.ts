import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { once } from "node:events";
import { after, before, test, type TestContext } from "node:test";
import { app } from "../src/app.js";

const localFetch = globalThis.fetch;
let server: ReturnType<typeof app.listen>;
let origin: string;

before(async () => {
  server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  origin = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  if (server) await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

function useEnvironment(t: TestContext, name: string, value?: string) {
  const before = process.env[name];
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
  t.after(() => {
    if (before === undefined) delete process.env[name];
    else process.env[name] = before;
  });
}

function post(path: string, body: unknown) {
  return localFetch(`${origin}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(5_000),
  });
}

test("health endpoint returns a JSON status", async () => {
  const response = await localFetch(`${origin}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: "ok" });
});

test("repository refresh and profile synchronization require a session", async () => {
  for (const path of ["/api/repos/test-id/refresh", "/api/github/sync-profile"]) {
    const response = await post(path, {});
    assert.equal(response.status, 401);
    assert.deepEqual(await response.json(), { error: "Missing bearer token" });
  }
});

test("GitHub repository lookup requires a repository URL", async () => {
  const response = await post("/api/repos/lookup", {});
  assert.equal(response.status, 400);
  assert.deepEqual(await response.json(), { error: "repoUrl is required" });
});

test("GitHub accepts signed pings on both supported webhook URLs", async (t) => {
  const secret = "local-test-webhook-secret";
  useEnvironment(t, "GITHUB_WEBHOOK_SECRET", secret);
  const body = '{ "zen": "Keep tests reproducible" }';
  const signature = createHmac("sha256", secret).update(body).digest("hex");
  for (const path of ["/api/github/webhook", "/api/github/webhook/"]) {
    const response = await localFetch(`${origin}${path}`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-github-event": "ping", "x-hub-signature-256": `sha256=${signature}` },
      body,
    });
    assert.equal(response.status, 200, path);
    assert.deepEqual(await response.json(), { message: "pong", zen: "Keep tests reproducible" });
  }
});

const summaryInput = {
  title: "TypeScript dashboard",
  content: "Displays daily statistics from a PostgreSQL database.\nUses React to render a search interface.",
};

test("AI endpoints validate required fields and JSON types", async () => {
  const invalidRequests: [string, unknown][] = [
    ["/summarize", { content: " " }],
    ["/summarize", { content: 12 }],
    ["/suggest-tags", { title: "", body: [] }],
    ["/assist-doc", { title: null }],
  ];
  for (const [path, body] of invalidRequests) {
    const response = await post(`/api/ai${path}`, body);
    assert.equal(response.status, 400, path);
    assert.equal(typeof (await response.json()).error, "string");
  }
});

test("all three AI endpoints return usable results without a provider key", async (t) => {
  useEnvironment(t, "GEMINI_API_KEY");

  const summary = await post("/api/ai/summarize", summaryInput);
  assert.equal(summary.status, 200);
  const summaryData = await summary.json();
  assert.equal(summaryData.source, "extractive-fallback");
  assert.match(summaryData.summary, /PostgreSQL database/);

  const tags = await post("/api/ai/suggest-tags", { title: "React, TypeScript and PostgreSQL" });
  assert.equal(tags.status, 200);
  const tagsData = await tags.json();
  assert.equal(tagsData.source, "keyword-fallback");
  assert.deepEqual(tagsData.tags, ["react", "typescript", "postgresql"]);

  const outline = await post("/api/ai/assist-doc", { title: "React dashboard" });
  assert.equal(outline.status, 200);
  const outlineData = await outline.json();
  assert.equal(outlineData.source, "template-fallback");
  assert.match(outlineData.markdown, /## Giới thiệu/);
  assert.match(outlineData.markdown, /React dashboard/);
});

test("Gemini requests use the configured model and label a generated summary", async (t) => {
  useEnvironment(t, "GEMINI_API_KEY", "local-test-gemini-key");
  useEnvironment(t, "GEMINI_MODEL", "gemini-test-model");
  const fetchMock = t.mock.method(globalThis, "fetch", async () => Response.json({
    candidates: [{ content: { parts: [
      { thought: true, text: "Internal notes" },
      { text: "Ứng dụng hiển thị thống kê.\n- React\n- PostgreSQL" },
    ] } }],
  }));

  const response = await post("/api/ai/summarize", summaryInput);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    summary: "Ứng dụng hiển thị thống kê.",
    highlights: ["React", "PostgreSQL"],
    source: "gemini",
  });
  assert.equal(fetchMock.mock.callCount(), 1);
  const [url, options] = fetchMock.mock.calls[0].arguments as unknown as [string, RequestInit];
  assert.match(url, /\/gemini-test-model:generateContent$/);
  assert.equal(new Headers(options.headers).get("x-goog-api-key"), "local-test-gemini-key");
  assert.ok(options.signal);
});

test("provider errors return fallback data", async (t) => {
  useEnvironment(t, "GEMINI_API_KEY", "local-test-gemini-key");
  t.mock.method(globalThis, "fetch", async () => new Response(null, { status: 503 }));
  const response = await post("/api/ai/summarize", summaryInput);
  assert.equal(response.status, 200);
  assert.equal((await response.json()).source, "extractive-fallback");
});

test("the default Gemini model uses minimal thinking and incomplete generations fall back", async (t) => {
  useEnvironment(t, "GEMINI_API_KEY", "local-test-gemini-key");
  useEnvironment(t, "GEMINI_MODEL");
  const fetchMock = t.mock.method(globalThis, "fetch", async () => Response.json({
    candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [{ text: "An incomplete summary" }] } }],
  }));
  const response = await post("/api/ai/summarize", summaryInput);
  assert.equal(response.status, 200);
  const output = await response.json();
  assert.equal(output.source, "extractive-fallback");
  assert.doesNotMatch(output.summary, /incomplete summary/);
  const [url, options] = fetchMock.mock.calls[0].arguments as unknown as [string, RequestInit];
  const request = JSON.parse(options.body as string);
  assert.match(url, /\/gemini-3\.6-flash:generateContent$/);
  assert.deepEqual(request.generationConfig.thinkingConfig, { thinkingLevel: "MINIMAL" });
  assert.equal(request.generationConfig.maxOutputTokens, 2048);
});

test("a summary that adds a technology absent from the README falls back to source text", async (t) => {
  useEnvironment(t, "GEMINI_API_KEY", "local-test-gemini-key");
  t.mock.method(globalThis, "fetch", async () => Response.json({
    candidates: [{ finishReason: "STOP", content: { parts: [
      { text: "Uses React and PostgreSQL to render analytics.\n- The API runs on TypeScript." },
    ] } }],
  }));

  const response = await post("/api/ai/summarize", {
    lang: "en",
    title: "Analytics dashboard",
    content: "Displays daily statistics from a PostgreSQL database.\nUses React to render a search interface.",
  });
  assert.equal(response.status, 200);
  const output = await response.json();
  assert.equal(output.source, "extractive-fallback");
  assert.match(output.summary, /PostgreSQL database/);
  assert.doesNotMatch([output.summary, ...output.highlights].join(" "), /TypeScript/i);
});

test("a provider outline with missing or fenced sections falls back to the full template", async (t) => {
  useEnvironment(t, "GEMINI_API_KEY", "local-test-gemini-key");
  t.mock.method(globalThis, "fetch", async () => Response.json({
    candidates: [{ finishReason: "STOP", content: { parts: [
      { text: "## Introduction\n\nThe dashboard displays metrics.\n\n```md\n## Architecture & Implementation\n## Code Example\n## Conclusion\n```" },
    ] } }],
  }));

  const response = await post("/api/ai/assist-doc", { title: "Analytics dashboard", lang: "en" });
  assert.equal(response.status, 200);
  const output = await response.json();
  assert.equal(output.source, "template-fallback");
  assert.match(output.markdown, /^## Code Example$/m);
  assert.match(output.markdown, /^## Conclusion$/m);
});

test("a complete localized outline retains the provider source", async (t) => {
  useEnvironment(t, "GEMINI_API_KEY", "local-test-gemini-key");
  const markdown = [
    "## Giới thiệu", "Mục tiêu của bảng điều khiển.",
    "## Kiến trúc & Cách triển khai", "Tách phần đọc và hiển thị.",
    "## Ví dụ minh họa", "```js\n// A code example\n```",
    "## Kết luận", "Tổng hợp các bước.",
  ].join("\n\n");
  t.mock.method(globalThis, "fetch", async () => Response.json({
    candidates: [{ finishReason: "STOP", content: { parts: [{ text: markdown }] } }],
  }));

  const response = await post("/api/ai/assist-doc", { title: "Bảng điều khiển", lang: "vi" });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { markdown, source: "gemini" });
});

test("AI uses fallback when this server's Gemini budget is exhausted and recovers after reset", async (t) => {
  useEnvironment(t, "GEMINI_API_KEY", "local-test-gemini-key");
  let now = Date.now() + 120_000;
  t.mock.method(Date, "now", () => now);
  const provider = t.mock.method(globalThis, "fetch", async () => Response.json({
    candidates: [{ finishReason: "STOP", content: { parts: [{ text: "Reads PostgreSQL statistics." }] } }],
  }));

  for (let attempt = 0; attempt < 30; attempt += 1) {
    const response = await post("/api/ai/summarize", summaryInput);
    assert.equal((await response.json()).source, "gemini");
  }
  const overBudget = await post("/api/ai/summarize", summaryInput);
  assert.equal((await overBudget.json()).source, "extractive-fallback");
  assert.equal(provider.mock.callCount(), 30);

  now += 60_000;
  const recovered = await post("/api/ai/summarize", summaryInput);
  assert.equal((await recovered.json()).source, "gemini");
  assert.equal(provider.mock.callCount(), 31);
});

test("sitemap excludes draft content items and renders valid XML", async (t) => {
  const seenUrls: string[] = [];
  t.mock.method(globalThis, "fetch", async (input: string | URL | Request, init?: RequestInit) => {
    const rawUrl = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    if (rawUrl.startsWith(origin)) return localFetch(input, init);
    seenUrls.push(rawUrl);
    if (rawUrl.includes("/rest/v1/content_items")) {
      return Response.json([{ id: "post-1", kind: "post", updated_at: "2026-12-08T00:00:00Z" }]);
    }
    if (rawUrl.includes("/rest/v1/profiles")) {
      return Response.json([{ username: "alice", created_at: "2026-12-01T00:00:00Z" }]);
    }
    return Response.json([]);
  });

  const response = await localFetch(`${origin}/sitemap.xml`);
  assert.equal(response.status, 200);
  const xml = await response.text();
  assert.match(xml, /\/blog\/post-1<\/loc>/);
  assert.match(xml, /\/u\/alice<\/loc>/);
  const contentQuery = seenUrls.find((u) => u.includes("/rest/v1/content_items"));
  assert.ok(contentQuery, "expected a Supabase query for content_items");
  assert.equal(new URL(contentQuery).searchParams.get("is_draft"), "eq.false");
});
