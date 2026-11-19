import { Router } from "express";

export const aiRouter = Router();

const KNOWN_TECH_TAGS = [
  "react", "typescript", "javascript", "nodejs", "python", "nextjs",
  "tailwindcss", "go", "rust", "docker", "ai", "postgresql", "supabase",
  "devops", "system-design", "mobile", "web3", "express", "vite", "graphql",
  "kubernetes", "redis", "mongodb", "git", "linux", "security", "testing",
];

async function callGemini(prompt: string): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { temperature: 0.3, maxOutputTokens: 600 },
    }),
  });

  if (!res.ok) return null;
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? null;
}

function extractiveSummary(text: string, title?: string): { summary: string; highlights: string[] } {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/^#+\s*/, "").replace(/[*_`>\[\]]/g, "").trim())
    .filter((l) => l.length > 25 && !l.startsWith("http") && !l.startsWith("!["));

  const summary =
    lines.slice(0, 2).join(" ") ||
    (title ? `Dự án ${title} tập trung vào xây dựng và chia sẻ giải pháp phần mềm.` : "Không đủ nội dung để tóm tắt.");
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
  const { content, title } = req.body as { content?: string; title?: string };
  if (!content || !content.trim()) {
    res.status(400).json({ error: "Thiếu nội dung để tóm tắt" });
    return;
  }

  const trimmed = content.slice(0, 8000);
  try {
    const aiText = await callGemini(
      `Bạn là trợ lý kỹ thuật. Hãy tóm tắt ngắn gọn bằng tiếng Việt (tối đa 3 câu) nội dung README/dự án sau${
        title ? ` (${title})` : ""
      }, và liệt kê tối đa 3 điểm nổi bật bắt đầu bằng "- ":\n\n${trimmed}`
    );

    if (aiText) {
      const lines = aiText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const highlights = lines.filter((l) => l.startsWith("- ")).map((l) => l.slice(2));
      const summary = lines.filter((l) => !l.startsWith("- ")).join(" ");
      res.json({ summary: summary || aiText, highlights, source: "gemini" });
      return;
    }
  } catch {
    // Fall back to extractive summary if Gemini request fails
  }

  const fallback = extractiveSummary(trimmed, title);
  res.json({ ...fallback, source: "extractive-fallback" });
});

aiRouter.post("/suggest-tags", async (req, res) => {
  const { title = "", body = "" } = req.body as { title?: string; body?: string };
  if (!title.trim() && !body.trim()) {
    res.status(400).json({ error: "Cần tiêu đề hoặc nội dung để gợi ý tag" });
    return;
  }

  try {
    const aiText = await callGemini(
      `Gợi ý 3 đến 5 tag kỹ thuật (chữ thường, không dấu, phân cách bằng dấu phẩy, ví dụ: react, typescript, nodejs) cho bài viết sau:\nTiêu đề: ${title}\nNội dung: ${body.slice(
        0,
        2000
      )}`
    );

    if (aiText) {
      const tags = aiText
        .split(/[,\n]+/)
        .map((t) => t.trim().toLowerCase().replace(/[^a-z0-9-]/g, ""))
        .filter(Boolean)
        .slice(0, 5);
      if (tags.length > 0) {
        res.json({ tags: [...new Set(tags)], source: "gemini" });
        return;
      }
    }
  } catch {
    // Fall back to keyword matching
  }

  res.json({ tags: extractFallbackTags(title, body), source: "keyword-fallback" });
});

aiRouter.post("/assist-doc", async (req, res) => {
  const { title = "", body = "" } = req.body as { title?: string; body?: string };
  if (!title.trim()) {
    res.status(400).json({ error: "Cần tiêu đề để AI hỗ trợ viết dàn ý" });
    return;
  }

  try {
    const aiText = await callGemini(
      `Hãy tạo một dàn ý bài viết kỹ thuật bằng Markdown (tiếng Việt, có các mục ## Giới thiệu, ## Kiến trúc / Cách làm, ## Ví dụ minh họa, ## Kết luận) cho chủ đề: "${title}". ${
        body ? `Ghi chú thêm: ${body.slice(0, 1000)}` : ""
      }`
    );
    if (aiText) {
      res.json({ markdown: aiText, source: "gemini" });
      return;
    }
  } catch {
    // Fall back to structured template
  }

  const template = `## Giới thiệu\n\nTổng quan về **${title}** và vấn đề cần giải quyết.\n\n## Kiến trúc & Cách triển khai\n\n- Thành phần chính:\n- Luồng xử lý dữ liệu:\n\n## Ví dụ minh họa\n\n\`\`\`ts\n// Thêm đoạn mã minh họa tại đây\n\`\`\`\n\n## Kết luận\n\nTóm tắt kết quả đạt được và hướng phát triển tiếp theo.`;
  res.json({ markdown: template, source: "template-fallback" });
});
