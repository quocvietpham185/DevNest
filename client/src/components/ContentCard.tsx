import { Link } from "react-router-dom";
import type { FeedItem } from "../lib/content";
import { TagPill } from "./TagPill";

const KIND_LABEL: Record<FeedItem["kind"], string> = {
  post: "Blog",
  project: "Project",
  repo: "Repo",
  question: "Q&A",
};

const KIND_BADGE_CLASS: Record<FeedItem["kind"], string> = {
  post: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
  project: "bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300",
  question: "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300",
  repo: "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300",
};

const KIND_PATH: Record<FeedItem["kind"], string> = {
  post: "blog",
  project: "projects",
  repo: "repos",
  question: "questions",
};

const PROJECT_STATUS_LABEL: Record<string, string> = {
  in_progress: "Đang phát triển",
  completed: "Hoàn thành",
  looking_for_collaborators: "Tìm cộng tác viên",
};

const QUESTION_STATUS_LABEL: Record<string, string> = {
  open: "Chưa giải quyết",
  resolved: "Đã giải quyết",
};

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
  } catch {
    return "";
  }
}

export function ContentCard({ item, tagLink }: { item: FeedItem; tagLink?: (tag: string) => string }) {
  const href = `/${KIND_PATH[item.kind]}/${item.id}`;
  const statusLabel =
    item.kind === "project" ? PROJECT_STATUS_LABEL[item.status ?? ""] : item.kind === "question" ? QUESTION_STATUS_LABEL[item.status ?? ""] : null;
  const dateLabel = formatDate(item.createdAt);

  return (
    <li className="rounded-2xl border border-zinc-200 bg-white p-5 transition-all hover:border-zinc-300 hover:shadow-sm dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide ${KIND_BADGE_CLASS[item.kind]}`}>
            {KIND_LABEL[item.kind]}
          </span>
          {statusLabel && (
            <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
              {statusLabel}
            </span>
          )}
          {item.kind === "repo" && item.language && (
            <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
              {item.language}
            </span>
          )}
          {item.kind === "repo" && typeof item.stars === "number" && (
            <span className="text-xs font-medium text-amber-600 dark:text-amber-400">★ {item.stars.toLocaleString("en-US")}</span>
          )}
        </div>
        {dateLabel && <span className="text-xs text-zinc-400 dark:text-zinc-500">{dateLabel}</span>}
      </div>

      <Link to={href} className="mt-2.5 block text-lg font-semibold leading-snug text-zinc-950 hover:text-accent-600 hover:underline dark:text-zinc-50 dark:hover:text-accent-400">
        {item.kind === "repo" && item.repoOwner ? `${item.repoOwner}/${item.repoName}` : item.title}
      </Link>

      {item.excerpt && (
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{item.excerpt}</p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-3 dark:border-zinc-900">
        <div className="flex flex-wrap items-center gap-2">
          {item.author && (
            <Link
              to={`/u/${encodeURIComponent(item.author.username)}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 hover:text-zinc-900 hover:underline dark:text-zinc-400 dark:hover:text-zinc-100"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-accent-100 text-[10px] font-bold uppercase text-accent-700 dark:bg-accent-900/50 dark:text-accent-300">
                {item.author.username.slice(0, 1)}
              </span>
              @{item.author.username}
            </Link>
          )}
          {item.tags.map((tag) => (
            <TagPill key={tag} tag={tag} to={tagLink?.(tag)} />
          ))}
        </div>

        <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
          {typeof item.likeCount === "number" && (
            <span title="Lượt thích">♥ {item.likeCount}</span>
          )}
          {typeof item.answerCount === "number" && (
            <span title={item.kind === "question" ? "Câu trả lời" : "Bình luận"}>
              💬 {item.answerCount}
            </span>
          )}
        </div>
      </div>
    </li>
  );
}
