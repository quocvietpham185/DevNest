import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { EmptyState, ErrorState } from "../components/EmptyState";
import { TagPill } from "../components/TagPill";
import { fetchFeed, type FeedItem } from "../lib/content";

interface RepoCategory {
  id: string;
  label: string;
  tags: string[];
}

const REPO_CATEGORIES: RepoCategory[] = [
  { id: "all", label: "Tất cả", tags: [] },
  { id: "ai", label: "AI & LLM", tags: ["ai", "llm"] },
  { id: "frontend", label: "Frontend & UI", tags: ["frontend", "react", "nextjs", "tailwindcss"] },
  { id: "backend", label: "Backend & API", tags: ["backend", "nodejs", "python"] },
  { id: "database", label: "Database & Auth", tags: ["database", "postgresql", "supabase"] },
  { id: "devops", label: "DevOps & Tools", tags: ["devops", "docker", "tools"] },
];

const STAR_FILTERS = [
  { value: 0, label: "Mọi mức sao" },
  { value: 10000, label: "≥ 10k ★" },
  { value: 50000, label: "≥ 50k ★" },
  { value: 100000, label: "≥ 100k ★" },
];

export function RepoList() {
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
      .catch((err) => setError(err instanceof Error ? err.message : "Không tải được danh sách repo"))
      .finally(() => setLoading(false));
  }, []);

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
        const lowerTags = repo.tags.map((t) => t.toLowerCase());
        if (!activeCat.tags.some((t) => lowerTags.includes(t))) return false;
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
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-zinc-950 dark:text-zinc-50">Kho GitHub Repository nổi bật</h1>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Tổng hợp các repo mã nguồn mở nhiều sao theo từng lĩnh vực, hỗ trợ lọc và đọc/tóm tắt README bằng AI.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/repos/trending" className="rounded-full border border-accent-400 px-4 py-1.5 text-sm font-medium text-accent-700 hover:bg-accent-50 dark:text-accent-400 dark:hover:bg-accent-700/20">
            Nổi bật tuần này
          </Link>
        <Link
          to="/share-repo"
          className="rounded-full bg-accent-500 px-4 py-1.5 text-sm font-medium text-white hover:bg-accent-600"
        >
          + Chia sẻ Repo
        </Link>
        </div>
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc repo theo lĩnh vực">
        {REPO_CATEGORIES.map((cat) => {
          const active = category === cat.id;
          const count =
            cat.id === "all"
              ? repos.length
              : repos.filter((r) => r.tags.some((t) => cat.tags.includes(t.toLowerCase()))).length;
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={active}
              onClick={() => updateFilter("cat", cat.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-accent-500 text-white"
                  : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
              }`}
            >
              <span>{cat.label}</span>
              {!loading && (
                <span className={`text-xs ${active ? "text-white/80" : "text-zinc-400 dark:text-zinc-500"}`}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Secondary filter bar */}
      <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Lọc nhanh tên repo, mô tả, tag..."
          className="min-w-44 flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-sm outline-none focus:border-accent-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
        />

        <select
          aria-label="Ngôn ngữ lập trình"
          value={language}
          onChange={(e) => updateFilter("lang", e.target.value)}
          className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 outline-none focus:border-accent-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
        >
          <option value="all">Tất cả ngôn ngữ</option>
          {languages.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>

        <select
          aria-label="Mức sao tối thiểu"
          value={String(minStars)}
          onChange={(e) => updateFilter("stars", e.target.value)}
          className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 outline-none focus:border-accent-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
        >
          {STAR_FILTERS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>

        <select
          aria-label="Sắp xếp"
          value={sortBy}
          onChange={(e) => updateFilter("sort", e.target.value)}
          className="rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 outline-none focus:border-accent-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
        >
          <option value="stars">Nhiều sao nhất ★</option>
          <option value="recent">Mới chia sẻ</option>
        </select>
      </div>

      {!loading && !error && (
        <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
          <span>
            Hiển thị <strong className="text-zinc-800 dark:text-zinc-200">{filtered.length}</strong> / {repos.length} repository
          </span>
          {(category !== "all" || language !== "all" || minStars > 0 || query) && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setParams({});
              }}
              className="underline hover:text-zinc-800 dark:hover:text-zinc-200"
            >
              Xóa bộ lọc
            </button>
          )}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">Đang tải repo...</p>
      ) : error ? (
        <ErrorState message={error} />
      ) : filtered.length === 0 ? (
        <EmptyState title="Không có repo nào khớp bộ lọc" hint="Thử đổi lĩnh vực, ngôn ngữ hoặc giảm ngưỡng số sao." />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {filtered.map((repo) => (
            <li
              key={repo.id}
              className="flex min-h-56 flex-col rounded-2xl border border-zinc-200 bg-white p-5 transition-all hover:border-zinc-300 hover:shadow-sm dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="rounded-full bg-violet-50 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
                  Repo
                </span>
                <div className="flex items-center gap-2">
                  {repo.language && (
                    <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300">
                      {repo.language}
                    </span>
                  )}
                  <span className="text-xs font-semibold text-amber-600 dark:text-amber-400">
                    ★ {(repo.stars ?? 0).toLocaleString("en-US")}
                  </span>
                </div>
              </div>

              <Link
                to={`/repos/${repo.id}`}
                className="mt-3 text-lg font-semibold text-zinc-950 hover:text-accent-600 hover:underline dark:text-zinc-50 dark:hover:text-accent-400"
              >
                {repo.repoOwner}/{repo.repoName}
              </Link>

              <p className="mt-1.5 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">
                {repo.description ?? repo.excerpt ?? "Chưa có mô tả cho repository này."}
              </p>

              {repo.note && (
                <p className="mt-2 line-clamp-2 rounded-xl bg-zinc-50 px-3 py-2 text-xs text-zinc-600 dark:bg-zinc-900 dark:text-zinc-400">
                  {repo.note}
                </p>
              )}

              {repo.tags.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {repo.tags.slice(0, 4).map((t) => (
                    <TagPill key={t} tag={t} />
                  ))}
                </div>
              )}

              <div className="mt-auto flex items-center justify-between gap-3 border-t border-zinc-100 pt-3 text-xs text-zinc-500 dark:border-zinc-900 dark:text-zinc-400">
                {repo.author ? (
                  <Link
                    to={`/u/${encodeURIComponent(repo.author.username)}`}
                    className="hover:text-zinc-800 hover:underline dark:hover:text-zinc-200"
                  >
                    @{repo.author.username}
                  </Link>
                ) : (
                  <span>DevNest</span>
                )}
                <div className="flex items-center gap-3">
                  <Link
                    to={`/repos/${repo.id}`}
                    className="font-medium text-zinc-700 hover:underline dark:text-zinc-300"
                  >
                    Chi tiết &amp; AI
                  </Link>
                  {repo.githubUrl && (
                    <a
                      href={repo.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-accent-600 hover:underline dark:text-accent-400"
                    >
                      GitHub ↗
                    </a>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
