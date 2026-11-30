import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { fetchFeed, type FeedItem } from "../lib/content";
import { ContentCard } from "../components/ContentCard";
import { EmptyState, ErrorState } from "../components/EmptyState";
import { FollowTagButton } from "../components/FollowTagButton";

const PAGE_SIZE = 20;

export function Home() {
  const [params, setParams] = useSearchParams();
  const tag = params.get("tag") ?? undefined;
  return <HomeFeed key={tag} tag={tag} clearTag={() => setParams({})} />;
}

function HomeFeed({ tag, clearTag }: { tag?: string; clearTag: () => void }) {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

  useEffect(() => {
    fetchFeed({ tag, limit: PAGE_SIZE, offset: 0 })
      .then((page) => {
        setItems(page);
        setHasMore(page.length === PAGE_SIZE);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Không tải được feed"))
      .finally(() => setLoading(false));
  }, [tag]);

  async function loadMore() {
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const page = await fetchFeed({ tag, limit: PAGE_SIZE, offset: items.length });
      setItems((current) => [...current, ...page]);
      setHasMore(page.length === PAGE_SIZE);
    } catch (err) {
      setLoadMoreError(err instanceof Error ? err.message : "Không tải thêm được feed");
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="relative overflow-hidden rounded-3xl border border-accent-100 bg-gradient-to-br from-white via-accent-50 to-[#e7efe3] px-6 py-7 dark:border-zinc-800 dark:from-zinc-950 dark:via-zinc-950 dark:to-accent-700/20 sm:px-8 sm:py-9">
        <div aria-hidden="true" className="absolute -right-10 -top-16 h-48 w-48 rounded-full border-[24px] border-accent-500/5 dark:border-accent-400/10" />
        <div className="relative max-w-lg">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-600 dark:text-accent-400">Cộng đồng lập trình viên</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-4xl">
            Chia sẻ điều bạn đang xây dựng.
          </h1>
          <p className="mt-3 text-sm leading-6 text-zinc-600 dark:text-zinc-400 sm:text-base">
            Khám phá bài viết, dự án, câu hỏi và repository từ cộng đồng DevNest.
          </p>
          <Link
            to="/blog/new"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-accent-500 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
          >
            Chia sẻ bài viết <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>

      {tag && (
        <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
          Đang lọc theo <span className="font-medium text-accent-600 dark:text-accent-400">#{tag}</span>
          <FollowTagButton tag={tag} />
          <button onClick={clearTag} className="text-xs underline">
            Bỏ lọc
          </button>
        </div>
      )}

      {loading ? (
        <ul aria-label="Đang tải bảng tin" className="flex flex-col gap-4" aria-busy="true">
          {Array.from({ length: 3 }, (_, index) => (
            <li key={index} className="animate-pulse rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
              <div className="h-3 w-20 rounded-full bg-zinc-200 dark:bg-zinc-800" />
              <div className="mt-4 h-5 w-3/4 rounded-full bg-zinc-200 dark:bg-zinc-800" />
              <div className="mt-3 h-3 w-full rounded-full bg-zinc-100 dark:bg-zinc-900" />
              <div className="mt-2 h-3 w-2/3 rounded-full bg-zinc-100 dark:bg-zinc-900" />
            </li>
          ))}
        </ul>
      ) : error ? (
        <ErrorState message={error} />
      ) : items.length === 0 ? (
        <EmptyState title="Chưa có nội dung nào" hint="Là người đầu tiên đăng blog, project, câu hỏi hoặc repo!" />
      ) : (
        <ul className="flex flex-col gap-4">
          {items.map((item) => (
            <ContentCard key={item.id} item={item} />
          ))}
        </ul>
      )}
      {!loading && !error && items.length > 0 && hasMore && (
        <div className="flex flex-col items-center gap-2">
          {loadMoreError && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{loadMoreError}</p>}
          <button
            type="button"
            onClick={loadMore}
            disabled={loadingMore}
            className="rounded-full border border-zinc-300 px-5 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 disabled:cursor-wait disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            {loadingMore ? "Đang tải..." : loadMoreError ? "Thử tải lại" : "Tải thêm"}
          </button>
        </div>
      )}
    </div>
  );
}
