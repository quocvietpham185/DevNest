import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { fetchFeed, type ContentKind, type FeedItem } from "../lib/content";
import { fetchUserFollowedTags } from "../lib/social";
import { useSession } from "../hooks/useSession";
import { ContentCard } from "../components/ContentCard";
import { EmptyState, ErrorState } from "../components/EmptyState";
import { FollowTagButton } from "../components/FollowTagButton";

const PAGE_SIZE = 20;

const KIND_FILTERS: { value: ContentKind | "all"; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "post", label: "Blog" },
  { value: "project", label: "Project" },
  { value: "question", label: "Q&A" },
  { value: "repo", label: "Repo" },
];

function parseKind(raw: string | null): ContentKind | undefined {
  if (raw === "post" || raw === "project" || raw === "question" || raw === "repo") return raw;
  return undefined;
}

export function Home() {
  const { session } = useSession();
  const [params, setParams] = useSearchParams();
  const tag = params.get("tag") ?? undefined;
  const kind = parseKind(params.get("kind"));
  const followingOnly = Boolean(session) && !tag && params.get("scope") === "following";

  const userId = session?.user.id;
  const [followedState, setFollowedState] = useState<{ userId: string; tags: string[] }>();

  useEffect(() => {
    if (!userId) return;
    let active = true;
    const loadTags = () => {
      fetchUserFollowedTags(userId)
        .then((tags) => {
          if (active) setFollowedState({ userId, tags });
        })
        .catch(() => {
          if (active) setFollowedState({ userId, tags: [] });
        });
    };
    const handleUpdated = (event: Event) => {
      const custom = event as CustomEvent<string[] | undefined>;
      if (Array.isArray(custom.detail)) {
        if (active) setFollowedState({ userId, tags: custom.detail });
      } else {
        loadTags();
      }
    };
    loadTags();
    window.addEventListener("devnest:followed-tags-updated", handleUpdated);
    return () => {
      active = false;
      window.removeEventListener("devnest:followed-tags-updated", handleUpdated);
    };
  }, [userId]);

  const followedTagsLoaded = Boolean(userId && followedState?.userId === userId);
  const followedTags = followedTagsLoaded ? (followedState?.tags ?? []) : [];

  function updateParams(updates: { tag?: string | null; kind?: ContentKind | null; scope?: "following" | null }) {
    const next = new URLSearchParams(params);
    if ("tag" in updates) {
      if (updates.tag) {
        next.set("tag", updates.tag);
        next.delete("scope");
      } else {
        next.delete("tag");
      }
    }
    if ("kind" in updates) {
      if (updates.kind) next.set("kind", updates.kind);
      else next.delete("kind");
    }
    if ("scope" in updates) {
      if (updates.scope) {
        next.set("scope", updates.scope);
        next.delete("tag");
      } else {
        next.delete("scope");
      }
    }
    setParams(next);
  }

  const activeTags = followingOnly ? followedTags : undefined;
  const feedKey = `${kind ?? "all"}|${tag ?? ""}|${followingOnly ? `following:${followedTags.join(",")}` : "all"}`;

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

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo loại nội dung">
          {KIND_FILTERS.map((filter) => {
            const active = (kind ?? "all") === filter.value;
            return (
              <button
                key={filter.value}
                type="button"
                aria-pressed={active}
                onClick={() => updateParams({ kind: filter.value === "all" ? null : filter.value })}
                className={`rounded-full px-3.5 py-1 text-sm font-medium transition-colors ${
                  active
                    ? "bg-accent-500 text-white"
                    : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                }`}
              >
                {filter.label}
              </button>
            );
          })}
        </div>

        {session && followedTagsLoaded && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-zinc-500 dark:text-zinc-400">Chủ đề của bạn:</span>
            {followedTags.length > 0 ? (
              <>
                <button
                  type="button"
                  aria-pressed={followingOnly}
                  onClick={() => updateParams({ scope: followingOnly ? null : "following" })}
                  className={`rounded-full px-3 py-1 font-medium transition-colors ${
                    followingOnly
                      ? "bg-accent-500 text-white"
                      : "border border-accent-200 bg-accent-50 text-accent-700 hover:bg-accent-100 dark:border-accent-800 dark:bg-accent-950/40 dark:text-accent-300"
                  }`}
                >
                  Đang theo dõi
                </button>
                {followedTags.map((followedTag) => {
                  const active = tag === followedTag;
                  return (
                    <button
                      key={followedTag}
                      type="button"
                      aria-pressed={active}
                      onClick={() => updateParams({ tag: active ? null : followedTag })}
                      className={`rounded-full px-2.5 py-1 font-medium transition-colors ${
                        active
                          ? "bg-accent-500 text-white"
                          : "border border-zinc-200 bg-white text-zinc-600 hover:border-zinc-300 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:border-zinc-700"
                      }`}
                    >
                      #{followedTag}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent("devnest:open-onboarding"))}
                  className="text-zinc-500 underline hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                >
                  Tùy chỉnh
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent("devnest:open-onboarding"))}
                className="rounded-full border border-dashed border-accent-400 px-3 py-1 font-medium text-accent-600 hover:bg-accent-50 dark:text-accent-400 dark:hover:bg-accent-950/30"
              >
                + Chọn 3–5 chủ đề quan tâm
              </button>
            )}
          </div>
        )}
      </div>

      {tag && (
        <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
          Đang lọc theo <span className="font-medium text-accent-600 dark:text-accent-400">#{tag}</span>
          <FollowTagButton tag={tag} />
          <button type="button" onClick={() => updateParams({ tag: null })} className="text-xs underline">
            Bỏ lọc
          </button>
        </div>
      )}

      {followingOnly && followedTagsLoaded && followedTags.length === 0 ? (
        <EmptyState
          title="Bạn chưa theo dõi chủ đề nào"
          hint="Chọn 3–5 chủ đề quan tâm để lọc bảng tin dành riêng cho bạn."
        />
      ) : (
        <HomeFeed
          key={feedKey}
          tag={tag}
          tags={activeTags}
          kind={kind}
          waitingForTags={followingOnly && !followedTagsLoaded}
        />
      )}
    </div>
  );
}

function HomeFeed({
  tag,
  tags,
  kind,
  waitingForTags,
}: {
  tag?: string;
  tags?: string[];
  kind?: ContentKind;
  waitingForTags?: boolean;
}) {
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

  useEffect(() => {
    if (waitingForTags) return;
    let active = true;
    fetchFeed({ tag, tags, kind, limit: PAGE_SIZE, offset: 0 })
      .then((page) => {
        if (!active) return;
        setItems(page);
        setHasMore(page.length === PAGE_SIZE);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Không tải được feed");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tag, tags, kind, waitingForTags]);

  async function loadMore() {
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const page = await fetchFeed({ tag, tags, kind, limit: PAGE_SIZE, offset: items.length });
      setItems((current) => {
        const seen = new Set(current.map((item) => item.id));
        return [...current, ...page.filter((item) => !seen.has(item.id))];
      });
      setHasMore(page.length === PAGE_SIZE);
    } catch (err) {
      setLoadMoreError(err instanceof Error ? err.message : "Không tải thêm được feed");
    } finally {
      setLoadingMore(false);
    }
  }

  if (loading) {
    return (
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
    );
  }

  if (error) return <ErrorState message={error} />;

  if (items.length === 0) {
    return <EmptyState title="Chưa có nội dung nào" hint="Là người đầu tiên đăng blog, project, câu hỏi hoặc repo!" />;
  }

  return (
    <>
      <ul className="flex flex-col gap-4">
        {items.map((item) => (
          <ContentCard key={item.id} item={item} />
        ))}
      </ul>
      {hasMore && (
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
    </>
  );
}
