import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "../lib/supabaseClient";
import { ErrorState } from "../components/EmptyState";

type Day = { day: string; posts: number; questions: number };
type PulseData = {
  posts: number;
  questions: number;
  resolved: number;
  openTasks: number;
  daily: Day[];
  tags: { name: string; total: number }[];
};

const number = new Intl.NumberFormat("vi-VN");
const shortDate = new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", timeZone: "UTC" });
const longDate = new Intl.DateTimeFormat("vi-VN", { dateStyle: "long", timeZone: "UTC" });
const panel = "min-w-0 border rounded-2xl border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950";

function dateLabel(day: string, long = false) {
  return (long ? longDate : shortDate).format(new Date(`${day}T00:00:00Z`));
}

export function Pulse() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const days = params.get("days") === "30" ? 30 : 7;

  return (
    <article className="min-w-0 space-y-5 text-[#111111] dark:text-[#F5F4F0]">
      <header className="editorial-card flex flex-wrap items-end justify-between gap-5 p-6 sm:p-8">
        <div>
          <span className="inline-flex rounded-full bg-[#EDF3EC] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#346538] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]">
            {t("nav.pulse")}
          </span>
          <h1 className="font-editorial mt-2.5 text-3xl font-medium sm:text-4xl">
            DevNest <span className="text-[#346538] dark:text-[#A3CFA7]">Pulse</span>
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#787774] dark:text-[#9B9A97]">{t("pulse.subtitle")}</p>
        </div>
        <div
          className="inline-flex rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] p-0.5 dark:border-[#2A2A28] dark:bg-[#111110]"
          role="group"
          aria-label={t("pulse.rangeAria")}
        >
          {[7, 30].map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === days}
              onClick={() => setParams(option === 30 ? { days: "30" } : {})}
              className={`min-h-8 rounded-[4px] px-3.5 font-mono text-xs font-medium transition-colors ${
                option === days
                  ? "bg-[#111111] text-white dark:bg-[#F5F4F0] dark:text-[#111111]"
                  : "text-[#787774] hover:text-[#111111] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
              }`}
            >
              {t("pulse.daysOption", { days: option })}
            </button>
          ))}
        </div>
      </header>
      <PulseResults key={days} days={days} />
      <nav
        aria-label="Community links"
        className="flex flex-wrap gap-x-5 gap-y-2 border-t border-[#EAEAEA] pt-4 text-xs font-medium text-[#346538] dark:border-[#2A2A28] dark:text-[#A3CFA7]"
      >
        <Link className="underline underline-offset-4" to="/questions?view=help">{t("pulse.footerHelp")}</Link>
        <Link className="underline underline-offset-4" to="/collaborations?view=tasks">{t("pulse.footerTasks")}</Link>
        <Link className="underline underline-offset-4" to="/challenges">{t("pulse.footerChallenges")}</Link>
      </nav>
    </article>
  );
}

function PulseResults({ days }: { days: 7 | 30 }) {
  const { t } = useTranslation();
  const [data, setData] = useState<PulseData>();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void supabase.rpc("community_pulse", { p_days: days })
      .then(({ data, error }) => {
        if (!active) return;
        if (error || !data) setError(true);
        else setData(data as unknown as PulseData);
      });
    return () => { active = false; };
  }, [days, attempt]);

  if (error) return (
    <div role="alert" className="space-y-2">
      <ErrorState message={t("pulse.loadError")} />
      <button type="button" className="btn-secondary px-3.5 py-1.5 text-xs" onClick={() => { setError(false); setAttempt((value) => value + 1); }}>{t("actions.retry")}</button>
    </div>
  );
  if (!data) return <p role="status" className={`${panel} p-5 text-xs text-[#787774] dark:text-[#9B9A97]`}>{t("pulse.loading")}</p>;

  const metrics = [
    { label: t("pulse.newPosts"), value: data.posts, note: t("pulse.inDays", { days }), to: "/?kind=post" },
    { label: t("pulse.newQuestions"), value: data.questions, note: t("pulse.inDays", { days }), to: "/questions" },
    { label: t("pulse.resolved"), value: data.resolved, note: t("pulse.amongQuestions"), to: "/questions" },
    { label: t("pulse.openTasks"), value: data.openTasks, note: t("pulse.unclaimed"), to: "/collaborations?view=tasks" },
  ];
  const maxTag = data.tags[0]?.total ?? 1;

  return (
    <>
      <ul aria-label="Số liệu cộng đồng" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map((metric) => (
          <li key={metric.label} className="min-w-0 overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
            <Link to={metric.to} className="group flex h-full min-h-32 flex-col p-3 hover:bg-accent-50 dark:hover:bg-accent-700/15 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-500 sm:p-5">
              <span className="flex items-start justify-between gap-1 text-sm font-medium">{metric.label}<span aria-hidden="true" className="text-zinc-500 group-hover:text-accent-700 dark:text-zinc-400">→</span></span>
              <strong className="mt-2 text-[clamp(1.65rem,4.5vw,2.5rem)] font-semibold leading-none tracking-tight break-all text-accent-700 dark:text-accent-400 tabular-nums">{number.format(metric.value)}</strong>
              <span className="mt-2 text-xs text-zinc-600 dark:text-zinc-400">{metric.note}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ActivityChart daily={data.daily} />
        <section className={`${panel} space-y-4 p-4 sm:p-5`} aria-labelledby="pulse-tags">
          <div>
            <h2 id="pulse-tags" className="text-base font-semibold">{t("pulse.topTopics")}</h2>
            <p className="mt-1 text-xs text-[#787774] dark:text-[#9B9A97]">{t("pulse.topTopicsSub")}</p>
          </div>
          {data.tags.length === 0 ? <p className="text-sm text-[#787774] dark:text-[#9B9A97]">{t("pulse.noTopics")}</p> : (
            <ol className="space-y-2">
              {data.tags.map((tag) => (
                <li key={tag.name}>
                  <Link to={`/?tag=${encodeURIComponent(tag.name)}`} className="group block border-b border-zinc-200 dark:border-zinc-800 px-1 py-2 hover:bg-accent-50 dark:hover:bg-accent-700/15 focus-visible:outline-2 focus-visible:outline-accent-500">
                    <span className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="min-w-0 wrap-anywhere group-hover:text-accent-700 dark:text-accent-400">#{tag.name}</span>
                      <span className="shrink-0 font-mono text-accent-700 dark:text-accent-400" aria-label={`${tag.total} nội dung`}>{number.format(tag.total)}</span>
                    </span>
                    <span aria-hidden="true" className="mt-2 block h-0.5 bg-accent-50 dark:bg-zinc-800">
                      <span className="block h-full bg-accent-400" style={{ width: `${100 * tag.total / maxTag}%` }} />
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </>
  );
}

function ActivityChart({ daily }: { daily: Day[] }) {
  const [selected, setSelected] = useState<number>();
  const last = daily.length - 1;
  const active = selected ?? last;
  const day = daily[active];
  const max = Math.max(1, ...daily.map((point) => point.posts + point.questions));
  const ticks = Math.min(max, 4);
  const step = Math.ceil(max / ticks);
  const scale = step * ticks;

  return (
    <section className={`${panel} p-4 sm:p-5`} aria-labelledby="pulse-chart">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="pulse-chart" className="text-lg font-semibold">Hoạt động theo ngày</h2>
          <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{dateLabel(daily[0].day)} – {dateLabel(daily[last].day)} · Giờ Việt Nam</p>
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-zinc-700 dark:text-zinc-300">
          <span><i aria-hidden="true" className="mr-1.5 inline-block size-2 bg-accent-600 dark:bg-accent-400" />Bài viết</span>
          <span><i aria-hidden="true" className="mr-1.5 inline-block size-2 bg-[#a9b9a5] dark:bg-[#718771]" />Câu hỏi</span>
        </div>
      </div>
      <p className="mt-4 min-h-9 text-xs leading-5 text-zinc-700 dark:text-zinc-300" aria-live="polite">
        {dateLabel(day.day, true)} · <strong className="text-accent-700 dark:text-accent-400">{number.format(day.posts)}</strong> bài viết · <strong>{number.format(day.questions)}</strong> câu hỏi
      </p>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
        <div aria-hidden="true" className="flex h-40 flex-col justify-between text-right font-mono text-[10px] leading-none text-zinc-600 dark:text-zinc-400 sm:h-48">
          {Array.from({ length: ticks + 1 }, (_, index) => ticks - index).map((tick) => <span key={tick}>{number.format(tick * step)}</span>)}
        </div>
        <div>
          <div className="grid h-40 text-zinc-100 dark:text-zinc-800 border-b border-zinc-200 dark:border-zinc-800 sm:h-48" style={{
            gridTemplateColumns: `repeat(${daily.length}, minmax(0, 1fr))`,
            backgroundImage: "repeating-linear-gradient(to bottom, currentColor 0 1px, transparent 1px " + (100 / ticks) + "%)",
          }}>
            {daily.map((point, index) => (
              <button key={point.day} type="button"
                aria-label={`${dateLabel(point.day, true)}: ${point.posts} bài viết, ${point.questions} câu hỏi`}
                aria-pressed={index === active}
                onFocus={() => setSelected(index)} onClick={() => setSelected(index)}
                onPointerEnter={(event) => { if (event.pointerType === "mouse") setSelected(index); }}
                className={`flex h-full min-w-0 flex-col justify-end px-px focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-500 sm:px-0.5 ${index === active ? "bg-accent-50 dark:bg-accent-700/25" : "hover:bg-accent-50 dark:hover:bg-accent-700/15"}`}>
                <span aria-hidden="true" className="block w-full bg-[#a9b9a5] dark:bg-[#718771]" style={{ height: `${100 * point.questions / scale}%` }} />
                <span aria-hidden="true" className="block w-full bg-accent-600 dark:bg-accent-400" style={{ height: `${100 * point.posts / scale}%` }} />
              </button>
            ))}
          </div>
          <div aria-hidden="true" className="mt-2 flex justify-between font-mono text-[10px] text-zinc-600 dark:text-zinc-400">
            {[0, Math.floor(last / 2), last].map((index) => <span key={index}>{dateLabel(daily[index].day)}</span>)}
          </div>
        </div>
      </div>
    </section>
  );
}
