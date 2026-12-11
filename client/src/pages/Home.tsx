import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { fetchCommunityOverview, fetchFeed, type CommunityOverview, type ContentKind, type FeedItem } from "../lib/content";
import { fetchUserFollowedTags } from "../lib/social";
import { useSession } from "../hooks/useSession";
import { useAccountStatus } from "../hooks/useAccountStatus";
import { ContentCard } from "../components/ContentCard";
import { EmptyState, ErrorState } from "../components/EmptyState";
import { FollowTagButton } from "../components/FollowTagButton";
import { Reveal } from "../components/Reveal";
import {
  IconArrowRight,
  IconArrowUpRight,
  IconGitBranch,
  IconLayers,
  IconMessage,
  IconPen,
  IconShield,
} from "../components/Icons";

const PAGE_SIZE = 20;

const KIND_VALUES: (ContentKind | "all")[] = ["all", "post", "project", "question", "repo"];

function parseKind(raw: string | null): ContentKind | undefined {
  if (raw === "post" || raw === "project" || raw === "question" || raw === "repo") return raw;
  return undefined;
}

export function Home() {
  const { t } = useTranslation();
  const { session } = useSession();
  const { isAdmin } = useAccountStatus();
  const [params, setParams] = useSearchParams();
  const tag = params.get("tag") ?? undefined;
  const kind = parseKind(params.get("kind"));
  const followingOnly = Boolean(session) && !tag && params.get("scope") === "following";

  const userId = session?.user.id;
  const [followedState, setFollowedState] = useState<{ userId: string; tags: string[] }>();
  const [overview, setOverview] = useState<CommunityOverview | null>(null);

  const quickLinks = [
    { to: "/blog/new", label: t("home.quickPost"), note: t("home.quickPostNote"), icon: IconPen },
    { to: "/projects/new", label: t("home.quickProject"), note: t("home.quickProjectNote"), icon: IconLayers },
    { to: "/questions/new", label: t("home.quickQuestion"), note: t("home.quickQuestionNote"), icon: IconMessage },
    { to: "/share-repo", label: t("home.quickRepo"), note: t("home.quickRepoNote"), icon: IconGitBranch },
  ];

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
    <div className="flex flex-col gap-10">
      {/* Asymmetrical Editorial Bento Header */}
      <section className="grid gap-4 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="editorial-card hero-dot-grid relative overflow-hidden p-7 sm:p-9">
          <div className="relative max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#EDF3EC] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.07em] text-[#346538] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]">
              {t("home.heroBadge")}
            </div>
            <h1 className="font-editorial mt-4 text-4xl font-medium text-[#111111] dark:text-[#F5F4F0] sm:text-[2.75rem]">
              {t("home.heroTitle")}
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#787774] dark:text-[#9B9A97] sm:text-[15px]">
              {t("home.heroSubtitle")}
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to="/blog/new" className="btn-primary px-4 py-2.5 text-sm">
                <span>{t("home.ctaPost")}</span>
                <IconArrowUpRight className="h-4 w-4" />
              </Link>
              <Link to="/projects/new" className="btn-secondary px-4 py-2.5 text-sm">
                <span>{t("home.ctaProject")}</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Bento Metrics Cell */}
        <div className="editorial-card flex flex-col justify-between p-6">
          <div className="flex items-center justify-between border-b border-[#EAEAEA] pb-3 dark:border-[#2A2A28]">
            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#787774] dark:text-[#9B9A97]">
              {t("home.overviewTitle")}
            </h2>
            <Link
              to="/pulse"
              className="inline-flex items-center gap-1 font-mono text-[11px] font-medium text-[#2F3437] transition-colors hover:text-[#346538] dark:text-[#D5D4D0] dark:hover:text-[#A3CFA7]"
            >
              <span>{t("nav.pulse")}</span>
              <IconArrowUpRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="mt-4 grid flex-1 grid-cols-2 gap-3">
            <div className="flex flex-col justify-between rounded-[8px] border border-[#EAEAEA] bg-[#FBFBFA] p-3.5 dark:border-[#2A2A28] dark:bg-[#141413]">
              <p className="text-[11px] font-medium text-[#787774] dark:text-[#9B9A97]">{t("home.statContent")}</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#111111] dark:text-[#F5F4F0]">
                {totalPosts ?? "–"}
              </p>
            </div>
            <div className="flex flex-col justify-between rounded-[8px] border border-[#EAEAEA] bg-[#FBFBFA] p-3.5 dark:border-[#2A2A28] dark:bg-[#141413]">
              <p className="text-[11px] font-medium text-[#787774] dark:text-[#9B9A97]">{t("home.statMembers")}</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#111111] dark:text-[#F5F4F0]">
                {overview?.members ?? "–"}
              </p>
            </div>
            <div className="flex flex-col justify-between rounded-[8px] border border-[#EAEAEA] bg-[#EDF3EC]/50 p-3.5 dark:border-[#2A2A28] dark:bg-[#1E2B1F]/35">
              <p className="text-[11px] font-medium text-[#346538] dark:text-[#A3CFA7]">{t("home.statPosts")}</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#346538] dark:text-[#A3CFA7]">
                {overview?.byKind.post ?? "–"}
              </p>
            </div>
            <div className="flex flex-col justify-between rounded-[8px] border border-[#EAEAEA] bg-[#FBF3DB]/60 p-3.5 dark:border-[#2A2A28] dark:bg-[#2F2815]/35">
              <p className="text-[11px] font-medium text-[#956400] dark:text-[#E5C267]">{t("home.statQuestions")}</p>
              <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#956400] dark:text-[#E5C267]">
                {overview?.byKind.question ?? "–"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Feed + Sticky Sidebar */}
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[minmax(0,1fr)_18.5rem] lg:items-start lg:gap-8">
        <div className="flex min-w-0 flex-col gap-5">
          {/* Filter Bar */}
          <div className="flex flex-col gap-3 border-b border-[#EAEAEA] pb-4 dark:border-[#2A2A28]">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t("home.filterAria")}>
              {KIND_VALUES.map((value) => {
                const active = (kind ?? "all") === value;
                const count =
                  value === "all"
                    ? totalPosts
                    : overview
                      ? overview.byKind[value]
                      : null;
                return (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateParams({ kind: value === "all" ? null : value })}
                    className={`inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.98] ${
                      active
                        ? "bg-[#111111] text-white dark:bg-[#F5F4F0] dark:text-[#111111]"
                        : "border border-transparent bg-transparent text-[#787774] hover:bg-[#EAEAEA]/60 hover:text-[#111111] dark:text-[#9B9A97] dark:hover:bg-[#232321] dark:hover:text-[#F5F4F0]"
                    }`}
                  >
                    <span>{t(`content.kinds.${value}`)}</span>
                    {count !== null && (
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          active ? "opacity-75" : "text-[#9B9A97] dark:text-[#787774]"
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {session && followedTagsLoaded && (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-medium text-[#787774] dark:text-[#9B9A97]">{t("home.yourTopics")}</span>
                {followedTags.length > 0 ? (
                  <>
                    <button
                      type="button"
                      aria-pressed={followingOnly}
                      onClick={() => updateParams({ scope: followingOnly ? null : "following" })}
                      className={`rounded-full px-2.5 py-0.5 font-medium transition-colors ${
                        followingOnly
                          ? "bg-[#111111] text-white dark:bg-[#F5F4F0] dark:text-[#111111]"
                          : "bg-[#EDF3EC] text-[#346538] hover:bg-[#DCE7DA] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]"
                      }`}
                    >
                      {t("home.following")}
                    </button>
                    {followedTags.map((followedTag) => {
                      const active = tag === followedTag;
                      return (
                        <button
                          key={followedTag}
                          type="button"
                          aria-pressed={active}
                          onClick={() => updateParams({ tag: active ? null : followedTag })}
                          className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium transition-colors ${
                            active
                              ? "bg-[#111111] text-white dark:bg-[#F5F4F0] dark:text-[#111111]"
                              : "border border-[#EAEAEA] bg-white text-[#2F3437] hover:border-[#D6D5D0] dark:border-[#2A2A28] dark:bg-[#191918] dark:text-[#D5D4D0]"
                          }`}
                        >
                          #{followedTag}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => window.dispatchEvent(new CustomEvent("devnest:open-onboarding"))}
                      className="text-[#787774] underline underline-offset-4 transition-colors hover:text-[#111111] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
                    >
                      {t("home.customize")}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => window.dispatchEvent(new CustomEvent("devnest:open-onboarding"))}
                    className="rounded-full border border-dashed border-[#C3D6C0] bg-[#EDF3EC]/50 px-3 py-0.5 font-medium text-[#346538] transition-colors hover:bg-[#EDF3EC] dark:border-[#345A3B] dark:bg-[#1E2B1F]/40 dark:text-[#A3CFA7]"
                  >
                    {t("home.pickTopics")}
                  </button>
                )}
              </div>
            )}
          </div>

          {tag && (
            <div className="flex flex-wrap items-center gap-2.5 rounded-[8px] border border-[#EAEAEA] bg-white px-4 py-2.5 text-xs text-[#787774] dark:border-[#2A2A28] dark:bg-[#191918] dark:text-[#9B9A97]">
              <span>
                {t("home.filteringBy")}{" "}
                <span className="font-mono font-semibold text-[#111111] dark:text-[#F5F4F0]">#{tag}</span>
              </span>
              <FollowTagButton tag={tag} />
              <button
                type="button"
                onClick={() => updateParams({ tag: null })}
                className="ml-auto font-medium underline underline-offset-4 hover:text-[#111111] dark:hover:text-[#F5F4F0]"
              >
                {t("actions.removeFilter")}
              </button>
            </div>
          )}

          {followingOnly && followedTagsLoaded && followedTags.length === 0 ? (
            <EmptyState title={t("home.noFollowedTitle")} hint={t("home.noFollowedHint")} />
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

        {/* Sticky Sidebar */}
        <aside className="flex flex-col gap-5 lg:sticky lg:top-20">
          {overview && overview.popularTags.length > 0 && (
            <Reveal as="section" index={1} className="editorial-card p-5">
              <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#787774] dark:text-[#9B9A97]">
                {t("home.popularTopics")}
              </h2>
              <div className="mt-3.5 flex flex-wrap gap-1.5">
                {overview.popularTags.map((item) => {
                  const active = tag === item.name;
                  return (
                    <button
                      key={item.name}
                      type="button"
                      onClick={() => updateParams({ tag: active ? null : item.name })}
                      className={`rounded-full px-2.5 py-1 font-mono text-[11px] font-medium transition-all duration-150 active:scale-[0.97] ${
                        active
                          ? "bg-[#111111] text-white dark:bg-[#F5F4F0] dark:text-[#111111]"
                          : "bg-[#F7F6F3] text-[#2F3437] hover:bg-[#EDF3EC] hover:text-[#346538] dark:bg-[#232321] dark:text-[#D5D4D0] dark:hover:bg-[#1E2B1F] dark:hover:text-[#A3CFA7]"
                      }`}
                    >
                      #{item.name} <span className="opacity-55">({item.count})</span>
                    </button>
                  );
                })}
              </div>
            </Reveal>
          )}

          <Reveal as="section" index={2} className="editorial-card p-5">
            <h2 className="text-xs font-semibold uppercase tracking-[0.08em] text-[#787774] dark:text-[#9B9A97]">
              {t("home.quickContribute")}
            </h2>
            <div className="mt-3 flex flex-col divide-y divide-[#EAEAEA] dark:divide-[#2A2A28]">
              {quickLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    className="group flex items-center justify-between gap-3 py-3 text-sm transition-colors first:pt-1 last:pb-1"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] text-[#2F3437] transition-colors group-hover:border-[#111111] group-hover:bg-[#111111] group-hover:text-white dark:border-[#2A2A28] dark:bg-[#232321] dark:text-[#D5D4D0] dark:group-hover:border-[#F5F4F0] dark:group-hover:bg-[#F5F4F0] dark:group-hover:text-[#111111]">
                        <Icon className="h-3.5 w-3.5" />
                      </span>
                      <div>
                        <p className="text-xs font-semibold text-[#111111] dark:text-[#F5F4F0]">{item.label}</p>
                        <p className="text-[11px] text-[#787774] dark:text-[#9B9A97]">{item.note}</p>
                      </div>
                    </div>
                    <IconArrowRight className="h-3.5 w-3.5 shrink-0 text-[#9B9A97] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-[#111111] dark:group-hover:text-[#F5F4F0]" />
                  </Link>
                );
              })}

              {isAdmin && (
                <Link to="/admin" className="group flex items-center justify-between gap-3 pt-3 text-sm">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] bg-[#EDF3EC] text-[#346538] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]">
                      <IconShield className="h-3.5 w-3.5" />
                    </span>
                    <span className="text-xs font-semibold text-[#346538] dark:text-[#A3CFA7]">
                      {t("home.adminDashboard")}
                    </span>
                  </div>
                  <IconArrowRight className="h-3.5 w-3.5 text-[#346538] transition-transform duration-200 group-hover:translate-x-0.5 dark:text-[#A3CFA7]" />
                </Link>
              )}
            </div>
          </Reveal>
        </aside>
      </div>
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
  const { t } = useTranslation();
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
        if (active) setError(err instanceof Error ? err.message : t("home.loadError"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [tag, tags, kind, waitingForTags, t]);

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
      setLoadMoreError(err instanceof Error ? err.message : t("home.loadMoreError"));
    } finally {
      setLoadingMore(false);
    }
  }

  if (loading) {
    return (
      <ul aria-label={t("home.loadingFeedAria")} className="flex flex-col gap-4" aria-busy="true">
        {Array.from({ length: 3 }, (_, index) => (
          <li key={index} className="editorial-card p-6">
            <div className="skeleton-shimmer h-4 w-16 rounded-full bg-[#EAEAEA] dark:bg-[#232321]" />
            <div className="skeleton-shimmer mt-4 h-5 w-3/4 rounded-[4px] bg-[#EAEAEA] dark:bg-[#232321]" />
            <div className="skeleton-shimmer mt-3 h-3.5 w-full rounded-[4px] bg-[#F2F1EE] dark:bg-[#1E1E1C]" />
            <div className="skeleton-shimmer mt-2 h-3.5 w-2/3 rounded-[4px] bg-[#F2F1EE] dark:bg-[#1E1E1C]" />
          </li>
        ))}
      </ul>
    );
  }

  if (error) return <ErrorState message={error} />;

  if (items.length === 0) {
    return <EmptyState title={t("home.emptyTitle")} hint={t("home.emptyHint")} />;
  }

  return (
    <>
      <ul className="flex flex-col gap-4">
        {items.map((item, idx) => (
          <ContentCard key={item.id} item={item} index={idx} />
        ))}
      </ul>
      {hasMore && (
        <div className="mt-2 flex flex-col items-center gap-2">
          {loadMoreError && (
            <p role="alert" className="text-xs text-[#9F2F2D] dark:text-[#F5B5B7]">
              {loadMoreError}
            </p>
          )}
          <button
            type="button"
            onClick={loadMore}
            disabled={loadingMore}
            className="btn-secondary px-5 py-2 text-xs disabled:cursor-wait disabled:opacity-50"
          >
            {loadingMore ? t("actions.loading") : loadMoreError ? t("home.retryLoad") : t("home.loadMoreItems")}
          </button>
        </div>
      )}
    </>
  );
}
