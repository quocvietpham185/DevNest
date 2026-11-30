import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { fetchCommunityOverview, fetchFeed, type CommunityOverview, type ContentKind, type FeedItem } from "../lib/content";
import { fetchUserFollowedTags } from "../lib/social";
import { useSession } from "../hooks/useSession";
import { useAccountStatus } from "../hooks/useAccountStatus";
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
  const { isAdmin } = useAccountStatus();
  const [params, setParams] = useSearchParams();
  const tag = params.get("tag") ?? undefined;
  const kind = parseKind(params.get("kind"));
  const followingOnly = Boolean(session) && !tag && params.get("scope") === "following";

  const userId = session?.user.id;
  const [followedState, setFollowedState] = useState<{ userId: string; tags: string[] }>();
  const [overview, setOverview] = useState<CommunityOverview | null>(null);

  useEffect(() => {
    let active = true;
    fetchCommunityOverview()
      .then((data) => {
        if (active) setOverview(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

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
  const totalPosts = overview
    ? overview.byKind.post + overview.byKind.project + overview.byKind.question + overview.byKind.repo
    : null;

  return (
    <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_18.5rem] lg:items-start lg:gap-8">
      <div className="flex min-w-0 flex-col gap-4">
        <section className="relative overflow-hidden rounded-3xl border border-accent-100 bg-gradient-to-br from-white via-accent-50 to-[#e7efe3] px-6 py-7 dark:border-zinc-800 dark:from-zinc-950 dark:via-zinc-950 dark:to-accent-700/20 sm:px-8 sm:py-9">
          <div aria-hidden="true" className="absolute -right-10 -top-16 h-48 w-48 rounded-full border-[24px] border-accent-500/5 dark:border-accent-400/10" />
          <div className="relative max-w-lg">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-600 dark:text-accent-400">Cộng đồng lập trình viên</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 sm:text-4xl">
              Chia sẻ điều bạn đang xây dựng.
            </h1>
            <p className="mt-3 text-sm leading-6 text-zinc-600 dark:text-zinc-400 sm:text-base">
              Khám phá bài viết kỹ thuật, dự án thực tế, hỏi đáp Q&amp;A và repository mã nguồn mở từ cộng đồng DevNest.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                to="/blog/new"
                className="inline-flex items-center gap-2 rounded-full bg-accent-500 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-600"
              >
                Chia sẻ bài viết <span aria-hidden="true">↗</span>
              </Link>
              <Link
                to="/projects/new"
                className="inline-flex items-center rounded-full border border-zinc-300 bg-white/80 px-4 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:bg-white dark:border-zinc-700 dark:bg-zinc-900/70 dark:text-zinc-200 dark:hover:bg-zinc-900"
              >
                Đăng Project
              </Link>
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo loại nội dung">
            {KIND_FILTERS.map((filter) => {
              const active = (kind ?? "all") === filter.value;
              const count =
                filter.value === "all"
                  ? totalPosts
                  : overview
                    ? overview.byKind[filter.value]
                    : null;
              return (
                <button
                  key={filter.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateParams({ kind: filter.value === "all" ? null : filter.value })}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                    active
                      ? "bg-accent-500 text-white"
                      : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                  }`}
                >
                  <span>{filter.label}</span>
                  {count !== null && (
                    <span className={`text-xs ${active ? "text-white/80" : "text-zinc-400 dark:text-zinc-500"}`}>
                      {count}
                    </span>
                  )}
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

      <aside className="flex flex-col gap-4 lg:sticky lg:top-6">
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">Tổng quan cộng đồng</h2>
          <div className="mt-3 grid grid-cols-2 gap-2.5 text-center">
            <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900">
              <p className="text-lg font-bold text-zinc-950 dark:text-zinc-50">{totalPosts ?? "–"}</p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Nội dung</p>
            </div>
            <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900">
              <p className="text-lg font-bold text-zinc-950 dark:text-zinc-50">{overview?.members ?? "–"}</p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Thành viên</p>
            </div>
            <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900">
              <p className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{overview?.byKind.post ?? "–"}</p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Bài viết</p>
            </div>
            <div className="rounded-xl bg-zinc-50 p-3 dark:bg-zinc-900">
              <p className="text-lg font-bold text-amber-600 dark:text-amber-400">{overview?.byKind.question ?? "–"}</p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Câu hỏi Q&amp;A</p>
            </div>
          </div>
        </section>

        {overview && overview.popularTags.length > 0 && (
          <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
            <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">Chủ đề nổi bật</h2>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {overview.popularTags.map((t) => {
                const active = tag === t.name;
                return (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => updateParams({ tag: active ? null : t.name })}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                      active
                        ? "bg-accent-500 text-white"
                        : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                    }`}
                  >
                    #{t.name} <span className="opacity-60">({t.count})</span>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        <section className="rounded-2xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-950">
          <h2 className="text-sm font-semibold text-zinc-950 dark:text-zinc-50">Đóng góp nhanh</h2>
          <div className="mt-3 flex flex-col gap-2 text-sm">
            <Link to="/blog/new" className="rounded-xl border border-zinc-200 px-3 py-2 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900">
              ✍️ Viết bài kỹ thuật
            </Link>
            <Link to="/projects/new" className="rounded-xl border border-zinc-200 px-3 py-2 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900">
              🚀 Giới thiệu Project
            </Link>
            <Link to="/questions/new" className="rounded-xl border border-zinc-200 px-3 py-2 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900">
              💬 Đặt câu hỏi Q&amp;A
            </Link>
            <Link to="/share-repo" className="rounded-xl border border-zinc-200 px-3 py-2 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900">
              📦 Chia sẻ GitHub Repo
            </Link>
            {isAdmin && (
              <Link to="/admin" className="rounded-xl border border-accent-300 bg-accent-50 px-3 py-2 font-medium text-accent-700 hover:bg-accent-100 dark:border-accent-800 dark:bg-accent-950/40 dark:text-accent-300">
                🛡️ Bảng điều khiển Admin
              </Link>
            )}
          </div>
        </section>
      </aside>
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
