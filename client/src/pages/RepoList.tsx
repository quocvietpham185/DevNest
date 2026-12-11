import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { EmptyState, ErrorState } from "../components/EmptyState";
import { TagPill } from "../components/TagPill";
import { Reveal } from "../components/Reveal";
import { IconArrowUpRight, IconPlus, IconSearch, IconStar } from "../components/Icons";
import { fetchFeed, type FeedItem } from "../lib/content";

interface RepoCategory {
  id: "all" | "ai" | "frontend" | "backend" | "database" | "devops";
  tags: string[];
}

const REPO_CATEGORIES: RepoCategory[] = [
  { id: "all", tags: [] },
  { id: "ai", tags: ["ai", "llm"] },
  { id: "frontend", tags: ["frontend", "react", "nextjs", "tailwindcss"] },
  { id: "backend", tags: ["backend", "nodejs", "python"] },
  { id: "database", tags: ["database", "postgresql", "supabase"] },
  { id: "devops", tags: ["devops", "docker", "tools"] },
];

const STAR_FILTERS: { value: number; key: "any" | "k10" | "k50" | "k100" }[] = [
  { value: 0, key: "any" },
  { value: 10000, key: "k10" },
  { value: 50000, key: "k50" },
  { value: 100000, key: "k100" },
];

export function RepoList() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const [repos, setRepos] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const category = params.get("cat") ?? "all";
  const language = params.get("lang") ?? "all";
  const minStars = Number(params.get("stars") ?? "0") || 0;
  const sortBy = params.get("sort") === "recent" ? "recent" : "stars";

  useEffect(() => {
    fetchFeed({ kind: "repo", limit: 100 })
      .then(setRepos)
      .catch((err) => setError(err instanceof Error ? err.message : t("repos.loadError")))
      .finally(() => setLoading(false));
  }, [t]);

  function updateFilter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (!value || value === "all" || value === "0") next.delete(key);
    else next.set(key, value);
    setParams(next);
  }

  const languages = useMemo(() => {
    const set = new Set<string>();
    for (const r of repos) {
      if (r.language) set.add(r.language);
    }
    return [...set].sort();
  }, [repos]);

  const filtered = useMemo(() => {
    const activeCat = REPO_CATEGORIES.find((c) => c.id === category);
    const q = query.trim().toLowerCase();

    const list = repos.filter((repo) => {
      if (activeCat && activeCat.tags.length > 0) {
        const lowerTags = repo.tags.map((tag) => tag.toLowerCase());
        if (!activeCat.tags.some((tag) => lowerTags.includes(tag))) return false;
      }
      if (language !== "all" && repo.language !== language) return false;
      if (minStars > 0 && (repo.stars ?? 0) < minStars) return false;
      if (q) {
        const haystack = [
          repo.repoOwner,
          repo.repoName,
          repo.title,
          repo.description,
          repo.note,
          repo.language,
          ...repo.tags,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "stars") {
      return [...list].sort((a, b) => (b.stars ?? 0) - (a.stars ?? 0));
    }
    return list;
  }, [repos, category, language, minStars, query, sortBy]);

  return (
    <div className="flex flex-col gap-6">
      <header className="editorial-card flex flex-wrap items-end justify-between gap-4 p-6 sm:p-8">
        <div>
          <span className="inline-flex rounded-full bg-[#FDEBEC] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9F2F2D] dark:bg-[#2E191A] dark:text-[#F0A4A6]">
            {t("repos.badge")}
          </span>
          <h1 className="font-editorial mt-2.5 text-3xl font-medium text-[#111111] dark:text-[#F5F4F0] sm:text-4xl">
            {t("repos.title")}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[#787774] dark:text-[#9B9A97]">{t("repos.subtitle")}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/repos/trending" className="btn-secondary px-3.5 py-2 text-xs">
            {t("repos.trendingButton")}
          </Link>
          <Link to="/share-repo" className="btn-primary px-4 py-2 text-xs">
            <IconPlus className="h-3.5 w-3.5" />
            <span>{t("repos.shareButton")}</span>
          </Link>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={t("repos.categoryAria")}>
        {REPO_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          const count =
            cat.id === "all"
              ? repos.length
              : repos.filter((r) => r.tags.some((tag) => cat.tags.includes(tag.toLowerCase()))).length;
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={active}
              onClick={() => updateFilter("cat", cat.id)}
              className={`inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.98] ${
                active
                  ? "bg-[#111111] text-white dark:bg-[#F5F4F0] dark:text-[#111111]"
                  : "border border-[#EAEAEA] bg-white text-[#787774] hover:border-[#D6D5D0] hover:text-[#111111] dark:border-[#2A2A28] dark:bg-[#191918] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
              }`}
            >
              <span>{t(`repos.categories.${cat.id}`)}</span>
              {!loading && (
                <span className={`font-mono text-[11px] tabular-nums ${active ? "opacity-75" : "text-[#9B9A97]"}`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="editorial-card flex flex-wrap items-center gap-2.5 p-3">
        <div className="relative min-w-44 flex-1">
          <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787774]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("repos.searchPlaceholder")}
            className="w-full rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] py-1.5 pl-8 pr-3 text-xs text-[#111111] outline-none transition-colors focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#F5F4F0] dark:focus:border-[#9B9A97]"
          />
        </div>

        <select
          aria-label={t("repos.languageAria")}
          value={language}
          onChange={(e) => updateFilter("lang", e.target.value)}
          className="rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] px-3 py-1.5 text-xs font-medium text-[#2F3437] outline-none focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#D5D4D0]"
        >
          <option value="all">{t("repos.allLanguages")}</option>
          {languages.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>

        <select
          aria-label={t("repos.minStarsAria")}
          value={String(minStars)}
          onChange={(e) => updateFilter("stars", e.target.value)}
          className="rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] px-3 py-1.5 text-xs font-medium text-[#2F3437] outline-none focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#D5D4D0]"
        >
          {STAR_FILTERS.map((s) => (
            <option key={s.value} value={s.value}>
              {t(`repos.starFilters.${s.key}`)}
            </option>
          ))}
        </select>

        <select
          aria-label={t("repos.sortAria")}
          value={sortBy}
          onChange={(e) => updateFilter("sort", e.target.value)}
          className="rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] px-3 py-1.5 text-xs font-medium text-[#2F3437] outline-none focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#D5D4D0]"
        >
          <option value="stars">{t("repos.sortStars")}</option>
          <option value="recent">{t("repos.sortRecent")}</option>
        </select>
      </div>

      {!loading && !error && (
        <div className="flex items-center justify-between text-xs text-[#787774] dark:text-[#9B9A97]">
          <span>
            {t("repos.showing")}{" "}
            <strong className="font-mono text-[#111111] dark:text-[#F5F4F0]">{filtered.length}</strong> / {repos.length}{" "}
            {t("repos.ofTotal")}
          </span>
          {(category !== "all" || language !== "all" || minStars > 0 || query) && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setParams({});
              }}
              className="underline underline-offset-4 hover:text-[#111111] dark:hover:text-[#F5F4F0]"
            >
              {t("actions.clearFilters")}
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="editorial-card h-56 p-6">
              <div className="skeleton-shimmer h-4 w-16 rounded-full bg-[#EAEAEA] dark:bg-[#232321]" />
              <div className="skeleton-shimmer mt-4 h-5 w-2/3 rounded-[4px] bg-[#EAEAEA] dark:bg-[#232321]" />
              <div className="skeleton-shimmer mt-3 h-3 w-full rounded-[4px] bg-[#F2F1EE] dark:bg-[#1E1E1C]" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} />
      ) : filtered.length === 0 ? (
        <EmptyState title={t("repos.emptyTitle")} hint={t("repos.emptyHint")} />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {filtered.map((repo, idx) => (
            <Reveal
              as="li"
              key={repo.id}
              index={idx}
              className="editorial-card editorial-card-interactive group flex min-h-56 flex-col p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="rounded-full bg-[#FDEBEC] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9F2F2D] dark:bg-[#2E191A] dark:text-[#F0A4A6]">
                  {t("content.kinds.repo")}
                </span>
                <div className="flex items-center gap-2">
                  {repo.language && (
                    <span className="rounded-full bg-[#F7F6F3] px-2.5 py-0.5 font-mono text-[11px] text-[#787774] dark:bg-[#232321] dark:text-[#9B9A97]">
                      {repo.language}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 font-mono text-xs font-medium text-[#956400] dark:text-[#E5C267]">
                    <IconStar filled className="h-3 w-3" />
                    {(repo.stars ?? 0).toLocaleString("en-US")}
                  </span>
                </div>
              </div>

              <Link
                to={`/repos/${repo.id}`}
                className="mt-3 flex items-start justify-between gap-2 text-[17px] font-semibold text-[#111111] transition-colors group-hover:text-[#346538] dark:text-[#F5F4F0] dark:group-hover:text-[#A3CFA7]"
              >
                <span className="break-all">
                  {repo.repoOwner}/{repo.repoName}
                </span>
                <IconArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[#9B9A97] opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
              </Link>

              <p className="mt-1.5 line-clamp-2 text-sm text-[#787774] dark:text-[#9B9A97]">
                {repo.description ?? repo.excerpt ?? t("repos.noDescription")}
              </p>

              {repo.note && (
                <p className="mt-3 line-clamp-2 rounded-[6px] border border-[#EAEAEA] bg-[#FBFBFA] px-3 py-2 text-xs text-[#2F3437] dark:border-[#2A2A28] dark:bg-[#141413] dark:text-[#D5D4D0]">
                  {repo.note}
                </p>
              )}

              {repo.tags.length > 0 && (
                <div className="mt-3.5 flex flex-wrap gap-1.5">
                  {repo.tags.slice(0, 4).map((tag) => (
                    <TagPill key={tag} tag={tag} />
                  ))}
                </div>
              )}

              <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#EAEAEA] pt-3.5 text-xs text-[#787774] dark:border-[#2A2A28] dark:text-[#9B9A97]">
                {repo.author ? (
                  <Link
                    to={`/u/${encodeURIComponent(repo.author.username)}`}
                    className="hover:text-[#111111] hover:underline dark:hover:text-[#F5F4F0]"
                  >
                    @{repo.author.username}
                  </Link>
                ) : (
                  <span>DevNest</span>
                )}
                <div className="flex items-center gap-3.5">
                  <Link
                    to={`/repos/${repo.id}`}
                    className="font-medium text-[#2F3437] hover:underline dark:text-[#D5D4D0]"
                  >
                    {t("repos.detailsAi")}
                  </Link>
                  {repo.githubUrl && (
                    <a
                      href={repo.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 font-medium text-[#346538] hover:underline dark:text-[#A3CFA7]"
                    >
                      <span>GitHub</span>
                      <IconArrowUpRight className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </Reveal>
          ))}
        </ul>
      )}
    </div>
  );
}
