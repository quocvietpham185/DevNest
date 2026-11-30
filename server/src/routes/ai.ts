import { Router } from "express";

export const aiRouter = Router();
const DEFAULT_GEMINI_MODEL = "gemini-3.6-flash";

const KNOWN_TECH_TAGS = [
  "react", "typescript", "javascript", "nodejs", "python", "nextjs",
  "tailwindcss", "go", "rust", "docker", "ai", "postgresql", "supabase",
  "devops", "system-design", "mobile", "web3", "express", "vite", "graphql",
  "kubernetes", "redis", "mongodb", "git", "linux", "security", "testing",
];

const technologyNames = [
  "React", "TypeScript", "JavaScript", "Python", "Next.js", "Node.js", "Tailwind CSS",
  "Rust", "Docker", "PostgreSQL", "SQLite", "Supabase", "Express", "Vite", "GraphQL",
  "Kubernetes", "Redis", "MongoDB", "MySQL", "Django", "Flask", "Vue", "Angular", "Svelte",
];
const technologyPatterns = technologyNames.map((name) => {
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`\\b${escaped}\\b`, "i");
});

const outlineHeadings = {
  en: ["Introduction", "Architecture & Implementation", "Code Example", "Conclusion"],
  vi: ["Giới thiệu", "Kiến trúc & Cách triển khai", "Ví dụ minh họa", "Kết luận"],
};

const providerBudget = { expiresAt: 0, used: 0 };
const PROVIDER_REQUESTS_PER_MINUTE = 30;

async function callGemini(prompt: string): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const now = Date.now();
  if (now >= providerBudget.expiresAt) {
    providerBudget.expiresAt = now + 60_000;
    providerBudget.used = 0;
  }
  if (providerBudget.used >= PROVIDER_REQUESTS_PER_MINUTE) return null;
  providerBudget.used += 1;

  const model = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const generationConfig = {
    temperature: 0.3,
    maxOutputTokens: 2048,
    ...(model === DEFAULT_GEMINI_MODEL ? { thinkingConfig: { thinkingLevel: "MINIMAL" } } : {}),
  };
  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig,
      }),
      signal: AbortSignal.timeout(12_000),
    });
    if (!response.ok) {
      console.warn(`[gemini] HTTP ${response.status}. Using fallback.`);
      return null;
    }
    const data = (await response.json()) as {
      candidates?: Array<{ finishReason?: string; content?: { parts?: Array<{ text?: string; thought?: boolean }> } }>;
    };
    const candidate = data.candidates?.[0];
    if (candidate?.finishReason && candidate.finishReason !== "STOP") {
      console.warn("[gemini] Generation did not complete. Using fallback.");
      return null;
    }
    const parts = candidate?.content?.parts ?? [];
    return parts.filter((part) => !part.thought).map((part) => part.text ?? "").join("").trim() || null;
  } catch {
    console.warn("[gemini] Request failed. Using fallback.");
    return null;
  }
}

function* markdownOutsideFences(text: string) {
  let fence = "";
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const marker = line.match(/^(`{3,}|~{3,})/)?.[1];
    if (marker) {
      if (!fence) fence = marker;
      else if (marker.startsWith(fence) && line === marker) fence = "";
      continue;
    }
    if (!fence) yield line;
  }
}

function extractiveSummary(text: string, title?: string, isEn = false): { summary: string; highlights: string[] } {
  const lines: string[] = [];
  for (const line of markdownOutsideFences(text)) {
    if (/^(?:<|!\[|\[!\[|\||#{1,6}\s|https?:\/\/)/.test(line)) continue;

    const content = line
      .replace(/^[-*+]\s+/, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[*_`>]/g, "")
      .trim();
    if (content.length > 25) lines.push(content);
  }

  const fallbackEmpty = isEn
    ? title
      ? `The README of ${title} does not have enough content to summarize.`
      : "Not enough content to summarize."
    : title
      ? `README của ${title} chưa đủ nội dung để tóm tắt.`
      : "Không đủ nội dung để tóm tắt.";

  const summary = lines.slice(0, 2).join(" ") || fallbackEmpty;
  const highlights = lines.slice(2, 5).map((l) => (l.length > 120 ? `${l.slice(0, 117)}...` : l));

  return { summary, highlights };
}

function extractFallbackTags(title: string, body: string): string[] {
  const haystack = `${title} ${body}`.toLowerCase();
  const matched = KNOWN_TECH_TAGS.filter((tag) => {
    const escaped = tag.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`\\b${escaped}\\b`, "i").test(haystack);
  });
  if (matched.length >= 3) return matched.slice(0, 5);

  const defaults = ["web-dev", "software", "devnest"];
  return [...new Set([...matched, ...defaults])].slice(0, 5);
}

aiRouter.post("/summarize", async (req, res) => {
  const { content, title, lang } = req.body ?? {};
  const isEn = lang === "en";
  if (typeof content !== "string" || !content.trim() || (title !== undefined && typeof title !== "string")) {
    res.status(400).json({ error: isEn ? "Missing content to summarize" : "Thiếu nội dung để tóm tắt" });
    return;
  }

  const trimmed = content.slice(0, 8000);
  const shortTitle = title?.slice(0, 200);
  const prompt = isEn
    ? `Summarize this README/project in English in at most 3 sentences. After the summary, write up to 3 highlight bullet lines, each starting with "- ". Return only the summary and bullet highlights based on the following data:\n\n${JSON.stringify({ title: shortTitle, content: trimmed })}`
    : `Tóm tắt README/dự án bằng tiếng Việt trong tối đa 3 câu. Sau phần tóm tắt, viết tối đa 3 dòng điểm nổi bật, mỗi dòng bắt đầu bằng "- ". Chỉ trả bản tóm tắt và các dòng điểm nổi bật, dựa trên dữ liệu sau:\n\n${JSON.stringify({ title: shortTitle, content: trimmed })}`;

  const aiText = await callGemini(prompt);

  const sourceText = `${shortTitle ?? ""}\n${trimmed}`;
  if (aiText && technologyPatterns.every((pattern) => !pattern.test(aiText) || pattern.test(sourceText))) {
    const lines = aiText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const highlights = lines.filter((line) => line.startsWith("- ")).slice(0, 3).map((line) => line.slice(2));
    const summary = lines.filter((line) => !line.startsWith("- ")).join(" ");
    res.json({ summary: summary || aiText, highlights, source: "gemini" });
    return;
  }

  const fallback = extractiveSummary(trimmed, shortTitle, isEn);
  res.json({ ...fallback, source: "extractive-fallback" });
});

aiRouter.post("/suggest-tags", async (req, res) => {
  const { title = "", body = "", lang } = req.body ?? {};
  const isEn = lang === "en";
  if (typeof title !== "string" || typeof body !== "string" || (!title.trim() && !body.trim())) {
    res.status(400).json({
      error: isEn ? "A title or content is required to suggest tags" : "Cần tiêu đề hoặc nội dung để gợi ý tag",
    });
    return;
  }

  const input = { title: title.slice(0, 200), body: body.slice(0, 2000) };
  const aiText = await callGemini(
    `Suggest 3 to 5 technical tags for this developer article. Return only lowercase ASCII hyphenated tags separated by commas, e.g.: react, typescript, nodejs.\n\n${JSON.stringify(input)}`,
  );
  if (aiText) {
    const tags = [
      ...new Set(
        aiText
          .split(/[,\n]+/)
          .map((tag) => tag.trim().toLowerCase())
          .filter((tag) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(tag)),
      ),
    ].slice(0, 5);
    if (tags.length >= 3) {
      res.json({ tags, source: "gemini" });
      return;
    }
  }

  res.json({ tags: extractFallbackTags(input.title, input.body), source: "keyword-fallback" });
});

aiRouter.post("/assist-doc", async (req, res) => {
  const { title = "", body = "", lang } = req.body ?? {};
  const isEn = lang === "en";
  if (typeof title !== "string" || typeof body !== "string" || !title.trim()) {
    res.status(400).json({
      error: isEn ? "A title is required to generate an outline" : "Cần tiêu đề để AI hỗ trợ viết dàn ý",
    });
    return;
  }

  const shortTitle = title.slice(0, 200);
  const headings = isEn ? outlineHeadings.en : outlineHeadings.vi;
  const requiredHeadings = headings.map((heading) => `## ${heading}`).join("\n");
  const prompt = isEn
    ? `Create a technical article outline in English Markdown. Use these exact headings in order:\n${requiredHeadings}\nInclude at most 3 concise bullet points per section. Return raw Markdown without wrapping it in a code fence.\n\n${JSON.stringify({ title: shortTitle, body: body.slice(0, 1000) })}`
    : `Tạo dàn ý Markdown tiếng Việt theo đúng thứ tự và nội dung tiêu đề sau:\n${requiredHeadings}\nMỗi mục có tối đa 3 ý ngắn. Trả Markdown trực tiếp, không bọc toàn bộ dàn ý trong khối mã.\n\n${JSON.stringify({ title: shortTitle, body: body.slice(0, 1000) })}`;

  const aiText = await callGemini(prompt);
  const actualHeadings = [...markdownOutsideFences(aiText ?? "")].filter((line) => /^## .+/.test(line));
  if (aiText && !/^(?:```|~~~)/.test(aiText) &&
    actualHeadings.join("\n") === requiredHeadings) {
    res.json({ markdown: aiText, source: "gemini" });
    return;
  }

  const template = isEn
    ? `## Introduction\n\nOverview of **${shortTitle}** and the core problem being solved.\n\n## Architecture & Implementation\n\n- Core components:\n- Data & execution flow:\n\n## Code Example\n\n\`\`\`ts\n// Add an illustrative snippet here\n\`\`\`\n\n## Conclusion\n\nKey takeaways and next steps.`
    : `## Giới thiệu\n\nTổng quan về **${shortTitle}** và vấn đề cần giải quyết.\n\n## Kiến trúc & Cách triển khai\n\n- Thành phần chính:\n- Luồng xử lý dữ liệu:\n\n## Ví dụ minh họa\n\n\`\`\`ts\n// Thêm đoạn mã minh họa tại đây\n\`\`\`\n\n## Kết luận\n\nTóm tắt kết quả đạt được và hướng phát triển tiếp theo.`;
  res.json({ markdown: template, source: "template-fallback" });
});
