import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { EmptyState, ErrorState } from "../components/EmptyState";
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
const number = new Intl.NumberFormat("vi-VN");

export function TrendingRepos() {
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
    void supabase.rpc("weekly_trending_repos", { p_language: language || null, p_offset: (page - 1) * PAGE_SIZE })
      .then(({ data, error }) => {
        if (!active) return;
        const payload = error || !data ? null : data as unknown as Result;
        if (payload) setLanguages(payload.languages);
        setResult({ key, data: payload });
      });
    return () => { active = false; };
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
    <article className="space-y-6 text-zinc-900 dark:text-zinc-100">
      <header className="rounded-3xl border border-accent-100 bg-accent-50 px-5 py-7 sm:px-8 sm:py-9 dark:border-zinc-800 dark:bg-accent-700/15">
        <Link to="/repos" className="mb-3 inline-block text-sm font-medium text-accent-700 hover:underline dark:text-accent-400">← Kho repo</Link>
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl dark:text-zinc-50">Repo nổi bật tuần này</h1>
        <p className="mt-3 max-w-xl text-sm leading-6 text-zinc-600 dark:text-zinc-300">Khám phá repo được cộng đồng DevNest lưu và thảo luận nhiều trong 7 ngày gần nhất.</p>
      </header>

      <section aria-label="Bảng xếp hạng repo" className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 px-4 py-4 sm:px-6 dark:border-zinc-800">
          <div>
            <h2 className="font-semibold">Bảng xếp hạng</h2>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">Điểm = lượt lưu + bình luận trong 7 ngày</p>
          </div>
          <label className="flex flex-wrap items-center gap-2 text-sm font-medium">
            Ngôn ngữ
            <select value={language} onChange={(event) => setParams(event.target.value ? { lang: event.target.value } : {})} className="min-h-10 max-w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3 text-sm dark:border-zinc-700 dark:bg-zinc-900">
              <option value="">Tất cả ngôn ngữ</option>
              {options.map((lang) => <option key={lang} value={lang}>{lang}</option>)}
            </select>
          </label>
        </div>
        {data === undefined && <p role="status" className="px-6 py-8 text-sm text-zinc-600 dark:text-zinc-400">Đang tải bảng xếp hạng…</p>}
        {data === null && <div className="p-4" role="alert"><ErrorState message="Không tải được bảng xếp hạng." /><button className="mt-2 text-sm underline" onClick={() => setRetry((value) => value + 1)}>Thử lại</button></div>}
        {repos?.length === 0 && <div className="p-4"><EmptyState title={page > 1 ? "Không còn repo ở trang này" : "Chưa có repo nào nổi bật"} hint="Repo cần ít nhất một lượt lưu hoặc bình luận trong 7 ngày để lên bảng." /></div>}
        {!!repos?.length && (
          <ol start={(page - 1) * PAGE_SIZE + 1} className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {repos.map((repo) => (
              <li key={repo.id} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-2 px-4 py-5 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:px-6">
                <span aria-label={`Hạng ${repo.rank}`} className="rounded-lg bg-accent-50 px-2 py-1 text-center font-mono text-sm font-semibold tabular-nums text-accent-700 dark:bg-accent-700/20 dark:text-accent-400">{number.format(repo.rank)}</span>
                <div className="min-w-0">
                  <h3 className="font-semibold wrap-anywhere"><Link to={`/repos/${repo.id}`} className="text-accent-700 hover:underline dark:text-accent-400">{repo.owner && repo.name ? `${repo.owner}/${repo.name}` : repo.title}</Link></h3>
                  {repo.description && <p className="mt-1 line-clamp-2 text-sm leading-6 text-zinc-600 wrap-anywhere dark:text-zinc-400">{repo.description}</p>}
                  {repo.language && <p className="mt-2 flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-400"><span aria-hidden="true" className="size-2 rounded-full bg-accent-500" />{repo.language}</p>}
                </div>
                <p className="col-start-2 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs text-zinc-600 sm:col-start-3 sm:justify-end dark:text-zinc-400">
                  <span>{number.format(repo.saves)} lượt lưu</span>
                  <span>{number.format(repo.discussions)} bình luận</span>
                  <strong className="rounded-full bg-zinc-100 px-2 py-1 tabular-nums text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100">{number.format(repo.score)} điểm</strong>
                </p>
              </li>
            ))}
          </ol>
        )}
      </section>
      {(page > 1 || hasNext) && (
        <nav aria-label="Phân trang repo nổi bật" className="flex items-center justify-center gap-4 text-sm">
          {page > 1 && <button className="underline" onClick={() => changePage(page - 1)}>Trang trước</button>}
          <span>Trang {page}</span>
          {hasNext && <button className="underline" onClick={() => changePage(page + 1)}>Trang sau</button>}
        </nav>
      )}
    </article>
  );
}
