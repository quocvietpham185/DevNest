import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { loadEnvFile } from "node:process";

const [mode, ...extra] = process.argv.slice(2);
if (extra.length || (mode && mode !== "--live")) {
  throw new Error("Usage: npm run eval:ai [-- --live]");
}
const live = mode === "--live";
if (live) {
  try {
    loadEnvFile();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
  }
  if (!process.env.GEMINI_API_KEY?.trim()) {
    throw new Error("Live evaluation requires GEMINI_API_KEY in the server environment.");
  }
} else {
  delete process.env.GEMINI_API_KEY;
}

const read = (path: string) => readFile(new URL(path, import.meta.url), "utf8");
const cases = [
  {
    label: "README DevNest",
    content: await read("../../README.md"),
    facts: [["developer", "lập trình viên"], ["question", "câu hỏi", "hỏi đáp"], ["project", "dự án"], ["repositor", "kho mã", "kho lưu trữ", "repo"]],
  },
  {
    label: "Sensor Dashboard",
    content: await read("./fixtures/sensor-dashboard.md"),
    facts: [["react"], ["greenhouse", "nhà kính"], ["postgresql"]],
  },
  {
    label: "Local Task CLI",
    content: await read("./fixtures/task-cli.md"),
    facts: [["python"], ["sqlite"], ["csv"]],
  },
];

const { app } = await import("../src/app.js");
const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
const address = server.address();
if (!address || typeof address === "string") throw new Error("Could not determine the local evaluation port.");
const port = address.port;

const measurements: Array<{ case: string; source: string; check: string; latencyMs: number; passed: boolean }> = [];

async function evaluate(
  label: string,
  route: string,
  input: Record<string, string>,
  fallbackSource: string,
  check: (result: Record<string, unknown>) => { passed: boolean; detail: string },
) {
  const started = performance.now();
  const response = await fetch(`http://127.0.0.1:${port}/api/ai/${route}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(15_000),
  });
  const result = await response.json() as Record<string, unknown>;
  const source = typeof result.source === "string" ? result.source : "unknown";
  const { passed, detail } = check(result);
  measurements.push({
    case: label,
    source,
    check: detail,
    latencyMs: Math.round(performance.now() - started),
    passed: response.ok && source === (live ? "gemini" : fallbackSource) && passed,
  });
}

try {
  for (const { label, content, facts } of cases) {
    await evaluate(label, "summarize", { title: label, content }, "extractive-fallback", (result) => {
      const summary = typeof result.summary === "string" ? result.summary.trim().toLowerCase() : "";
      const highlights = Array.isArray(result.highlights) ? result.highlights : [];
      const output = [summary, ...highlights].join(" ").toLowerCase();
      const matched = facts.filter((aliases) => aliases.some((alias) => output.includes(alias))).length;
      const clean = !/(badge\.svg|example\.test|<\/?[a-z]|installation command should not appear)/i.test(output);
      return {
        passed: Boolean(summary) && Array.isArray(result.highlights) && highlights.length <= 3
          && highlights.every((item) => typeof item === "string") && matched >= Math.ceil(facts.length * 0.75) && clean,
        detail: `${matched}/${facts.length} fact markers, ${highlights.length} highlights, clean=${clean}`,
      };
    });
  }

  await evaluate("Technical tags", "suggest-tags", {
    title: "React dashboard with TypeScript",
    body: "Render metrics from PostgreSQL and validate API responses.",
  }, "keyword-fallback", (result) => {
    const tags = Array.isArray(result.tags) ? result.tags : [];
    const matches = ["react", "typescript", "postgresql"].filter((label) => tags.includes(label)).length;
    return {
      passed: tags.length >= 3 && tags.length <= 5 && tags.length === new Set(tags).size && matches >= 2,
      detail: `${matches}/3 expected tags, ${tags.length} suggestions`,
    };
  });

  await evaluate("Markdown outline", "assist-doc", { title: "Building a React dashboard" }, "template-fallback", (result) => {
    const markdown = typeof result.markdown === "string" ? result.markdown : "";
    const headings = ["giới thiệu", "kiến trúc", "ví dụ", "kết luận"];
    const matches = headings.filter((section) => new RegExp(`^#{1,6}\\s+[^\\n]*${section}`, "im").test(markdown)).length;
    return { passed: matches === headings.length, detail: `${matches}/${headings.length} required headings` };
  });

  console.log(live ? "Live Gemini evaluation" : "Local fallback evaluation");
  console.table(measurements);
  const passed = measurements.filter((row) => row.passed).length;
  console.log(`Passed ${passed}/${measurements.length} cases.`);
  if (passed !== measurements.length) process.exitCode = 1;
} finally {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}
