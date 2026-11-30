import { Router } from "express";

export const aiRouter = Router();
const DEFAULT_GEMINI_MODEL = "gemini-3.6-flash";

const KNOWN_TECH_TAGS = [
  "react", "typescript", "javascript", "nodejs", "python", "nextjs",
  "tailwindcss", "go", "rust", "docker", "ai", "postgresql", "supabase",
  "devops", "system-design", "mobile", "web3", "express", "vite", "graphql",
  "kubernetes", "redis", "mongodb", "git", "linux", "security", "testing",
];

async function callGemini(prompt: string): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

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

function extractiveSummary(text: string, title?: string): { summary: string; highlights: string[] } {
  const lines: string[] = [];
  let fence = "";
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    const marker = line.match(/^(`{3,}|~{3,})/)?.[1];
    if (marker) {
      if (!fence) fence = marker;
      else if (marker.startsWith(fence) && line === marker) fence = "";
      continue;
    }
    if (fence || /^(?:<|!\[|\[!\[|\||#{1,6}\s|https?:\/\/)/.test(line)) continue;

    const content = line.replace(/^[-*+]\s+/, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/[*_`>]/g, "").trim();
    if (content.length > 25) lines.push(content);
  }

  const summary =
    lines.slice(0, 2).join(" ") ||
    (title ? `README của ${title} chưa đủ nội dung để tóm tắt.` : "Không đủ nội dung để tóm tắt.");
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
  const { content, title } = req.body ?? {};
  if (typeof content !== "string" || !content.trim() || (title !== undefined && typeof title !== "string")) {
    res.status(400).json({ error: "Thiếu nội dung để tóm tắt" });
    return;
  }

  const trimmed = content.slice(0, 8000);
  const shortTitle = title?.slice(0, 200);
  const aiText = await callGemini(
    `Tóm tắt README/dự án bằng tiếng Việt trong tối đa 3 câu. Sau phần tóm tắt, viết tối đa 3 dòng điểm nổi bật, mỗi dòng bắt đầu bằng "- ". Chỉ trả bản tóm tắt và các dòng điểm nổi bật, dựa trên dữ liệu sau:\n\n${JSON.stringify({ title: shortTitle, content: trimmed })}`
  );

  if (aiText) {
    const lines = aiText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const highlights = lines.filter((line) => line.startsWith("- ")).slice(0, 3).map((line) => line.slice(2));
    const summary = lines.filter((line) => !line.startsWith("- ")).join(" ");
    res.json({ summary: summary || aiText, highlights, source: "gemini" });
    return;
  }

  const fallback = extractiveSummary(trimmed, shortTitle);
  res.json({ ...fallback, source: "extractive-fallback" });
});

aiRouter.post("/suggest-tags", async (req, res) => {
  const { title = "", body = "" } = req.body ?? {};
  if (typeof title !== "string" || typeof body !== "string" || (!title.trim() && !body.trim())) {
    res.status(400).json({ error: "Cần tiêu đề hoặc nội dung để gợi ý tag" });
    return;
  }

  const input = { title: title.slice(0, 200), body: body.slice(0, 2000) };
  const aiText = await callGemini(
    `Gợi ý 3 đến 5 tag kỹ thuật cho bài viết. Chỉ trả danh sách tag chữ thường, không dấu, phân cách bằng dấu phẩy. Ví dụ: react, typescript, nodejs.\n\n${JSON.stringify(input)}`
  );
  if (aiText) {
    const tags = [...new Set(aiText.split(/[,\n]+/).map((tag) => tag.trim().toLowerCase())
      .filter((tag) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(tag)))].slice(0, 5);
    if (tags.length >= 3) {
      res.json({ tags, source: "gemini" });
      return;
    }
  }

  res.json({ tags: extractFallbackTags(input.title, input.body), source: "keyword-fallback" });
});

aiRouter.post("/assist-doc", async (req, res) => {
  const { title = "", body = "" } = req.body ?? {};
  if (typeof title !== "string" || typeof body !== "string" || !title.trim()) {
    res.status(400).json({ error: "Cần tiêu đề để AI hỗ trợ viết dàn ý" });
    return;
  }

  const shortTitle = title.slice(0, 200);
  const aiText = await callGemini(
    `Tạo dàn ý bài viết kỹ thuật bằng Markdown tiếng Việt. Viết bốn mục cấp hai: Giới thiệu, Kiến trúc / Cách làm, Ví dụ minh họa và Kết luận. Mỗi mục có tối đa 3 ý ngắn. Trả trực tiếp nội dung Markdown để chèn vào trình soạn thảo, không bọc trong khối mã.\n\n${JSON.stringify({ title: shortTitle, body: body.slice(0, 1000) })}`
  );
  if (aiText) {
    res.json({ markdown: aiText, source: "gemini" });
    return;
  }

  const template = `## Giới thiệu\n\nTổng quan về **${shortTitle}** và vấn đề cần giải quyết.\n\n## Kiến trúc & Cách triển khai\n\n- Thành phần chính:\n- Luồng xử lý dữ liệu:\n\n## Ví dụ minh họa\n\n\`\`\`ts\n// Thêm đoạn mã minh họa tại đây\n\`\`\`\n\n## Kết luận\n\nTóm tắt kết quả đạt được và hướng phát triển tiếp theo.`;
  res.json({ markdown: template, source: "template-fallback" });
});
