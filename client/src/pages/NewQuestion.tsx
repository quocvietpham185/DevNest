import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { createQuestion } from "../lib/content";
import { useSession } from "../hooks/useSession";
import { ErrorState } from "../components/EmptyState";

const inputClass =
  "rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] px-3.5 py-2.5 text-sm text-[#111111] outline-none transition-colors focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#F5F4F0] dark:focus:border-[#9B9A97]";

export function NewQuestion() {
  const { t } = useTranslation();
  const { session } = useSession();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    setSubmitting(true);
    setError(null);
    try {
      const id = await createQuestion({
        authorId: session.user.id,
        title,
        bodyMarkdown: body,
        tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      });
      navigate(`/questions/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("newQuestion.createError"));
    } finally {
      setSubmitting(false);
    }
  }

  if (!session) return <ErrorState message={t("newQuestion.signInRequired")} />;

  return (
    <form onSubmit={handleSubmit} className="editorial-card flex flex-col gap-4 p-6 sm:p-8">
      <div>
        <span className="inline-flex rounded-full bg-[#FBF3DB] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#956400] dark:bg-[#2B2413] dark:text-[#E5C267]">
          {t("newQuestion.badge")}
        </span>
        <h1 className="font-editorial mt-2.5 text-2xl font-medium text-[#111111] dark:text-[#F5F4F0] sm:text-3xl">
          {t("newQuestion.heading")}
        </h1>
        <p className="mt-1.5 text-sm text-[#787774] dark:text-[#9B9A97]">{t("newQuestion.subtitle")}</p>
      </div>

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={t("newQuestion.titlePlaceholder")}
        required
        className={inputClass}
      />
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={t("newQuestion.bodyPlaceholder")}
        rows={10}
        required
        className={`${inputClass} font-mono text-xs leading-relaxed`}
      />
      <input
        value={tags}
        onChange={(e) => setTags(e.target.value)}
        placeholder={t("newQuestion.tagsPlaceholder")}
        className={inputClass}
      />

      {error && <ErrorState message={error} />}

      <div className="flex justify-end border-t border-[#EAEAEA] pt-4 dark:border-[#2A2A28]">
        <button type="submit" disabled={submitting} className="btn-primary px-5 py-2 text-xs disabled:opacity-50">
          {submitting ? t("newQuestion.submitting") : t("newQuestion.submit")}
        </button>
      </div>
    </form>
  );
}
