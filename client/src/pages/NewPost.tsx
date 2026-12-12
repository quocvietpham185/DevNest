import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { createPost } from "../lib/content";
import { assistDocWithAi, suggestTagsWithAi } from "../lib/api";
import { useSession } from "../hooks/useSession";
import { ErrorState } from "../components/EmptyState";
import { ImageUploadButton } from "../components/ImageUploadButton";
import { CodeBlock } from "../components/CodeBlock";
import { IconSpark } from "../components/Icons";

export function NewPost() {
  const { t } = useTranslation();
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
        tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean),
        published: publish,
      });
      navigate(`/blog/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("newPost.createError"));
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
      setError(t("newPost.tagsSuggestNeedInput"));
      return;
    }
    setAiLoading(true);
    setError(null);
    try {
      const res = await suggestTagsWithAi(title, body);
      setTags(res.tags.join(", "));
      setAiNotice(res.source === "gemini" ? t("newPost.tagsSuggestedGemini") : t("newPost.tagsSuggestedKeywords"));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("newPost.tagsSuggestError"));
    } finally {
      setAiLoading(false);
    }
  }

  async function handleAssistDoc() {
    setAiNotice(null);
    if (!title.trim()) {
      setError(t("newPost.outlineNeedTitle"));
      return;
    }
    setAiLoading(true);
    setError(null);
    try {
      const res = await assistDocWithAi(title, body);
      setBody((prev) => (prev.trim() ? `${prev}\n\n${res.markdown}` : res.markdown));
      setAiNotice(
        res.source === "gemini" ? t("newPost.outlineGeneratedGemini") : t("newPost.outlineGeneratedTemplate"),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : t("newPost.outlineError"));
    } finally {
      setAiLoading(false);
    }
  }

  if (!session) return <ErrorState message={t("newPost.signInRequired")} />;

  return (
    <form className="editorial-card flex flex-col gap-5 p-6 sm:p-8">
      <div>
        <span className="inline-flex rounded-full bg-[#EDF3EC] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#346538] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]">
          {t("newPost.headingBadge")}
        </span>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t("newPost.titlePlaceholder")}
          className="font-editorial mt-3 w-full border-none bg-transparent px-0 text-2xl font-medium text-[#111111] outline-none placeholder:text-[#9B9A97] dark:text-[#F5F4F0] sm:text-3xl"
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          value={tags}
          onChange={(e) => setTags(e.target.value)}
          placeholder={t("newPost.tagsPlaceholder")}
          className="min-w-52 flex-1 rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] px-3.5 py-2 text-xs text-[#111111] outline-none transition-colors focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#F5F4F0] dark:focus:border-[#9B9A97]"
        />
        <button
          type="button"
          onClick={handleSuggestTags}
          disabled={aiLoading || submitting}
          className="btn-secondary px-3 py-2 text-xs disabled:opacity-50"
        >
          <IconSpark className="h-3.5 w-3.5 text-[#346538] dark:text-[#A3CFA7]" />
          <span>{aiLoading ? t("newPost.aiProcessing") : t("newPost.aiSuggestTags")}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAEAEA] pb-2.5 dark:border-[#2A2A28]">
        <span className="text-xs font-medium text-[#787774] dark:text-[#9B9A97]">{t("newPost.editorHint")}</span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleAssistDoc}
            disabled={aiLoading || submitting}
            className="btn-secondary px-2.5 py-1 text-xs disabled:opacity-50"
          >
            <IconSpark className="h-3.5 w-3.5 text-[#346538] dark:text-[#A3CFA7]" />
            <span>{t("newPost.aiOutline")}</span>
          </button>
          <ImageUploadButton userId={session.user.id} onInserted={handleInsertImage} disabled={submitting} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={t("newPost.bodyPlaceholder")}
          rows={16}
          className="rounded-[8px] border border-[#EAEAEA] bg-[#F7F6F3] p-4 font-mono text-xs leading-relaxed text-[#111111] outline-none transition-colors focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#F5F4F0] dark:focus:border-[#9B9A97]"
        />
        <div className="markdown-body rounded-[8px] border border-[#EAEAEA] bg-white p-4 text-sm dark:border-[#2A2A28] dark:bg-[#141413] dark:text-[#E3E2DE]">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              code: CodeBlock,
              pre: ({ children }) => <>{children}</>,
            }}
          >
            {body || t("newPost.previewPlaceholder")}
          </ReactMarkdown>
        </div>
      </div>

      {aiNotice && (
        <p role="status" className="text-xs font-medium text-[#346538] dark:text-[#A3CFA7]">
          {aiNotice}
        </p>
      )}
      {error && <ErrorState message={error} />}

      <div className="flex justify-end gap-2.5 border-t border-[#EAEAEA] pt-4 dark:border-[#2A2A28]">
        <button
          type="button"
          onClick={(e) => handleSubmit(e, false)}
          disabled={submitting || !title.trim()}
          className="btn-secondary px-4 py-2 text-xs disabled:opacity-50"
        >
          {t("newPost.saveDraft")}
        </button>
        <button
          type="button"
          onClick={(e) => handleSubmit(e, true)}
          disabled={submitting || !title.trim() || !body.trim()}
          className="btn-primary px-4 py-2 text-xs disabled:opacity-50"
        >
          {submitting ? t("newPost.publishing") : t("newPost.publish")}
        </button>
      </div>
    </form>
  );
}
