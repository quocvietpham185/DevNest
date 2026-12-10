import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { fetchFeed, type FeedItem } from "../lib/content";
import { ContentCard } from "../components/ContentCard";
import { EmptyState, ErrorState } from "../components/EmptyState";
import { HelpQueue } from "../components/HelpQueue";

export function QuestionList() {
  const [params] = useSearchParams();
  const needsHelp = params.get("view") === "help";
  const viewClass = (active: boolean) =>
    `rounded-full px-4 py-2 text-sm font-medium ${active
      ? "bg-accent-600 text-white"
      : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"}`;

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold text-zinc-950 dark:text-zinc-50">Hỏi đáp / Thảo luận</h1>
        <Link
          to="/questions/new"
          className="rounded-full bg-accent-500 px-4 py-1.5 text-sm font-medium text-white hover:bg-accent-600"
        >
          Đặt câu hỏi
        </Link>
      </header>
      <nav aria-label="Danh sách hỏi đáp" className="flex flex-wrap gap-2">
        <Link to="/questions" aria-current={needsHelp ? undefined : "page"} className={viewClass(!needsHelp)}>
          Tất cả
        </Link>
        <Link to="/questions?view=help" aria-current={needsHelp ? "page" : undefined} className={viewClass(needsHelp)}>
          Cần trợ giúp
        </Link>
      </nav>
      {needsHelp ? <HelpQueue /> : <AllQuestions />}
    </div>
  );
}

function AllQuestions() {
  const [sort, setSort] = useState<"newest" | "answers">("newest");
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchFeed({ kind: "question" })
      .then(setItems)
      .catch((err) => setError(err instanceof Error ? err.message : "Không tải được câu hỏi"))
      .finally(() => setLoading(false));
  }, []);

  const sortedItems = useMemo(
    () =>
      sort === "answers"
        ? [...items].sort((a, b) => (b.answerCount ?? 0) - (a.answerCount ?? 0))
        : items,
    [items, sort],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2 text-sm">
        <button
          type="button"
          onClick={() => setSort("newest")}
          className={sort === "newest" ? "font-medium text-accent-600" : "text-zinc-500"}
        >
          Mới nhất
        </button>
        <button
          type="button"
          onClick={() => setSort("answers")}
          className={sort === "answers" ? "font-medium text-accent-600" : "text-zinc-500"}
        >
          Nhiều câu trả lời
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">Đang tải...</p>
      ) : error ? (
        <ErrorState message={error} />
      ) : items.length === 0 ? (
        <EmptyState title="Chưa có câu hỏi nào" hint="Đặt câu hỏi đầu tiên cho cộng đồng!" />
      ) : (
        <ul className="flex flex-col gap-4">
          {sortedItems.map((item) => (
            <ContentCard key={item.id} item={item} />
          ))}
        </ul>
      )}
    </div>
  );
}
