import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { EmptyState, ErrorState } from "../components/EmptyState";
import { useSession } from "../hooks/useSession";
import { fetchFeed, type FeedItem } from "../lib/content";
import { ProjectTasks } from "../components/ProjectTasks";

const PAGE_SIZE = 20;
const NEW_PROJECT_URL = "/projects/new?recruiting=1";
const buttonClass = "inline-flex min-h-10 items-center justify-center rounded-full bg-accent-600 px-4 text-sm font-medium text-white hover:bg-accent-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-500";

function tagUrl(tag: string) {
  return `/collaborations?${new URLSearchParams({ tag })}`;
}

export function Collaborations() {
  const [params, setParams] = useSearchParams();
  const tag = params.get("tag")?.trim().replace(/^#/, "").toLowerCase() || "";
  const tasksView = params.get("view") === "tasks";
  const { session, loading } = useSession();

  function filterByTag(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("tag");
    const nextTag = String(value ?? "").trim().replace(/^#/, "").toLowerCase();
    setParams(nextTag ? { tag: nextTag } : {});
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-5 rounded-3xl border border-accent-100 bg-accent-50 p-6 sm:p-8 dark:border-zinc-800 dark:bg-zinc-950">
        <div className="max-w-xl">
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">Tìm cộng tác</h1>
          <p className="mt-3 text-sm leading-6 text-zinc-700 sm:text-base dark:text-zinc-300">
            Tìm dự án đang cần người hỗ trợ và trao đổi trực tiếp với tác giả qua bình luận.
          </p>
        </div>
        {!loading && (
          <Link to={session ? NEW_PROJECT_URL : "/login"} className={buttonClass}>
            {session ? "Đăng dự án tìm người" : "Đăng nhập để đăng dự án"}
          </Link>
        )}
      </header>

      <nav aria-label="Tìm cộng tác" className="flex flex-wrap gap-2 text-sm font-medium">
        <Link to={tag ? tagUrl(tag) : "/collaborations"} aria-current={tasksView ? undefined : "page"} className={tasksView ? "px-4 py-2 underline dark:text-zinc-200" : buttonClass}>Dự án tuyển cộng tác</Link>
        <Link to={`/collaborations?${new URLSearchParams({ view: "tasks", ...(tag ? { tag } : {}) })}`} aria-current={tasksView ? "page" : undefined} className={tasksView ? buttonClass : "px-4 py-2 underline dark:text-zinc-200"}>Việc nhỏ</Link>
      </nav>

      {tasksView ? <ProjectTasks /> : (
        <>
          <form key={`filter:${tag}`} onSubmit={filterByTag} className="flex flex-wrap items-end gap-2">
            <label className="flex min-w-0 grow basis-44 flex-col gap-1.5 text-sm font-medium text-zinc-800 sm:max-w-xs dark:text-zinc-200">
              Công nghệ
              <input
                name="tag"
                type="search"
                defaultValue={tag}
                placeholder="Ví dụ: react"
                className="min-h-10 w-full rounded-xl border border-zinc-300 bg-white px-3 focus-visible:outline-2 focus-visible:outline-accent-500 dark:border-zinc-700 dark:bg-zinc-950"
              />
            </label>
            <button type="submit" className={buttonClass}>Lọc</button>
            {tag && <Link to="/collaborations" className="inline-flex min-h-10 items-center px-2 text-sm underline dark:text-zinc-200">Bỏ lọc</Link>}
          </form>

          <RecruitingProjects key={`projects:${tag}`} tag={tag} />
        </>
      )}
    </div>
  );
}

function RecruitingProjects({ tag }: { tag: string }) {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [offset, setOffset] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [request, setRequest] = useState(0);
  const [error, setError] = useState(false);

  useEffect(() => {
    let current = true;
    fetchFeed({ recruiting: true, tag: tag || undefined, limit: PAGE_SIZE, offset })
      .then((page) => {
        if (!current) return;
        setItems((previous) => {
          const seen = new Set(previous.map((item) => item.id));
          return [...previous, ...page.filter((item) => !seen.has(item.id))];
        });
        setHasMore(page.length === PAGE_SIZE);
      })
      .catch(() => { if (current) setError(true); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [tag, offset, request]);

  function loadNextPage() {
    setLoading(true);
    setError(false);
    if (error) setRequest((previous) => previous + 1);
    else setOffset((previous) => previous + PAGE_SIZE);
  }

  return (
    <>
      {items.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <li key={item.id} className="flex min-w-0 flex-col gap-3 rounded-2xl border border-zinc-200 bg-white p-5 wrap-anywhere dark:border-zinc-800 dark:bg-zinc-950">
              <h2 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                <Link to={`/projects/${item.id}`} className="underline-offset-4 hover:underline focus-visible:underline">{item.title}</Link>
              </h2>
              {item.author && (
                <Link to={`/u/${encodeURIComponent(item.author.username)}`} className="self-start text-sm text-zinc-600 hover:underline dark:text-zinc-400">
                  @{item.author.username}
                </Link>
              )}
              {item.excerpt && <p className="line-clamp-3 text-sm leading-6 text-zinc-700 dark:text-zinc-300">{item.excerpt}</p>}
              {item.tags.length > 0 && (
                <ul aria-label="Công nghệ của dự án" className="mt-auto flex flex-wrap gap-2 pt-1">
                  {item.tags.map((technology) => (
                    <li key={technology}>
                      <Link to={tagUrl(technology)} className="inline-block rounded-full bg-accent-50 px-2.5 py-1 text-xs font-medium text-accent-700 hover:underline dark:bg-accent-700/20 dark:text-accent-400">
                        #{technology}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}
      {loading && <p role="status" className="text-sm text-zinc-600 dark:text-zinc-400">Đang tải dự án...</p>}
      {error && <div role="alert"><ErrorState message="Không tải được danh sách dự án. Vui lòng thử lại." /></div>}
      {!loading && !error && items.length === 0 && (
        <EmptyState
          title={tag ? `Chưa có dự án tuyển cộng tác viên với #${tag}` : "Chưa có dự án tuyển cộng tác viên"}
          hint={tag ? "Thử một công nghệ khác hoặc bỏ lọc để xem tất cả." : "Đăng dự án của bạn để tìm người cùng tham gia."}
        />
      )}
      {!loading && (error || (hasMore && items.length > 0)) && (
        <button type="button" onClick={loadNextPage} className={`${buttonClass} self-center`}>
          {error ? "Thử lại" : "Tải thêm dự án"}
        </button>
      )}
    </>
  );
}
