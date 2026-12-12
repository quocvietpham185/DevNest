import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "../lib/supabaseClient";
import { ErrorState } from "../components/EmptyState";
import { IconArrowUpRight } from "../components/Icons";

type Day = { day: string; posts: number; questions: number };
type PulseData = {
  posts: number;
  questions: number;
  resolved: number;
  openTasks: number;
  daily: Day[];
  tags: { name: string; total: number }[];
};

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
        <Link className="underline underline-offset-4" to="/questions?view=help">
          {t("pulse.footerHelp")}
        </Link>
        <Link className="underline underline-offset-4" to="/collaborations?view=tasks">
          {t("pulse.footerTasks")}
        </Link>
        <Link className="underline underline-offset-4" to="/challenges">
          {t("pulse.footerChallenges")}
        </Link>
      </nav>
    </article>
  );
}

function PulseResults({ days }: { days: 7 | 30 }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === "vi" ? "vi-VN" : "en-US";
  const number = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const [data, setData] = useState<PulseData>();
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    void supabase.rpc("community_pulse", { p_days: days }).then(({ data, error }) => {
      if (!active) return;
      if (error || !data) setError(true);
      else setData(data as unknown as PulseData);
    });
    return () => {
      active = false;
    };
  }, [days, attempt]);

  if (error) {
    return (
      <div role="alert" className="space-y-2">
        <ErrorState message={t("pulse.loadError")} />
        <button
          type="button"
          className="btn-secondary px-3.5 py-1.5 text-xs"
          onClick={() => {
            setError(false);
            setAttempt((value) => value + 1);
          }}
        >
          {t("actions.retry")}
        </button>
      </div>
    );
  }
  if (!data) {
    return (
      <p role="status" className="editorial-card p-5 text-xs text-[#787774] dark:text-[#9B9A97]">
        {t("pulse.loading")}
      </p>
    );
  }

  const metrics = [
    { label: t("pulse.newPosts"), value: data.posts, note: t("pulse.inDays", { days }), to: "/?kind=post" },
    { label: t("pulse.newQuestions"), value: data.questions, note: t("pulse.inDays", { days }), to: "/questions" },
    { label: t("pulse.resolved"), value: data.resolved, note: t("pulse.amongQuestions"), to: "/questions" },
    { label: t("pulse.openTasks"), value: data.openTasks, note: t("pulse.unclaimed"), to: "/collaborations?view=tasks" },
  ];
  const maxTag = data.tags[0]?.total ?? 1;

  return (
    <>
      <ul aria-label={t("pulse.metricsAria")} className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map((metric) => (
          <li key={metric.label} className="editorial-card editorial-card-interactive min-w-0 overflow-hidden">
            <Link to={metric.to} className="group flex h-full min-h-32 flex-col justify-between p-4 sm:p-5">
              <span className="flex items-start justify-between gap-1 text-xs font-medium text-[#787774] dark:text-[#9B9A97]">
                <span>{metric.label}</span>
                <IconArrowUpRight className="h-3.5 w-3.5 shrink-0 text-[#9B9A97] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#111111] dark:group-hover:text-[#F5F4F0]" />
              </span>
              <strong className="mt-3 font-mono text-[clamp(1.6rem,4vw,2.25rem)] font-semibold leading-none tracking-tight tabular-nums text-[#111111] dark:text-[#F5F4F0]">
                {number.format(metric.value)}
              </strong>
              <span className="mt-2 text-[11px] text-[#787774] dark:text-[#9B9A97]">{metric.note}</span>
            </Link>
          </li>
        ))}
      </ul>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ActivityChart daily={data.daily} locale={locale} />
        <section className="editorial-card min-w-0 space-y-4 p-5" aria-labelledby="pulse-tags">
          <div>
            <h2 id="pulse-tags" className="text-sm font-semibold">
              {t("pulse.topTopics")}
            </h2>
            <p className="mt-1 text-xs text-[#787774] dark:text-[#9B9A97]">{t("pulse.topTopicsSub")}</p>
          </div>
          {data.tags.length === 0 ? (
            <p className="text-xs text-[#787774] dark:text-[#9B9A97]">{t("pulse.noTopics")}</p>
          ) : (
            <ol className="space-y-2">
              {data.tags.map((tag) => (
                <li key={tag.name}>
                  <Link
                    to={`/?tag=${encodeURIComponent(tag.name)}`}
                    className="group block rounded-[6px] px-2 py-2 transition-colors hover:bg-[#F7F6F3] dark:hover:bg-[#141413]"
                  >
                    <span className="flex items-baseline justify-between gap-3 text-xs">
                      <span className="min-w-0 font-mono font-medium wrap-anywhere text-[#2F3437] group-hover:text-[#346538] dark:text-[#D5D4D0] dark:group-hover:text-[#A3CFA7]">
                        #{tag.name}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums text-[#346538] dark:text-[#A3CFA7]">
                        {number.format(tag.total)}
                      </span>
                    </span>
                    <span aria-hidden="true" className="mt-1.5 block h-1 overflow-hidden rounded-full bg-[#F2F1EE] dark:bg-[#232321]">
                      <span
                        className="block h-full rounded-full bg-[#346538] dark:bg-[#A3CFA7]"
                        style={{ width: `${(100 * tag.total) / maxTag}%` }}
                      />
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

function ActivityChart({ daily, locale }: { daily: Day[]; locale: string }) {
  const { t } = useTranslation();
  const [selected, setSelected] = useState<number>();
  const number = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const shortDate = useMemo(
    () => new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", timeZone: "UTC" }),
    [locale]
  );
  const longDate = useMemo(
    () => new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }),
    [locale]
  );

  const dateLabel = (day: string, long = false) =>
    (long ? longDate : shortDate).format(new Date(`${day}T00:00:00Z`));

  const last = daily.length - 1;
  const active = selected ?? last;
  const day = daily[active];
  const max = Math.max(1, ...daily.map((point) => point.posts + point.questions));
  const ticks = Math.min(max, 4);
  const step = Math.ceil(max / ticks);
  const scale = step * ticks;

  return (
    <section className="editorial-card min-w-0 p-5" aria-labelledby="pulse-chart">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="pulse-chart" className="text-sm font-semibold">
            {t("pulse.dailyActivity")}
          </h2>
          <p className="mt-1 font-mono text-[11px] text-[#787774] dark:text-[#9B9A97]">
            {dateLabel(daily[0].day)} – {dateLabel(daily[last].day)} · {t("pulse.vietnamTime")}
          </p>
        </div>
        <div className="flex flex-wrap gap-3.5 text-xs text-[#787774] dark:text-[#9B9A97]">
          <span className="inline-flex items-center gap-1.5">
            <i aria-hidden="true" className="inline-block size-2 rounded-[2px] bg-[#346538] dark:bg-[#A3CFA7]" />
            {t("pulse.legendPosts")}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i aria-hidden="true" className="inline-block size-2 rounded-[2px] bg-[#C9B37E] dark:bg-[#E5C267]" />
            {t("pulse.legendQuestions")}
          </span>
        </div>
      </div>

      <p className="mt-4 min-h-7 font-mono text-xs text-[#2F3437] dark:text-[#D5D4D0]" aria-live="polite">
        {dateLabel(day.day, true)} ·{" "}
        <strong className="text-[#346538] dark:text-[#A3CFA7]">{number.format(day.posts)}</strong>{" "}
        {t("pulse.legendPosts").toLowerCase()} ·{" "}
        <strong className="text-[#956400] dark:text-[#E5C267]">{number.format(day.questions)}</strong>{" "}
        {t("pulse.legendQuestions").toLowerCase()}
      </p>

      <div className="mt-2 grid grid-cols-[auto_minmax(0,1fr)] gap-2.5">
        <div
          aria-hidden="true"
          className="flex h-40 flex-col justify-between text-right font-mono text-[10px] leading-none text-[#787774] dark:text-[#9B9A97] sm:h-48"
        >
          {Array.from({ length: ticks + 1 }, (_, index) => ticks - index).map((tick) => (
            <span key={tick}>{number.format(tick * step)}</span>
          ))}
        </div>
        <div>
          <div
            className="grid h-40 border-b border-[#EAEAEA] text-[#F2F1EE] dark:border-[#2A2A28] dark:text-[#232321] sm:h-48"
            style={{
              gridTemplateColumns: `repeat(${daily.length}, minmax(0, 1fr))`,
              backgroundImage:
                "repeating-linear-gradient(to bottom, currentColor 0 1px, transparent 1px " + 100 / ticks + "%)",
            }}
          >
            {daily.map((point, index) => (
              <button
                key={point.day}
                type="button"
                aria-label={`${dateLabel(point.day, true)}: ${point.posts} ${t("pulse.legendPosts")}, ${point.questions} ${t("pulse.legendQuestions")}`}
                aria-pressed={index === active}
                onFocus={() => setSelected(index)}
                onClick={() => setSelected(index)}
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") setSelected(index);
                }}
                className={`flex h-full min-w-0 flex-col justify-end px-px transition-colors sm:px-0.5 ${
                  index === active
                    ? "bg-[#EDF3EC]/80 dark:bg-[#1E2B1F]/50"
                    : "hover:bg-[#F7F6F3] dark:hover:bg-[#141413]"
                }`}
              >
                <span
                  aria-hidden="true"
                  className="block w-full rounded-t-[2px] bg-[#C9B37E] dark:bg-[#E5C267]"
                  style={{ height: `${(100 * point.questions) / scale}%` }}
                />
                <span
                  aria-hidden="true"
                  className="block w-full bg-[#346538] dark:bg-[#A3CFA7]"
                  style={{ height: `${(100 * point.posts) / scale}%` }}
                />
              </button>
            ))}
          </div>
          <div
            aria-hidden="true"
            className="mt-2 flex justify-between font-mono text-[10px] text-[#787774] dark:text-[#9B9A97]"
          >
            {[0, Math.floor(last / 2), last].map((index) => (
              <span key={index}>{dateLabel(daily[index].day)}</span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
