import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { fetchFeed, type FeedItem } from "../lib/content";
import { ContentCard } from "./ContentCard";
import { EmptyState, ErrorState } from "./EmptyState";

const PAGE_SIZE = 20;
const fieldClass = "min-h-10 rounded-xl border border-zinc-300 bg-white px-3 text-sm text-zinc-900 focus-visible:outline-2 focus-visible:outline-accent-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50";
const buttonClass = "min-h-10 rounded-full border border-zinc-300 px-4 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800";

function technologyTag(value: string) {
  return value.trim().replace(/^#/, "").trim().toLowerCase();
}

function queueParams(tag: string, oldestFirst: boolean, page = 1) {
  const params = new URLSearchParams({ view: "help" });
  if (tag) params.set("tag", tag);
  if (oldestFirst) params.set("sort", "oldest");
  if (page > 1) params.set("page", String(page));
  return params;
}

function queueUrl(tag: string, oldestFirst: boolean, page = 1) {
  return `/questions?${queueParams(tag, oldestFirst, page)}`;
}

export function HelpQueue() {
  const [params, setParams] = useSearchParams();
  const tag = technologyTag(params.get("tag") ?? "");
  const oldestFirst = params.get("sort") === "oldest";
  const requestedPage = Number(params.get("page"));
  const page = Number.isSafeInteger(requestedPage * PAGE_SIZE) && Number.isInteger(requestedPage) && requestedPage > 0
    ? requestedPage
    : 1;

  function applyFilter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("tag");
    setParams(queueParams(technologyTag(String(value ?? "")), oldestFirst));
  }

  return (
    <>
      <form key={`filter:${tag}`} onSubmit={applyFilter} className="flex flex-wrap items-end gap-3 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
        <label className="flex min-w-0 grow basis-44 flex-col gap-1.5 text-sm font-medium text-zinc-800 sm:grow-0 dark:text-zinc-200">
          Công nghệ
          <input type="search" name="tag" defaultValue={tag} placeholder="Ví dụ: react" className={fieldClass} />
        </label>
        <button type="submit" className={buttonClass}>Lọc</button>
        {tag && (
          <Link to={queueUrl("", oldestFirst)} className="inline-flex min-h-10 items-center text-sm underline dark:text-zinc-200">
            Bỏ lọc
          </Link>
        )}
        <label className="flex flex-col gap-1.5 text-sm font-medium text-zinc-800 sm:ml-auto dark:text-zinc-200">
          Sắp xếp
          <select
            value={oldestFirst ? "oldest" : "newest"}
            onChange={(event) => setParams(queueParams(tag, event.target.value === "oldest"))}
            className={fieldClass}
          >
            <option value="newest">Mới nhất</option>
            <option value="oldest">Chờ lâu nhất</option>
          </select>
        </label>
      </form>
      <HelpResults key={`results:${queueParams(tag, oldestFirst, page)}`} tag={tag} oldestFirst={oldestFirst} page={page} />
    </>
  );
}

function HelpResults({ tag, oldestFirst, page }: { tag: string; oldestFirst: boolean; page: number }) {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    fetchFeed({ unanswered: true, tag: tag || undefined, oldestFirst, limit: PAGE_SIZE + 1, offset: (page - 1) * PAGE_SIZE })
      .then((results) => {
        if (!active) return;
        setItems(results.slice(0, PAGE_SIZE));
        setHasNextPage(results.length > PAGE_SIZE);
        setStatus("ready");
      })
      .catch(() => { if (active) setStatus("error"); });
    return () => { active = false; };
  }, [tag, oldestFirst, page, attempt]);

  if (status === "loading") return <p role="status" className="text-sm text-zinc-600 dark:text-zinc-400">Đang tải câu hỏi…</p>;
  if (status === "error") {
    return (
      <div className="flex flex-col items-start gap-2">
        <div role="alert"><ErrorState message="Không tải được câu hỏi cần trợ giúp." /></div>
        <button type="button" className={buttonClass} onClick={() => { setStatus("loading"); setAttempt((current) => current + 1); }}>
          Thử lại
        </button>
      </div>
    );
  }

  return (
    <>
      {items.length ? (
        <ul className="flex flex-col gap-4">
          {items.map((item) => <ContentCard key={item.id} item={item} tagLink={(technology) => queueUrl(technology, oldestFirst)} />)}
        </ul>
      ) : (
        <EmptyState
          title={page > 1 ? "Trang này không còn câu hỏi" : "Chưa có câu hỏi nào đang chờ câu trả lời"}
          hint={page === 1 && tag ? "Thử một công nghệ khác hoặc bỏ lọc." : undefined}
        />
      )}
      {(page > 1 || hasNextPage) && (
        <nav aria-label="Phân trang câu hỏi cần trợ giúp" className="flex flex-wrap items-center justify-center gap-3 text-sm text-zinc-600 dark:text-zinc-400">
          {page > 1 && <Link to={queueUrl(tag, oldestFirst, page - 1)} className="underline">Trang trước</Link>}
          <span>Trang {page}</span>
          {hasNextPage && <Link to={queueUrl(tag, oldestFirst, page + 1)} className="underline">Trang sau</Link>}
        </nav>
      )}
    </>
  );
}
