import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { EmptyState, ErrorState } from "../components/EmptyState";
import { LikeButton } from "../components/LikeButton";
import { useAccountStatus } from "../hooks/useAccountStatus";
import { useSession } from "../hooks/useSession";
import { supabase } from "../lib/supabaseClient";

type Challenge = { id: string; title: string; brief: string; deadline: string };
type Entry = {
  project_id: string;
  project: { repo_url: string | null; demo_url: string | null; content: { title: string } };
};
type Project = { id: string; title: string };

const PAGE_SIZE = 20;
const panel = "editorial-card p-6";
const field =
  "min-w-0 rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] px-3 py-2 text-sm text-[#111111] outline-none transition-colors focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#F5F4F0] dark:focus:border-[#9B9A97]";
const button = "btn-primary min-h-9 px-4 text-xs disabled:opacity-50";

function webUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function Deadline({ deadline, now }: { deadline: string; now: number }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith("vi") ? "vi-VN" : "en-US";
  const open = Date.parse(deadline) > now;
  const formatted = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(
    Date.parse(deadline),
  );
  return (
    <p className="flex flex-wrap items-center gap-2 text-xs text-[#787774] dark:text-[#9B9A97]">
      <span
        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] ${
          open
            ? "bg-[#EDF3EC] text-[#346538] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]"
            : "bg-[#F7F6F3] text-[#787774] dark:bg-[#232321] dark:text-[#9B9A97]"
        }`}
      >
        {open ? t("challenges.openBadge") : t("challenges.closedBadge")}
      </span>
      <span className="font-mono text-[11px]">
        {t("challenges.deadlineLabel")} <time dateTime={deadline}>{formatted}</time>
      </span>
    </p>
  );
}

function useClock() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 10_000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

export function Challenges() {
  const { t } = useTranslation();
  const { isAdmin, isBanned } = useAccountStatus();
  const now = useClock();
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [rows, setRows] = useState<Challenge[]>();
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    void supabase
      .from("challenges")
      .select("id,title,brief,deadline")
      .order("deadline", { ascending: false })
      .order("id", { ascending: false })
      .limit(limit + 1)
      .then(({ data, error }) => {
        if (!active) return;
        setError(Boolean(error));
        if (!error) setRows(data ?? []);
      });
    return () => {
      active = false;
    };
  }, [limit, retry]);

  return (
    <div className="space-y-6">
      <header className="editorial-card p-6 sm:p-8">
        <span className="inline-flex rounded-full bg-[#EDF3EC] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#346538] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]">
          {t("challenges.badge")}
        </span>
        <h1 className="font-editorial mt-2.5 text-3xl font-medium text-[#111111] dark:text-[#F5F4F0] sm:text-4xl">
          {t("challenges.title")}
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#787774] dark:text-[#9B9A97]">
          {t("challenges.subtitle")}
        </p>
      </header>
      {isAdmin && !isBanned && <PublishChallenge onPublished={() => setRetry((value) => value + 1)} />}
      {error && (
        <div role="alert" className="space-y-2">
          <ErrorState message={t("challenges.loadError")} />
          <button
            type="button"
            className="btn-secondary px-3.5 py-1.5 text-xs"
            onClick={() => setRetry((value) => value + 1)}
          >
            {t("actions.retry")}
          </button>
        </div>
      )}
      {!rows && !error && (
        <p role="status" className="text-xs text-[#787774] dark:text-[#9B9A97]">
          {t("challenges.loading")}
        </p>
      )}
      {rows?.length === 0 && !error && <EmptyState title={t("challenges.emptyTitle")} />}
      {rows &&
        [true, false].map((open) => {
          const group = rows.slice(0, limit).filter((row) => Date.parse(row.deadline) > now === open);
          if (!group.length) return null;
          return (
            <section key={String(open)} className="space-y-3">
              <h2 className="font-editorial text-xl font-medium text-[#111111] dark:text-[#F5F4F0]">
                {open ? t("challenges.sectionOpen") : t("challenges.sectionClosed")}
              </h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {group.map((row) => (
                  <li key={row.id} className={`${panel} editorial-card-interactive min-w-0 space-y-2 wrap-anywhere`}>
                    <h3 className="font-semibold text-[#111111] dark:text-[#F5F4F0]">
                      <Link className="hover:underline" to={`/challenges/${row.id}`}>
                        {row.title}
                      </Link>
                    </h3>
                    <Deadline deadline={row.deadline} now={now} />
                    <p className="line-clamp-3 text-sm text-[#787774] dark:text-[#9B9A97]">{row.brief}</p>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      {rows && rows.length > limit && (
        <button type="button" className={button} onClick={() => setLimit((value) => value + PAGE_SIZE)}>
          {t("actions.loadMore")}
        </button>
      )}
    </div>
  );
}

function PublishChallenge({ onPublished }: { onPublished: () => void }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string }>();

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const title = String(values.get("title") ?? "").trim();
    const brief = String(values.get("brief") ?? "").trim();
    const deadline = new Date(String(values.get("deadline") ?? ""));
    if (!title || !brief || !Number.isFinite(+deadline) || +deadline <= Date.now()) {
      setMessage({ error: true, text: t("challenges.publishValidation") });
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("challenges").insert({ title, brief, deadline: deadline.toISOString() });
    setBusy(false);
    if (error) {
      setMessage({ error: true, text: t("challenges.publishError") });
      return;
    }
    form.reset();
    setMessage({ error: false, text: t("challenges.publishSuccess") });
    onPublished();
  }

  return (
    <details className={`${panel} text-[#111111] dark:text-[#F5F4F0]`}>
      <summary className="cursor-pointer text-sm font-semibold">{t("challenges.publishTitle")}</summary>
      <form onSubmit={publish} className="mt-4 grid gap-3">
        <label className="grid gap-1 text-xs font-medium text-[#2F3437] dark:text-[#D5D4D0]">
          <span>{t("challenges.publishName")}</span>
          <input className={field} name="title" required maxLength={120} />
        </label>
        <label className="grid gap-1 text-xs font-medium text-[#2F3437] dark:text-[#D5D4D0]">
          <span>{t("challenges.publishBrief")}</span>
          <textarea className={field} name="brief" rows={4} required maxLength={5000} />
        </label>
        <label className="grid gap-1 text-xs font-medium text-[#2F3437] dark:text-[#D5D4D0]">
          <span>{t("challenges.publishDeadline")}</span>
          <input className={field} name="deadline" type="datetime-local" required />
        </label>
        <button type="submit" className={`${button} justify-self-start`} disabled={busy}>
          {busy ? t("challenges.publishing") : t("challenges.publishButton")}
        </button>
        {message && (
          <p
            role={message.error ? "alert" : "status"}
            className={`text-xs ${message.error ? "text-[#9F2F2D] dark:text-[#F5B5B7]" : "text-[#346538] dark:text-[#A3CFA7]"}`}
          >
            {message.text}
          </p>
        )}
      </form>
    </details>
  );
}

export function ChallengeDetail() {
  const { id } = useParams();
  return <ChallengePage key={id} id={id ?? ""} />;
}

function ChallengePage({ id }: { id: string }) {
  const { t } = useTranslation();
  const { session, loading } = useSession();
  const { isBanned } = useAccountStatus();
  const now = useClock();
  const [challenge, setChallenge] = useState<Challenge | null>();
  const [entries, setEntries] = useState<Entry[]>();
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [retry, setRetry] = useState(0);
  const [error, setError] = useState(false);
  const validId = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(id);

  useEffect(() => {
    if (!validId) return;
    let active = true;
    void Promise.all([
      supabase.from("challenges").select("id,title,brief,deadline").eq("id", id).maybeSingle(),
      supabase
        .from("challenge_entries")
        .select("project_id,project:projects!inner(repo_url,demo_url,content:content_items!inner(title))")
        .eq("challenge_id", id)
        .order("submitted_at", { ascending: false })
        .order("project_id", { ascending: false })
        .limit(limit + 1)
        .overrideTypes<Entry[], { merge: false }>(),
    ]).then(([detail, submissions]) => {
      if (!active) return;
      setError(Boolean(detail.error || submissions.error));
      if (!detail.error) setChallenge(detail.data);
      if (!submissions.error) setEntries(submissions.data ?? []);
    });
    return () => {
      active = false;
    };
  }, [id, validId, limit, retry]);

  if (!validId || challenge === null) return <EmptyState title={t("challenges.notFound")} />;
  if (error) {
    return (
      <div role="alert" className="space-y-2">
        <ErrorState message={t("challenges.detailLoadError")} />
        <button
          type="button"
          className="btn-secondary px-3.5 py-1.5 text-xs"
          onClick={() => setRetry((value) => value + 1)}
        >
          {t("actions.retry")}
        </button>
      </div>
    );
  }
  if (!challenge || !entries) {
    return (
      <p role="status" className="text-xs text-[#787774] dark:text-[#9B9A97]">
        {t("challenges.loading")}
      </p>
    );
  }
  const open = Date.parse(challenge.deadline) > now;

  return (
    <article className="space-y-6">
      <Link
        to="/challenges"
        className="inline-block text-xs font-medium text-[#787774] underline underline-offset-4 hover:text-[#111111] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
      >
        ← {t("challenges.allChallenges")}
      </Link>
      <header className={`${panel} space-y-3 wrap-anywhere`}>
        <h1 className="font-editorial text-3xl font-medium text-[#111111] dark:text-[#F5F4F0]">{challenge.title}</h1>
        <Deadline deadline={challenge.deadline} now={now} />
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-[#2F3437] dark:text-[#D5D4D0]">
          {challenge.brief}
        </p>
      </header>
      {open &&
        !loading &&
        !isBanned &&
        (session ? (
          <SubmitEntry
            key={session.user.id}
            challengeId={id}
            userId={session.user.id}
            onSubmitted={() => setRetry((value) => value + 1)}
          />
        ) : (
          <Link to="/login" className={button}>
            {t("challenges.signInToSubmit")}
          </Link>
        ))}
      <section className="space-y-3">
        <h2 className="font-editorial text-xl font-medium text-[#111111] dark:text-[#F5F4F0]">
          {t("challenges.entriesTitle")}
        </h2>
        {entries.length === 0 && <EmptyState title={t("challenges.noEntries")} />}
        <ul className="grid gap-3 sm:grid-cols-2">
          {entries.slice(0, limit).map(({ project, project_id }) => (
            <li key={project_id} className={`${panel} min-w-0 space-y-3 wrap-anywhere`}>
              <h3 className="font-semibold text-[#111111] dark:text-[#F5F4F0]">
                <Link className="hover:underline" to={`/projects/${project_id}`}>
                  {project.content.title}
                </Link>
              </h3>
              <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-[#346538] dark:text-[#A3CFA7]">
                <Link to={`/projects/${project_id}`} className="underline underline-offset-4">
                  {t("challenges.viewProject")}
                </Link>
                {webUrl(project.demo_url) && (
                  <a href={webUrl(project.demo_url)!} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                    Demo
                  </a>
                )}
                {webUrl(project.repo_url) && (
                  <a href={webUrl(project.repo_url)!} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                    Repo
                  </a>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs text-[#787774] dark:text-[#9B9A97]">
                <LikeButton contentId={project_id} label={t("challenges.voteProject")} />
                <span>{t("challenges.projectLikes")}</span>
              </div>
            </li>
          ))}
        </ul>
        {entries.length > limit && (
          <button type="button" className={button} onClick={() => setLimit((value) => value + PAGE_SIZE)}>
            {t("challenges.loadMoreEntries")}
          </button>
        )}
      </section>
    </article>
  );
}

function SubmitEntry({
  challengeId,
  userId,
  onSubmitted,
}: {
  challengeId: string;
  userId: string;
  onSubmitted: () => void;
}) {
  const { t } = useTranslation();
  const [projects, setProjects] = useState<Project[]>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string }>();
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    void supabase
      .from("content_items")
      .select("id,title,projects!inner(repo_url,demo_url)")
      .eq("author_id", userId)
      .eq("kind", "project")
      .eq("is_draft", false)
      .order("title")
      .order("id")
      .overrideTypes<Array<Project & { projects: { repo_url: string | null; demo_url: string | null } }>, { merge: false }>()
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setMessage({ error: true, text: t("challenges.projectsLoadError") });
        else setProjects((data ?? []).filter(({ projects }) => webUrl(projects.repo_url) || webUrl(projects.demo_url)));
      });
    return () => {
      active = false;
    };
  }, [userId, retry, t]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const projectId = String(new FormData(form).get("project") ?? "");
    if (!projectId || busy) return;
    setBusy(true);
    const { error } = await supabase
      .from("challenge_entries")
      .insert({ challenge_id: challengeId, project_id: projectId });
    setBusy(false);
    if (error) {
      setMessage({
        error: true,
        text: error.code === "23505" ? t("challenges.duplicateEntry") : t("challenges.submitError"),
      });
      return;
    }
    form.reset();
    setMessage({ error: false, text: t("challenges.submitSuccess") });
    onSubmitted();
  }

  return (
    <form onSubmit={submit} className={`${panel} space-y-3 text-[#111111] dark:text-[#F5F4F0]`}>
      <h2 className="text-sm font-semibold">{t("challenges.submitTitle")}</h2>
      {projects?.length ? (
        <div className="flex flex-wrap items-end gap-2">
          <label className="grid min-w-0 grow gap-1 text-xs font-medium text-[#2F3437] dark:text-[#D5D4D0]">
            <span>{t("challenges.yourProject")}</span>
            <select className={field} name="project" required defaultValue="">
              <option value="" disabled>
                {t("challenges.selectProject")}
              </option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className={button} disabled={busy}>
            {busy ? t("challenges.submitting") : t("challenges.submitButton")}
          </button>
        </div>
      ) : projects ? (
        <p className="text-xs text-[#787774] dark:text-[#9B9A97]">
          {t("challenges.needProject")}{" "}
          <Link to="/projects/new" className="font-medium text-[#111111] underline dark:text-[#F5F4F0]">
            {t("challenges.postProjectLink")}
          </Link>
        </p>
      ) : message?.error ? (
        <button
          type="button"
          className="btn-secondary px-3 py-1.5 text-xs"
          onClick={() => {
            setMessage(undefined);
            setRetry((value) => value + 1);
          }}
        >
          {t("actions.retry")}
        </button>
      ) : (
        <p role="status" className="text-xs text-[#787774] dark:text-[#9B9A97]">
          {t("challenges.loadingProjects")}
        </p>
      )}
      {message && (
        <p
          role={message.error ? "alert" : "status"}
          className={`text-xs ${message.error ? "text-[#9F2F2D] dark:text-[#F5B5B7]" : "text-[#346538] dark:text-[#A3CFA7]"}`}
        >
          {message.text}
        </p>
      )}
    </form>
  );
}
