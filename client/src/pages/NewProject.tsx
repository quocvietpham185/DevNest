import { useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { createProject } from "../lib/content";
import { useSession } from "../hooks/useSession";
import { ErrorState } from "../components/EmptyState";

const STATUS_KEYS = ["in_progress", "completed", "looking_for_collaborators"] as const;
const inputClass =
  "rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] px-3.5 py-2.5 text-sm text-[#111111] outline-none transition-colors focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#F5F4F0] dark:focus:border-[#9B9A97]";

export function NewProject() {
  const { t } = useTranslation();
  const { session } = useSession();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [status, setStatus] = useState<(typeof STATUS_KEYS)[number]>(
    params.get("recruiting") === "1" ? "looking_for_collaborators" : "in_progress",
  );
  const [repoUrl, setRepoUrl] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [tags, setTags] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    setSubmitting(true);
    setError(null);
    try {
      const id = await createProject({
        authorId: session.user.id,
        title,
        description,
        status,
        repoUrl,
        demoUrl,
        tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean),
      });
      navigate(`/projects/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("newProject.createError"));
    } finally {
      setSubmitting(false);
    }
  }

  if (!session) return <ErrorState message={t("newProject.signInRequired")} />;

  return (
    <form onSubmit={handleSubmit} className="editorial-card flex flex-col gap-4 p-6 sm:p-8">
      <div>
        <span className="inline-flex rounded-full bg-[#E8F1FA] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#245885] dark:bg-[#162433] dark:text-[#98C3ED]">
          {t("newProject.badge")}
        </span>
        <h1 className="font-editorial mt-2.5 text-2xl font-medium text-[#111111] dark:text-[#F5F4F0] sm:text-3xl">
          {t("newProject.heading")}
        </h1>
        <p className="mt-1.5 text-sm text-[#787774] dark:text-[#9B9A97]">{t("newProject.subtitle")}</p>
      </div>

      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={t("newProject.namePlaceholder")}
        required
        className={inputClass}
      />
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder={t("newProject.descPlaceholder")}
        rows={5}
        required
        className={inputClass}
      />

      <div className="flex flex-wrap gap-1.5">
        {STATUS_KEYS.map((key) => (
          <button
            type="button"
            key={key}
            aria-pressed={status === key}
            onClick={() => setStatus(key)}
            className={`rounded-[6px] px-3 py-1.5 text-xs font-medium transition-colors ${
              status === key
                ? "bg-[#111111] text-white dark:bg-[#F5F4F0] dark:text-[#111111]"
                : "border border-[#EAEAEA] bg-white text-[#787774] hover:text-[#111111] dark:border-[#2A2A28] dark:bg-[#191918] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
            }`}
          >
            {t(`content.projectStatus.${key}`)}
          </button>
        ))}
      </div>
      {status === "looking_for_collaborators" && (
        <p className="rounded-[6px] border border-[#EAEAEA] bg-[#EDF3EC]/50 px-3.5 py-2.5 text-xs text-[#346538] dark:border-[#2A2A28] dark:bg-[#1E2B1F]/40 dark:text-[#A3CFA7]">
          {t("newProject.recruitingHint")}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <input
          value={repoUrl}
          onChange={(e) => setRepoUrl(e.target.value)}
          placeholder={t("newProject.repoUrlPlaceholder")}
          className={inputClass}
        />
        <input
          value={demoUrl}
          onChange={(e) => setDemoUrl(e.target.value)}
          placeholder={t("newProject.demoUrlPlaceholder")}
          className={inputClass}
        />
      </div>

      <input
        value={tags}
        onChange={(e) => setTags(e.target.value)}
        placeholder={t("newProject.tagsPlaceholder")}
        className={inputClass}
      />

      {error && <ErrorState message={error} />}

      <div className="flex justify-end border-t border-[#EAEAEA] pt-4 dark:border-[#2A2A28]">
        <button type="submit" disabled={submitting} className="btn-primary px-5 py-2 text-xs disabled:opacity-50">
          {submitting ? t("newProject.submitting") : t("newProject.submit")}
        </button>
      </div>
    </form>
  );
}
