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
const panel = "min-w-0 border border-[#35372f] bg-[#161812]";

function dateLabel(day: string, long = false) {
  return (long ? longDate : shortDate).format(new Date(`${day}T00:00:00Z`));
}

export function Pulse() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const days = params.get("days") === "30" ? 30 : 7;

  return (
    <article className="min-w-0 space-y-5 rounded-[10px] border border-[#35372f] bg-[#0e100c] p-4 text-[#eef0e6] sm:p-7">
      <header className="flex flex-wrap items-end justify-between gap-5 border-b border-[#35372f] pb-5">
        <div>
          <h1 className="text-[clamp(2.25rem,7vw,4.6rem)] leading-[0.97] font-bold tracking-[-0.065em]">DevNest <span className="text-[#d4f287]">Pulse</span></h1>
          <p className="mt-3 text-sm leading-6 text-[#b8bdad]">{t("pulse.subtitle")}</p>
        </div>
        <div className="inline-flex border border-[#454938] p-1" role="group" aria-label={t("pulse.rangeAria")}>
          {[7, 30].map((option) => (
            <button key={option} type="button" aria-pressed={option === days}
              onClick={() => setParams(option === 30 ? { days: "30" } : {})}
              className={`min-h-10 px-3 font-mono text-sm font-semibold focus-visible:outline-2 focus-visible:outline-[#d4f287] ${option === days ? "bg-[#d4f287] text-[#151a0d]" : "text-[#c9cdbc] hover:bg-[#272b20]"}`}>
              {t("pulse.daysOption", { days: option })}
            </button>
          ))}
        </div>
      </header>
      <PulseResults key={days} days={days} />
      <nav aria-label="Community links" className="flex flex-wrap gap-x-5 gap-y-2 border-t border-[#35372f] pt-4 text-sm text-[#d4f287]">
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
    <div role="alert">
      <ErrorState message={t("pulse.loadError")} />
      <button className="mt-3 text-sm text-[#d4f287] underline" onClick={() => { setError(false); setAttempt((value) => value + 1); }}>{t("actions.retry")}</button>
    </div>
  );
  if (!data) return <p role="status" className={`${panel} p-5 text-sm text-[#b8bdad]`}>{t("pulse.loading")}</p>;

  const metrics = [
    { label: t("pulse.newPosts"), value: data.posts, note: t("pulse.inDays", { days }), to: "/?kind=post" },
    { label: t("pulse.newQuestions"), value: data.questions, note: t("pulse.inDays", { days }), to: "/questions" },
    { label: t("pulse.resolved"), value: data.resolved, note: t("pulse.amongQuestions"), to: "/questions" },
    { label: t("pulse.openTasks"), value: data.openTasks, note: t("pulse.unclaimed"), to: "/collaborations?view=tasks" },
  ];
  const maxTag = data.tags[0]?.total ?? 1;

  return (
    <>
      <ul aria-label="Số liệu cộng đồng" className="grid grid-cols-2 gap-px border border-[#35372f] bg-[#35372f] lg:grid-cols-4">
        {metrics.map((metric) => (
          <li key={metric.label} className="min-w-0 bg-[#161812]">
            <Link to={metric.to} className="group flex h-full min-h-32 flex-col p-3 hover:bg-[#22261a] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#d4f287] sm:p-5">
              <span className="flex items-start justify-between gap-1 text-sm font-medium">{metric.label}<span aria-hidden="true" className="text-[#a3aa95] group-hover:text-[#d4f287]">↗</span></span>
              <strong className="mt-2 font-mono text-[clamp(1.55rem,4.5vw,3rem)] leading-none tracking-tight break-all text-[#d4f287] tabular-nums">{number.format(metric.value)}</strong>
              <span className="mt-2 text-xs text-[#b8bdad]">{metric.note}</span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ActivityChart daily={data.daily} />
        <section className={`${panel} space-y-4 p-4 sm:p-5`} aria-labelledby="pulse-tags">
          <div>
            <h2 id="pulse-tags" className="text-lg font-semibold">{t("pulse.topTopics")}</h2>
            <p className="mt-1 text-xs text-[#b8bdad]">{t("pulse.topTopicsSub")}</p>
          </div>
          {data.tags.length === 0 ? <p className="text-sm text-[#b8bdad]">{t("pulse.noTopics")}</p> : (
            <ol className="space-y-2">
              {data.tags.map((tag) => (
                <li key={tag.name}>
                  <Link to={`/?tag=${encodeURIComponent(tag.name)}`} className="group block border-b border-[#35372f] px-1 py-2 hover:bg-[#22261a] focus-visible:outline-2 focus-visible:outline-[#d4f287]">
                    <span className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="min-w-0 wrap-anywhere group-hover:text-[#d4f287]">#{tag.name}</span>
                      <span className="shrink-0 font-mono text-[#d4f287]" aria-label={`${tag.total} nội dung`}>{number.format(tag.total)}</span>
                    </span>
                    <span aria-hidden="true" className="mt-2 block h-0.5 bg-[#373d2a]">
                      <span className="block h-full bg-[#aeca69]" style={{ width: `${100 * tag.total / maxTag}%` }} />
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
  const step = Math.ceil(max / 4);
  const scale = step * 4;

  return (
    <section className={`${panel} p-4 sm:p-5`} aria-labelledby="pulse-chart">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="pulse-chart" className="text-lg font-semibold">Hoạt động theo ngày</h2>
          <p className="mt-1 text-xs text-[#b8bdad]">{dateLabel(daily[0].day)} – {dateLabel(daily[last].day)} · Giờ Việt Nam</p>
        </div>
        <div className="flex flex-wrap gap-3 text-xs text-[#d6d9cd]">
          <span><i aria-hidden="true" className="mr-1.5 inline-block size-2 bg-[#d4f287]" />Bài viết</span>
          <span><i aria-hidden="true" className="mr-1.5 inline-block size-2 bg-[#788867]" />Câu hỏi</span>
        </div>
      </div>
      <p className="mt-4 min-h-9 text-xs leading-5 text-[#d6d9cd]" aria-live="polite">
        {dateLabel(day.day, true)} · <strong className="text-[#d4f287]">{number.format(day.posts)}</strong> bài viết · <strong>{number.format(day.questions)}</strong> câu hỏi
      </p>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
        <div aria-hidden="true" className="flex h-40 flex-col justify-between text-right font-mono text-[10px] leading-none text-[#b8bdad] sm:h-48">
          {[4, 3, 2, 1, 0].map((tick) => <span key={tick}>{number.format(tick * step)}</span>)}
        </div>
        <div>
          <div className="grid h-40 border-b border-[#454938] sm:h-48" style={{
            gridTemplateColumns: `repeat(${daily.length}, minmax(0, 1fr))`,
            backgroundImage: "repeating-linear-gradient(to bottom, #35372f 0 1px, transparent 1px 25%)",
          }}>
            {daily.map((point, index) => (
              <button key={point.day} type="button"
                aria-label={`${dateLabel(point.day, true)}: ${point.posts} bài viết, ${point.questions} câu hỏi`}
                aria-pressed={index === active}
                onFocus={() => setSelected(index)} onClick={() => setSelected(index)}
                onPointerEnter={(event) => { if (event.pointerType === "mouse") setSelected(index); }}
                className={`flex h-full min-w-0 flex-col justify-end px-px focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#d4f287] sm:px-0.5 ${index === active ? "bg-[#d4f287]/12" : "hover:bg-[#d4f287]/8"}`}>
                <span aria-hidden="true" className="block w-full bg-[#788867]" style={{ height: `${100 * point.questions / scale}%` }} />
                <span aria-hidden="true" className="block w-full bg-[#d4f287]" style={{ height: `${100 * point.posts / scale}%` }} />
              </button>
            ))}
          </div>
          <div aria-hidden="true" className="mt-2 flex justify-between font-mono text-[10px] text-[#b8bdad]">
            {[0, Math.floor(last / 2), last].map((index) => <span key={index}>{dateLabel(daily[index].day)}</span>)}
          </div>
        </div>
      </div>
    </section>
  );
}
