import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../hooks/useSession";
import { supabase } from "../lib/supabaseClient";

type TaskAction = "claim" | "release" | "complete" | "reopen";
type Task = {
  id: string;
  project_id: string;
  title: string;
  description: string;
  skill: string | null;
  assignee_id: string | null;
  completed_at: string | null;
  assignee: { username: string } | null;
  project: { content: { title: string } };
};

const PAGE_SIZE = 15;
const button = "btn-secondary px-3 py-1.5 text-xs disabled:opacity-50";
const field =
  "rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] px-3 py-2 text-sm text-[#111111] outline-none transition-colors focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#F5F4F0] dark:focus:border-[#9B9A97]";

export function ProjectTasks({ project }: { project?: { id: string; authorId: string } }) {
  const { t } = useTranslation();
  const { session } = useSession();
  const memberId = session?.user.id;
  const owner = Boolean(project && memberId === project.authorId);
  const projectId = project?.id;
  const [rows, setRows] = useState<Task[] | null>(null);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [revision, setRevision] = useState(0);
  const [loadError, setLoadError] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    let active = true;
    let query = supabase
      .from("project_tasks")
      .select(
        "id, project_id, title, description, skill, assignee_id, completed_at, assignee:profiles(username), project:projects!inner(content:content_items!inner(title))",
      )
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(limit + 1);
    query = projectId ? query.eq("project_id", projectId) : query.is("completed_at", null).is("assignee_id", null);
    void query.overrideTypes<Task[], { merge: false }>().then(({ data, error }) => {
      if (!active) return;
      setLoadError(Boolean(error));
      if (!error) setRows(data ?? []);
    });
    return () => {
      active = false;
    };
  }, [projectId, limit, revision]);

  async function runAction(action: () => PromiseLike<{ error: { message: string } | null }>) {
    setBusy(true);
    setActionError(null);
    try {
      const { error } = await action();
      if (error) setActionError(error.message);
      return !error;
    } catch {
      setActionError(t("projectTasks.connectionError"));
      return false;
    } finally {
      setRevision((value) => value + 1);
      setBusy(false);
    }
  }

  async function postTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!owner || !projectId || busy) return;
    const input = new FormData(event.currentTarget);
    const title = String(input.get("title") ?? "").trim();
    const description = String(input.get("description") ?? "").trim();
    const skill = String(input.get("skill") ?? "").trim();
    if (!title || !description) {
      setActionError(t("projectTasks.missingFields"));
      return;
    }
    const saved = await runAction(() =>
      supabase.from("project_tasks").insert({ project_id: projectId, title, description, skill: skill || null }),
    );
    if (saved) setShowForm(false);
  }

  function transition(task: Task, action: TaskAction) {
    if (busy) return;
    void runAction(() => supabase.rpc("transition_project_task", { task_id: task.id, task_action: action }));
  }

  return (
    <section id="project-tasks" aria-labelledby="project-tasks-title" className="scroll-mt-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="project-tasks-title" className="font-editorial text-xl font-medium text-[#111111] dark:text-[#F5F4F0]">
            {t("projectTasks.title")}
          </h2>
          <p className="mt-1 text-xs text-[#787774] dark:text-[#9B9A97]">
            {project ? t("projectTasks.subtitleProject") : t("projectTasks.subtitleGlobal")}
          </p>
        </div>
        {owner && (
          <button
            type="button"
            aria-expanded={showForm}
            className={button}
            onClick={() => setShowForm((shown) => !shown)}
          >
            {showForm ? t("projectTasks.closeForm") : t("projectTasks.postTask")}
          </button>
        )}
      </div>

      {owner && showForm && (
        <form onSubmit={postTask} className="editorial-card grid gap-3.5 p-5">
          <label className="grid gap-1 text-xs font-medium text-[#2F3437] dark:text-[#D5D4D0]">
            <span>{t("projectTasks.taskName")}</span>
            <input className={field} name="title" required maxLength={120} />
          </label>
          <label className="grid gap-1 text-xs font-medium text-[#2F3437] dark:text-[#D5D4D0]">
            <span>{t("projectTasks.taskDescription")}</span>
            <textarea className={field} name="description" required maxLength={1500} rows={3} />
          </label>
          <label className="grid gap-1 text-xs font-medium text-[#2F3437] dark:text-[#D5D4D0]">
            <span>{t("projectTasks.taskSkill")}</span>
            <input className={field} name="skill" maxLength={40} placeholder={t("projectTasks.taskSkillPlaceholder")} />
          </label>
          <button type="submit" disabled={busy} className="btn-primary justify-self-start px-4 py-2 text-xs disabled:opacity-50">
            {t("projectTasks.postTask")}
          </button>
        </form>
      )}

      {actionError && <p role="alert" className="text-xs text-[#9F2F2D] dark:text-[#F5B5B7]">{actionError}</p>}
      {loadError && (
        <p role="alert" className="text-xs text-[#9F2F2D] dark:text-[#F5B5B7]">
          {t("projectTasks.loadError")}{" "}
          <button type="button" className="underline" onClick={() => setRevision((value) => value + 1)}>
            {t("actions.retry")}
          </button>
        </p>
      )}
      {!loadError && !rows && (
        <p role="status" className="text-xs text-[#787774] dark:text-[#9B9A97]">
          {t("projectTasks.loading")}
        </p>
      )}
      {!loadError && rows?.length === 0 && (
        <p className="rounded-[10px] border border-dashed border-[#D6D5D0] bg-white/50 p-6 text-center text-xs text-[#787774] dark:border-[#343430] dark:bg-[#191918]/40 dark:text-[#9B9A97]">
          {project ? t("projectTasks.emptyProject") : t("projectTasks.emptyGlobal")}
        </p>
      )}
      {rows && rows.length > 0 && (
        <ul className="grid gap-3">
          {rows.slice(0, limit).map((task) => {
            const done = Boolean(task.completed_at);
            const assigned = Boolean(task.assignee_id);
            const mine = assigned && task.assignee_id === memberId;
            return (
              <li key={task.id} id={`task-${task.id}`} className="editorial-card scroll-mt-6 p-5 wrap-anywhere">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-[#111111] dark:text-[#F5F4F0]">{task.title}</h3>
                  <span className="rounded-full bg-[#EDF3EC] px-2.5 py-0.5 text-[11px] font-semibold text-[#346538] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]">
                    {done
                      ? t("projectTasks.statusDone")
                      : assigned
                        ? t("projectTasks.statusInProgress")
                        : t("projectTasks.statusOpen")}
                  </span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-[#2F3437] dark:text-[#D5D4D0]">
                  {task.description}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#787774] dark:text-[#9B9A97]">
                  {task.skill && (
                    <span className="rounded-full bg-[#F7F6F3] px-2.5 py-0.5 font-mono text-[11px] dark:bg-[#232321]">
                      {task.skill}
                    </span>
                  )}
                  {task.assignee && (
                    <Link to={`/u/${encodeURIComponent(task.assignee.username)}`} className="font-medium underline">
                      @{task.assignee.username}
                    </Link>
                  )}
                  {!project && (
                    <Link className={button} to={`/projects/${task.project_id}`}>
                      {task.project.content.title} · {t("projectTasks.viewTask")}
                    </Link>
                  )}
                  {project && !memberId && !assigned && !done && (
                    <Link to="/login" className={button}>
                      {t("projectTasks.signInToClaim")}
                    </Link>
                  )}
                  {project && memberId && !owner && !assigned && !done && (
                    <button type="button" className={button} disabled={busy} onClick={() => transition(task, "claim")}>
                      {t("projectTasks.claim")}
                    </button>
                  )}
                  {mine && !done && (
                    <button type="button" className={button} disabled={busy} onClick={() => transition(task, "release")}>
                      {t("projectTasks.release")}
                    </button>
                  )}
                  {(owner || mine) && assigned && !done && (
                    <button
                      type="button"
                      className="btn-primary px-3 py-1.5 text-xs disabled:opacity-50"
                      disabled={busy}
                      onClick={() => transition(task, "complete")}
                    >
                      {t("projectTasks.complete")}
                    </button>
                  )}
                  {owner && (assigned || done) && (
                    <button type="button" className={button} disabled={busy} onClick={() => transition(task, "reopen")}>
                      {t("projectTasks.reopen")}
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {rows && rows.length > limit && (
        <button type="button" className={button} onClick={() => setLimit((value) => value + PAGE_SIZE)}>
          {t("projectTasks.loadMore")}
        </button>
      )}
    </section>
  );
}
