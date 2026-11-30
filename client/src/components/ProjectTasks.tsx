import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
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
const button = "inline-flex min-h-9 items-center rounded-full border border-zinc-300 px-3 text-sm font-medium text-zinc-800 hover:border-accent-500 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-200";
const field = "rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950";

export function ProjectTasks({ project }: { project?: { id: string; authorId: string } }) {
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
    let query = supabase.from("project_tasks")
      .select("id, project_id, title, description, skill, assignee_id, completed_at, assignee:profiles(username), project:projects!inner(content:content_items!inner(title))")
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(limit + 1);
    query = projectId ? query.eq("project_id", projectId) : query.is("completed_at", null).is("assignee_id", null);
    void query.overrideTypes<Task[], { merge: false }>().then(({ data, error }) => {
      if (!active) return;
      setLoadError(Boolean(error));
      if (!error) setRows(data ?? []);
    });
    return () => { active = false; };
  }, [projectId, limit, revision]);

  async function runAction(action: () => PromiseLike<{ error: { message: string } | null }>) {
    setBusy(true);
    setActionError(null);
    try {
      const { error } = await action();
      if (error) setActionError(error.message);
      return !error;
    } catch {
      setActionError("Không kết nối được. Vui lòng thử lại.");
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
      setActionError("Nhập tên việc và mô tả trước khi đăng.");
      return;
    }
    const saved = await runAction(() => supabase.from("project_tasks")
      .insert({ project_id: projectId, title, description, skill: skill || null }));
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
          <h2 id="project-tasks-title" className="text-xl font-semibold text-zinc-950 dark:text-zinc-50">Việc nhỏ cho người mới</h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            {project ? "Xem việc còn mở, người đang phụ trách và việc đã hoàn thành." : "Chọn một việc đang mở để bắt đầu đóng góp cho dự án."}
          </p>
        </div>
        {owner && <button type="button" aria-expanded={showForm} className={button} onClick={() => setShowForm((shown) => !shown)}>{showForm ? "Đóng biểu mẫu" : "Đăng việc"}</button>}
      </div>

      {owner && showForm && (
        <form onSubmit={postTask} className="grid gap-4 rounded-2xl border border-accent-100 bg-accent-50 p-4 text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100">
          <label className="grid gap-1 text-sm font-medium">Tên việc<input className={field} name="title" required maxLength={120} /></label>
          <label className="grid gap-1 text-sm font-medium">Mô tả và kết quả mong đợi<textarea className={field} name="description" required maxLength={1500} rows={3} /></label>
          <label className="grid gap-1 text-sm font-medium">Kỹ năng (không bắt buộc)<input className={field} name="skill" maxLength={40} placeholder="Ví dụ: React" /></label>
          <button type="submit" disabled={busy} className="min-h-10 justify-self-start rounded-full bg-accent-600 px-4 text-sm font-medium text-white disabled:opacity-50">Đăng việc</button>
        </form>
      )}
      {actionError && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{actionError}</p>}
      {loadError && <p role="alert" className="text-sm text-red-700 dark:text-red-300">Không tải được danh sách việc. <button type="button" className="underline" onClick={() => setRevision((value) => value + 1)}>Thử lại</button></p>}
      {!loadError && !rows && <p role="status" className="text-sm text-zinc-600 dark:text-zinc-400">Đang tải danh sách việc…</p>}
      {!loadError && rows?.length === 0 && <p className="rounded-2xl border border-dashed border-zinc-300 p-5 text-sm text-zinc-600 dark:border-zinc-700 dark:text-zinc-400">{project ? "Dự án chưa đăng việc nhỏ nào." : "Hiện chưa có việc nào đang mở."}</p>}
      {rows && rows.length > 0 && (
        <ul className="grid gap-3">
          {rows.slice(0, limit).map((task) => {
            const done = Boolean(task.completed_at);
            const assigned = Boolean(task.assignee_id);
            const mine = assigned && task.assignee_id === memberId;
            return (
              <li key={task.id} id={`task-${task.id}`} className="scroll-mt-6 rounded-2xl border border-zinc-200 bg-white p-4 wrap-anywhere dark:border-zinc-800 dark:bg-zinc-950">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-zinc-950 dark:text-zinc-50">{task.title}</h3>
                  <span className="rounded-full bg-accent-50 px-2 py-0.5 text-xs font-medium text-accent-700 dark:bg-accent-700/25 dark:text-accent-400">{done ? "Hoàn thành" : assigned ? "Đang làm" : "Đang mở"}</span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">{task.description}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
                  {task.skill && <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs dark:bg-zinc-800">{task.skill}</span>}
                  {task.assignee && <Link to={`/u/${encodeURIComponent(task.assignee.username)}`} className="underline">@{task.assignee.username}</Link>}
                  {!project && <Link className={button} to={`/projects/${task.project_id}`}>{task.project.content.title} · Xem việc</Link>}
                  {project && !memberId && !assigned && !done && <Link to="/login" className={button}>Đăng nhập để nhận việc</Link>}
                  {project && memberId && !owner && !assigned && !done && <button type="button" className={button} disabled={busy} onClick={() => transition(task, "claim")}>Nhận việc</button>}
                  {mine && !done && <button type="button" className={button} disabled={busy} onClick={() => transition(task, "release")}>Trả việc</button>}
                  {(owner || mine) && assigned && !done && <button type="button" className={button} disabled={busy} onClick={() => transition(task, "complete")}>Đánh dấu hoàn thành</button>}
                  {owner && (assigned || done) && <button type="button" className={button} disabled={busy} onClick={() => transition(task, "reopen")}>Mở lại</button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {rows && rows.length > limit && <button type="button" className={button} onClick={() => setLimit((value) => value + PAGE_SIZE)}>Xem thêm việc</button>}
    </section>
  );
}
