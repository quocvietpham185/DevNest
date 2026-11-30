import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { EmptyState, ErrorState } from "../components/EmptyState";
import { IconArrowUpRight } from "../components/Icons";
import { supabase } from "../lib/supabaseClient";

type Repo = {
  id: string;
  title: string;
  owner: string | null;
  name: string | null;
  description: string | null;
  language: string | null;
  rank: number;
  saves: number;
  discussions: number;
  score: number;
};

type Result = { repos: Repo[]; languages: string[] };
const PAGE_SIZE = 20;

export function TrendingRepos() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === "vi" ? "vi-VN" : "en-US";
  const number = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const [params, setParams] = useSearchParams();
  const language = params.get("lang")?.trim() ?? "";
  const requested = Number(params.get("page"));
  const page = Number.isSafeInteger(requested) && requested > 0 && requested <= 100_000 ? requested : 1;
  const [result, setResult] = useState<{ key: string; data: Result | null }>();
  const [languages, setLanguages] = useState<string[]>([]);
  const [retry, setRetry] = useState(0);
  const key = JSON.stringify([language, page, retry]);
  const data = result?.key === key ? result.data : undefined;

  useEffect(() => {
    let active = true;
    void supabase
      .rpc("weekly_trending_repos", { p_language: language || null, p_offset: (page - 1) * PAGE_SIZE })
      .then(({ data, error }) => {
        if (!active) return;
        const payload = error || !data ? null : (data as unknown as Result);
        if (payload) setLanguages(payload.languages);
        setResult({ key, data: payload });
      });
    return () => {
      active = false;
    };
  }, [language, page, key]);

  function changePage(next: number) {
    const query = new URLSearchParams();
    if (language) query.set("lang", language);
    if (next > 1) query.set("page", String(next));
    setParams(query);
  }

  const options = language && !languages.includes(language) ? [language, ...languages] : languages;
  const repos = data?.repos.slice(0, PAGE_SIZE);
  const hasNext = (data?.repos.length ?? 0) > PAGE_SIZE;

  return (
    <article className="space-y-6 text-[#111111] dark:text-[#F5F4F0]">
      <header className="editorial-card p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex rounded-full bg-[#FDEBEC] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9F2F2D] dark:bg-[#2E191A] dark:text-[#F0A4A6]">
            {t("trending.badge")}
          </span>
          <Link
            to="/repos"
            className="text-xs font-medium text-[#787774] underline underline-offset-4 hover:text-[#111111] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
          >
            ← {t("trending.backToRepos")}
          </Link>
        </div>
        <h1 className="font-editorial mt-3 text-3xl font-medium sm:text-4xl">{t("trending.title")}</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#787774] dark:text-[#9B9A97]">
          {t("trending.subtitle")}
        </p>
      </header>

      <section aria-label={t("trending.tableAria")} className="editorial-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAEAEA] px-5 py-4 dark:border-[#2A2A28] sm:px-6">
          <div>
            <h2 className="text-sm font-semibold">{t("trending.leaderboardTitle")}</h2>
            <p className="mt-0.5 text-xs text-[#787774] dark:text-[#9B9A97]">{t("trending.leaderboardHint")}</p>
          </div>
          <label className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#787774] dark:text-[#9B9A97]">
            <span>{t("trending.languageLabel")}</span>
            <select
              value={language}
              onChange={(event) => setParams(event.target.value ? { lang: event.target.value } : {})}
              className="rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] px-3 py-1.5 text-xs font-medium text-[#111111] outline-none focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#F5F4F0]"
            >
              <option value="">{t("trending.allLanguages")}</option>
              {options.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </label>
        </div>

        {data === undefined && (
          <p role="status" className="px-6 py-8 text-xs text-[#787774] dark:text-[#9B9A97]">
            {t("trending.loading")}
          </p>
        )}
        {data === null && (
          <div className="space-y-3 p-5" role="alert">
            <ErrorState message={t("trending.loadError")} />
            <button
              type="button"
              className="btn-secondary px-3.5 py-1.5 text-xs"
              onClick={() => setRetry((value) => value + 1)}
            >
              {t("actions.retry")}
            </button>
          </div>
        )}
        {repos?.length === 0 && (
          <div className="p-5">
            <EmptyState
              title={page > 1 ? t("trending.emptyPage") : t("trending.emptyTitle")}
              hint={t("trending.emptyHint")}
            />
          </div>
        )}
        {!!repos?.length && (
          <ol start={(page - 1) * PAGE_SIZE + 1} className="divide-y divide-[#EAEAEA] dark:divide-[#2A2A28]">
            {repos.map((repo) => (
              <li
                key={repo.id}
                className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3.5 gap-y-2 px-5 py-5 transition-colors hover:bg-[#F7F6F3]/60 dark:hover:bg-[#141413] sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:px-6"
              >
                <span
                  aria-label={t("trending.rankAria", { rank: repo.rank })}
                  className="rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] px-2.5 py-1 text-center font-mono text-xs font-semibold tabular-nums text-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#F5F4F0]"
                >
                  #{number.format(repo.rank)}
                </span>
                <div className="min-w-0">
                  <h3 className="text-[15px] font-semibold wrap-anywhere">
                    <Link
                      to={`/repos/${repo.id}`}
                      className="inline-flex items-center gap-1 text-[#111111] hover:text-[#346538] hover:underline dark:text-[#F5F4F0] dark:hover:text-[#A3CFA7]"
                    >
                      <span>{repo.owner && repo.name ? `${repo.owner}/${repo.name}` : repo.title}</span>
                      <IconArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#9B9A97]" />
                    </Link>
                  </h3>
                  {repo.description && (
                    <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[#787774] wrap-anywhere dark:text-[#9B9A97]">
                      {repo.description}
                    </p>
                  )}
                  {repo.language && (
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#F7F6F3] px-2.5 py-0.5 font-mono text-[11px] text-[#787774] dark:bg-[#232321] dark:text-[#9B9A97]">
                      {repo.language}
                    </p>
                  )}
                </div>
                <p className="col-start-2 flex flex-wrap items-center gap-2 text-xs text-[#787774] sm:col-start-3 sm:justify-end dark:text-[#9B9A97]">
                  <span>{t("trending.savesCount", { count: repo.saves })}</span>
                  <span>·</span>
                  <span>{t("trending.discussionsCount", { count: repo.discussions })}</span>
                  <strong className="rounded-full bg-[#EDF3EC] px-2.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-[#346538] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]">
                    {t("trending.scoreCount", { count: repo.score })}
                  </strong>
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>

      {(page > 1 || hasNext) && (
        <nav aria-label={t("trending.paginationAria")} className="flex items-center justify-center gap-4 text-xs">
          {page > 1 && (
            <button type="button" className="btn-secondary px-3 py-1.5" onClick={() => changePage(page - 1)}>
              {t("trending.prevPage")}
            </button>
          )}
          <span className="font-mono text-[#787774] dark:text-[#9B9A97]">
            {t("trending.pageNumber", { page })}
          </span>
          {hasNext && (
            <button type="button" className="btn-secondary px-3 py-1.5" onClick={() => changePage(page + 1)}>
              {t("trending.nextPage")}
            </button>
          )}
        </nav>
      )}
    </article>
  );
}
