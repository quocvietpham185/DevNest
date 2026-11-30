import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { createPost } from "../lib/content";
import { assistDocWithAi, suggestTagsWithAi } from "../lib/api";
import { useSession } from "../hooks/useSession";
import { ErrorState } from "../components/EmptyState";
import { ImageUploadButton } from "../components/ImageUploadButton";
import { CodeBlock } from "../components/CodeBlock";

export function NewPost() {
  const { session } = useSession();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent, publish: boolean) {
    e.preventDefault();
    if (!session) return;
    setSubmitting(true);
    setError(null);
    try {
      const id = await createPost({
        authorId: session.user.id,
        title,
        bodyMarkdown: body,
        tags: tags.split(",").map((t) => t.trim()).filter(Boolean),
        published: publish,
      });
      navigate(`/blog/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không đăng được bài viết");
    } finally {
      setSubmitting(false);
    }
  }

  function handleInsertImage(markdownTag: string) {
    setBody((prev) => prev + markdownTag);
  }

  async function handleSuggestTags() {
    setAiNotice(null);
    if (!title.trim() && !body.trim()) {
      setError("Nhập tiêu đề hoặc nội dung trước khi dùng AI gợi ý tag.");
      return;
    }
    setAiLoading(true);
    setError(null);
    try {
      const res = await suggestTagsWithAi(title, body);
      setTags(res.tags.join(", "));
      setAiNotice(res.source === "gemini" ? "Tag do Gemini gợi ý." : "Tag được gợi ý theo từ khóa.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI gợi ý tag thất bại");
    } finally {
      setAiLoading(false);
    }
  }

  async function handleAssistDoc() {
    setAiNotice(null);
    if (!title.trim()) {
      setError("Nhập tiêu đề bài viết trước khi dùng AI tạo dàn ý.");
      return;
    }
    setAiLoading(true);
    setError(null);
    try {
      const res = await assistDocWithAi(title, body);
      setBody((prev) => (prev.trim() ? `${prev}\n\n${res.markdown}` : res.markdown));
      setAiNotice(res.source === "gemini" ? "Dàn ý do Gemini tạo." : "Đã chèn dàn ý từ mẫu có sẵn.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI tạo dàn ý thất bại");
    } finally {
      setAiLoading(false);
    }
  }

  if (!session) return <ErrorState message="Bạn cần đăng nhập để viết bài." />;

  return (
    <form className="flex flex-col gap-4">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Tiêu đề bài viết"
        className="rounded-xl border-none bg-transparent px-0 text-2xl font-semibold text-zinc-950 outline-none placeholder:text-zinc-400 dark:text-zinc-50"
      />
      <div className="flex items-center gap-2">
        <input
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder="Tag, phân cách bằng dấu phẩy (tối đa 5)"
          className="flex-1 rounded-full border border-zinc-300 px-4 py-1.5 text-sm outline-none focus:border-accent-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
        />
        <button
          type="button"
          onClick={handleSuggestTags}
          disabled={aiLoading || submitting}
          className="rounded-full border border-accent-300 bg-accent-50 px-3.5 py-1.5 text-xs font-medium text-accent-700 hover:bg-accent-100 disabled:opacity-50 dark:border-accent-700/50 dark:bg-accent-950/50 dark:text-accent-300"
        >
          {aiLoading ? "Đang xử lý..." : "✨ AI gợi ý tag"}
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-2 pt-1 dark:border-zinc-800">
        <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Soạn thảo Markdown song song với xem trước
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleAssistDoc}
            disabled={aiLoading || submitting}
            className="inline-flex items-center gap-1 rounded-lg border border-accent-200 bg-accent-50 px-2.5 py-1 text-xs font-medium text-accent-700 hover:bg-accent-100 disabled:opacity-50 dark:border-accent-800 dark:bg-accent-950/40 dark:text-accent-300"
          >
            ✨ AI tạo dàn ý
          </button>
          <ImageUploadButton
            userId={session.user.id}
            onInserted={handleInsertImage}
            disabled={submitting}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Viết nội dung bằng Markdown (hoặc dán/tải ảnh lên)..."
          rows={16}
          className="rounded-2xl border border-zinc-300 p-4 font-mono text-sm outline-none focus:border-accent-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50"
        />
        <div className="markdown-body rounded-2xl border border-zinc-200 p-4 text-sm dark:border-zinc-800 dark:text-zinc-200">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              code: CodeBlock,
              pre: ({ children }) => <>{children}</>,
            }}
          >
            {body || "*Xem trước sẽ hiện ở đây*"}
          </ReactMarkdown>
        </div>
      </div>

      {aiNotice && <p role="status" className="text-xs text-zinc-600 dark:text-zinc-400">{aiNotice}</p>}
      {error && <ErrorState message={error} />}

      <div className="flex justify-end gap-2">
        <button
          onClick={(e) => handleSubmit(e, false)}
          disabled={submitting || !title.trim()}
          className="rounded-full border border-zinc-300 px-4 py-1.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
        >
          Lưu nháp
        </button>
        <button
          onClick={(e) => handleSubmit(e, true)}
          disabled={submitting || !title.trim() || !body.trim()}
          className="rounded-full bg-accent-500 px-4 py-1.5 text-sm font-medium text-white hover:bg-accent-600 disabled:opacity-50"
        >
          {submitting ? "Đang đăng..." : "Xuất bản"}
        </button>
      </div>
    </form>
  );
}
