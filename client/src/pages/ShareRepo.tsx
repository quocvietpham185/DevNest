import { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { lookupRepo } from "../lib/api";
import { createRepo } from "../lib/content";
import { useSession } from "../hooks/useSession";
import { ErrorState } from "../components/EmptyState";

function parseRepository(reference: string) {
  const match = reference
    .trim()
    .match(/^(?:(?:https?:\/\/)?(?:www\.)?github\.com\/)?([a-z0-9-]+)\/([a-z0-9_.-]+)(?:[/?#].*)?$/i);
  if (!match) return null;
  const owner = match[1];
  const name = match[2].replace(/\.git$/i, "");
  if (!name || name === "." || name === "..") return null;
  return { owner, name, githubUrl: `https://github.com/${owner}/${name}` };
}

const inputClass =
  "rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] px-3.5 py-2 text-sm text-[#111111] outline-none transition-colors focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#F5F4F0] dark:focus:border-[#9B9A97]";

export function ShareRepo() {
  const { t } = useTranslation();
  const { session, loading } = useSession();
  const navigate = useNavigate();
  const [repoUrl, setRepoUrl] = useState("");
  const [description, setDescription] = useState("");
  const [stars, setStars] = useState<number | undefined>();
  const [language, setLanguage] = useState("");
  const [note, setNote] = useState("");
  const [lookupNotice, setLookupNotice] = useState<string | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const lookupRequest = useRef<AbortController | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function sharingError(error: unknown) {
    const code = (error as { code?: string } | null)?.code;
    if (code === "23505") return t("shareRepo.errDuplicate");
    if (code === "23503") return t("shareRepo.errNoProfile");
    if (code === "42501" || code === "PGRST301") return t("shareRepo.errForbidden");
    return t("shareRepo.errGeneric");
  }

  function cancelLookup() {
    lookupRequest.current?.abort();
    lookupRequest.current = null;
    setLookupLoading(false);
  }

  function changeRepoUrl(value: string) {
    cancelLookup();
    setRepoUrl(value);
    setDescription("");
    setStars(undefined);
    setLanguage("");
    setLookupNotice(null);
    setSubmitError(null);
  }

  async function handleLookup() {
    setSubmitError(null);
    const repo = parseRepository(repoUrl);
    if (!repo) {
      setLookupNotice(t("shareRepo.invalidUrl"));
      return;
    }

    const request = new AbortController();
    lookupRequest.current = request;
    setLookupLoading(true);
    setLookupNotice(null);
    try {
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(8_000)]);
      const metadata = await lookupRepo(repo.githubUrl, signal);
      if (lookupRequest.current !== request) return;
      setDescription(metadata.description ?? "");
      setStars(metadata.stars);
      setLanguage(metadata.primaryLanguage ?? "");
      setLookupNotice(t("shareRepo.lookupFilled"));
    } catch {
      if (lookupRequest.current === request) {
        setLookupNotice(t("shareRepo.lookupFallback"));
      }
    } finally {
      if (lookupRequest.current === request) {
        lookupRequest.current = null;
        setLookupLoading(false);
      }
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!session || submitting) return;
    setSubmitError(null);
    const repo = parseRepository(repoUrl);
    if (!repo) {
      setSubmitError(t("shareRepo.invalidUrl"));
      return;
    }
    if (!note.trim()) {
      setSubmitError(t("shareRepo.noteRequired"));
      return;
    }

    cancelLookup();
    setSubmitting(true);
    try {
      const id = await createRepo({
        ...repo,
        authorId: session.user.id,
        title: `${repo.owner}/${repo.name}`,
        description,
        stars,
        primaryLanguage: language,
        note: note.trim(),
      });
      navigate(`/repos/${id}`);
    } catch (error) {
      setSubmitError(sharingError(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <p role="status" className="text-xs text-[#787774] dark:text-[#9B9A97]">
        {t("shareRepo.checkingAuth")}
      </p>
    );
  }
  if (!session) {
    return (
      <div className="flex flex-col items-start gap-3">
        <ErrorState message={t("shareRepo.signInRequired")} />
        <Link to="/login" className="btn-primary px-4 py-2 text-xs">
          {t("nav.signIn")}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={handleSubmit} className="editorial-card flex flex-col gap-4 p-6 sm:p-8">
        <div>
          <span className="inline-flex rounded-full bg-[#FDEBEC] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9F2F2D] dark:bg-[#2E191A] dark:text-[#F0A4A6]">
            {t("shareRepo.badge")}
          </span>
          <h1 className="font-editorial mt-2.5 text-2xl font-medium text-[#111111] dark:text-[#F5F4F0] sm:text-3xl">
            {t("shareRepo.heading")}
          </h1>
          <p className="mt-1.5 text-sm text-[#787774] dark:text-[#9B9A97]">{t("shareRepo.subtitle")}</p>
        </div>

        <fieldset disabled={submitting} className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <input
              required
              value={repoUrl}
              onChange={(e) => changeRepoUrl(e.target.value)}
              aria-label={t("shareRepo.urlAria")}
              placeholder={t("shareRepo.urlPlaceholder")}
              className={`${inputClass} min-w-0 flex-1`}
            />
            <button
              type="button"
              onClick={handleLookup}
              disabled={lookupLoading}
              className="btn-secondary px-4 py-2 text-xs disabled:opacity-50"
            >
              {lookupLoading ? t("shareRepo.lookingUp") : t("shareRepo.lookupButton")}
            </button>
          </div>
          {lookupNotice && (
            <p role="status" className="text-xs text-[#787774] dark:text-[#9B9A97]">
              {lookupNotice}
            </p>
          )}

          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            aria-label={t("shareRepo.descAria")}
            placeholder={t("shareRepo.descAria")}
            className={inputClass}
          />
          <div className="flex gap-3">
            <input
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label={t("shareRepo.langAria")}
              placeholder={t("shareRepo.langAria")}
              className={`${inputClass} min-w-0 flex-1`}
            />
            <input
              type="number"
              min={0}
              value={stars ?? ""}
              onChange={(e) => setStars(e.target.value ? Number(e.target.value) : undefined)}
              aria-label={t("shareRepo.starsAria")}
              placeholder={t("shareRepo.starsAria")}
              className={`${inputClass} w-28 font-mono`}
            />
          </div>
          <textarea
            required
            value={note}
            onChange={(e) => setNote(e.target.value)}
            aria-label={t("shareRepo.noteAria")}
            placeholder={t("shareRepo.notePlaceholder")}
            rows={3}
            className={inputClass}
          />
        </fieldset>

        {submitError && (
          <div role="alert">
            <ErrorState message={submitError} />
          </div>
        )}
        <div className="flex justify-end border-t border-[#EAEAEA] pt-4 dark:border-[#2A2A28]">
          <button type="submit" disabled={submitting} className="btn-primary px-5 py-2 text-xs disabled:opacity-50">
            {submitting ? t("shareRepo.submitting") : t("shareRepo.submit")}
          </button>
        </div>
      </form>
    </div>
  );
}
