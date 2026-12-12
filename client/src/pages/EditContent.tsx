import { useEffect, useState, type FormEvent } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ErrorState } from "../components/EmptyState";
import { ImageUploadButton } from "../components/ImageUploadButton";
import { CodeBlock } from "../components/CodeBlock";
import { useSession } from "../hooks/useSession";
import {
  deleteContent,
  fetchContentById,
  updatePost,
  updateProject,
  updateQuestion,
  updateRepo,
  type ContentKind,
  type FeedItem,
} from "../lib/content";

const STATUS_KEYS = ["in_progress", "completed", "looking_for_collaborators"] as const;
const KINDS: readonly ContentKind[] = ["post", "project", "question", "repo"];
const inputClass =
  "rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] px-3.5 py-2 text-sm text-[#111111] outline-none transition-colors focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#F5F4F0] dark:focus:border-[#9B9A97]";

export function EditContent() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const firstSegment = useLocation().pathname.split("/")[1] as ContentKind;
  const kind = KINDS.includes(firstSegment) ? firstSegment : undefined;
  const { session, loading: sessionLoading } = useSession();
  const navigate = useNavigate();
  const [item, setItem] = useState<FeedItem | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tags, setTags] = useState("");
  const [status, setStatus] = useState<(typeof STATUS_KEYS)[number]>("in_progress");
  const [repoUrl, setRepoUrl] = useState("");
  const [demoUrl, setDemoUrl] = useState("");
  const [owner, setOwner] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [stars, setStars] = useState<number | undefined>();
  const [language, setLanguage] = useState("");
  const [note, setNote] = useState("");
  const [published, setPublished] = useState(true);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    fetchContentById(id)
      .then((loaded) => {
        setItem(loaded);
        setTitle(loaded.title);
        setBody(loaded.bodyMarkdown ?? "");
        setTags(loaded.tags.join(", "));
        setStatus((loaded.status as (typeof STATUS_KEYS)[number]) ?? "in_progress");
        setRepoUrl(loaded.githubUrl ?? "");
        setDemoUrl(loaded.demoUrl ?? "");
        setOwner(loaded.repoOwner ?? "");
        setName(loaded.repoName ?? "");
        setDescription(loaded.description ?? "");
        setStars(loaded.stars ?? undefined);
        setLanguage(loaded.language ?? "");
        setNote(loaded.note ?? "");
        setPublished(loaded.published ?? true);
      })
      .catch((err) => setError(err instanceof Error ? err.message : t("editContent.loadError")))
      .finally(() => setLoading(false));
  }, [id, t]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!id || !kind) return;
    setSubmitting(true);
    setError(null);
    try {
      const parsedTags = tags.split(",").map((tag) => tag.trim()).filter(Boolean);
      if (kind === "post") {
        await updatePost(id, {
          title,
          bodyMarkdown: body,
          tags: parsedTags,
          published,
          wasPublished: item?.published ?? false,
        });
      } else if (kind === "project") {
        await updateProject(id, { title, description, status, repoUrl, demoUrl, tags: parsedTags });
      } else if (kind === "question") {
        await updateQuestion(id, { title, bodyMarkdown: body, tags: parsedTags });
      } else {
        await updateRepo(id, {
          title,
          githubUrl: repoUrl,
          owner,
          name,
          description,
          stars,
          primaryLanguage: language,
          note,
        });
      }
      navigate(`/${kind === "post" ? "blog" : `${kind}s`}/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("editContent.saveError"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    const kindName = t(`editContent.kindNames.${kind ?? "post"}`);
    if (!id || !window.confirm(t("editContent.confirmDelete", { kind: kindName }))) return;
    setSubmitting(true);
    setError(null);
    try {
      await deleteContent(id);
      navigate(kind === "question" ? "/questions" : kind === "repo" ? "/repos" : "/");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("editContent.deleteError"));
      setSubmitting(false);
    }
  }

  if (loading || sessionLoading) {
    return <p className="text-xs text-[#787774] dark:text-[#9B9A97]">{t("actions.loading")}</p>;
  }
  if (error && !item) return <ErrorState message={error} />;
  if (!item || !kind || !session) {
    return <ErrorState message={t("editContent.signInRequired")} />;
  }
  if (item.kind !== kind) {
    return <ErrorState message={t("editContent.kindMismatch")} />;
  }
  if (item.authorId !== session.user.id) {
    return <ErrorState message={t("editContent.forbidden")} />;
  }

  const isMarkdown = kind === "post" || kind === "question";
  const kindName = t(`editContent.kindNames.${kind}`);

  return (
    <form onSubmit={handleSubmit} className="editorial-card flex flex-col gap-4 p-6 sm:p-8">
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-editorial text-2xl font-medium text-[#111111] dark:text-[#F5F4F0]">
          {t("editContent.heading", { kind: kindName })}
        </h1>
        <button
          type="button"
          onClick={handleDelete}
          disabled={submitting}
          className="rounded-[6px] border border-[#EAEAEA] bg-white px-3 py-1.5 text-xs font-medium text-[#9F2F2D] transition-colors hover:bg-[#FDEBEC]/60 disabled:opacity-50 dark:border-[#2A2A28] dark:bg-[#191918] dark:text-[#F5B5B7] dark:hover:bg-[#2E191A]"
        >
          {t("ownerActions.delete")}
        </button>
      </div>

      <input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        required
        placeholder={t("editContent.titlePlaceholder")}
        className={inputClass}
      />

      {isMarkdown ? (
        <>
          <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-2.5 dark:border-[#2A2A28]">
            <span className="text-xs font-medium text-[#787774] dark:text-[#9B9A97]">
              {t("editContent.markdownHint")}
            </span>
            <ImageUploadButton
              userId={session.user.id}
              onInserted={(tag) => setBody((prev) => prev + tag)}
              disabled={submitting}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <textarea
              value={body}
              onChange={(event) => setBody(event.target.value)}
              required
              rows={16}
              className="rounded-[8px] border border-[#EAEAEA] bg-[#F7F6F3] p-4 font-mono text-xs leading-relaxed text-[#111111] outline-none transition-colors focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#F5F4F0]"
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
        </>
      ) : kind === "project" ? (
        <>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            required
            rows={5}
            placeholder={t("editContent.descPlaceholder")}
            className={inputClass}
          />
          <div className="flex flex-wrap gap-1.5">
            {STATUS_KEYS.map((key) => (
              <button
                type="button"
                key={key}
                onClick={() => setStatus(key)}
                className={`rounded-[6px] px-3 py-1.5 text-xs font-medium transition-colors ${
                  status === key
                    ? "bg-[#111111] text-white dark:bg-[#F5F4F0] dark:text-[#111111]"
                    : "border border-[#EAEAEA] bg-white text-[#787774] hover:text-[#111111] dark:border-[#2A2A28] dark:bg-[#191918] dark:text-[#9B9A97]"
                }`}
              >
                {t(`content.projectStatus.${key}`)}
              </button>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              value={repoUrl}
              onChange={(event) => setRepoUrl(event.target.value)}
              placeholder={t("editContent.repoUrlPlaceholder")}
              className={inputClass}
            />
            <input
              value={demoUrl}
              onChange={(event) => setDemoUrl(event.target.value)}
              placeholder={t("editContent.demoUrlPlaceholder")}
              className={inputClass}
            />
          </div>
        </>
      ) : (
        <>
          <div className="flex gap-3">
            <input
              value={owner}
              onChange={(event) => setOwner(event.target.value)}
              required
              placeholder={t("editContent.ownerPlaceholder")}
              className={`${inputClass} min-w-0 flex-1`}
            />
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              placeholder={t("editContent.repoNamePlaceholder")}
              className={`${inputClass} min-w-0 flex-1`}
            />
          </div>
          <input
            value={repoUrl}
            onChange={(event) => setRepoUrl(event.target.value)}
            required
            placeholder="GitHub URL"
            className={inputClass}
          />
          <input
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder={t("editContent.descPlaceholder")}
            className={inputClass}
          />
          <div className="flex gap-3">
            <input
              value={language}
              onChange={(event) => setLanguage(event.target.value)}
              placeholder={t("editContent.langPlaceholder")}
              className={`${inputClass} min-w-0 flex-1`}
            />
            <input
              type="number"
              value={stars ?? ""}
              onChange={(event) => setStars(event.target.value ? Number(event.target.value) : undefined)}
              placeholder="Stars"
              className={`${inputClass} w-28 font-mono`}
            />
          </div>
          <textarea
            value={note}
            onChange={(event) => setNote(event.target.value)}
            required
            rows={4}
            placeholder={t("editContent.notePlaceholder")}
            className={inputClass}
          />
        </>
      )}

      {(isMarkdown || kind === "project") && (
        <input
          value={tags}
          onChange={(event) => setTags(event.target.value)}
          placeholder={t("editContent.tagsPlaceholder")}
          className={inputClass}
        />
      )}
      {kind === "post" && (
        <label className="flex items-center gap-2 text-xs font-medium text-[#2F3437] dark:text-[#D5D4D0]">
          <input type="checkbox" checked={published} onChange={(event) => setPublished(event.target.checked)} />
          <span>{t("editContent.publishCheckbox")}</span>
        </label>
      )}
      {error && <ErrorState message={error} />}
      <div className="flex justify-end border-t border-[#EAEAEA] pt-4 dark:border-[#2A2A28]">
        <button type="submit" disabled={submitting} className="btn-primary px-5 py-2 text-xs disabled:opacity-50">
          {submitting ? t("editContent.saving") : t("editContent.save")}
        </button>
      </div>
    </form>
  );
}
