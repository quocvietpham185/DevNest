import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { fetchFeed, type FeedItem } from "../lib/content";
import { ContentCard } from "../components/ContentCard";
import { EmptyState, ErrorState } from "../components/EmptyState";
import { HelpQueue } from "../components/HelpQueue";
import { IconPlus } from "../components/Icons";

export function QuestionList() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const needsHelp = params.get("view") === "help";
  const viewClass = (active: boolean) =>
    `rounded-[6px] px-3.5 py-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.98] ${
      active
        ? "bg-[#111111] text-white dark:bg-[#F5F4F0] dark:text-[#111111]"
        : "border border-[#EAEAEA] bg-white text-[#787774] hover:border-[#D6D5D0] hover:text-[#111111] dark:border-[#2A2A28] dark:bg-[#191918] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
    }`;

  return (
    <div className="flex flex-col gap-6">
      <header className="editorial-card flex flex-wrap items-end justify-between gap-4 p-6 sm:p-8">
        <div>
          <span className="inline-flex rounded-full bg-[#FBF3DB] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#956400] dark:bg-[#2F2815] dark:text-[#E5C267]">
            {t("questions.badge")}
          </span>
          <h1 className="font-editorial mt-2.5 text-3xl font-medium text-[#111111] dark:text-[#F5F4F0] sm:text-4xl">
            {t("questions.title")}
          </h1>
          <p className="mt-2 max-w-xl text-sm text-[#787774] dark:text-[#9B9A97]">{t("questions.subtitle")}</p>
        </div>
        <Link to="/questions/new" className="btn-primary px-4 py-2 text-xs">
          <IconPlus className="h-3.5 w-3.5" />
          <span>{t("questions.askButton")}</span>
        </Link>
      </header>

      <nav aria-label={t("questions.navAria")} className="flex flex-wrap gap-2">
        <Link to="/questions" aria-current={needsHelp ? undefined : "page"} className={viewClass(!needsHelp)}>
          {t("questions.tabAll")}
        </Link>
        <Link to="/questions?view=help" aria-current={needsHelp ? "page" : undefined} className={viewClass(needsHelp)}>
          {t("questions.tabHelp")}
        </Link>
      </nav>
      {needsHelp ? <HelpQueue /> : <AllQuestions />}
    </div>
  );
}

function AllQuestions() {
  const { t } = useTranslation();
  const [sort, setSort] = useState<"newest" | "answers">("newest");
  const [items, setItems] = useState<FeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchFeed({ kind: "question" })
      .then(setItems)
      .catch((err) => setError(err instanceof Error ? err.message : t("questions.loadError")))
      .finally(() => setLoading(false));
  }, [t]);

  const sortedItems = useMemo(
    () =>
      sort === "answers"
        ? [...items].sort((a, b) => (b.answerCount ?? 0) - (a.answerCount ?? 0))
        : items,
    [items, sort],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4 border-b border-[#EAEAEA] pb-3 text-xs dark:border-[#2A2A28]">
        <button
          type="button"
          onClick={() => setSort("newest")}
          className={`transition-colors ${
            sort === "newest"
              ? "font-semibold text-[#111111] underline decoration-2 underline-offset-8 dark:text-[#F5F4F0]"
              : "text-[#787774] hover:text-[#111111] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
          }`}
        >
          {t("questions.sortNewest")}
        </button>
        <button
          type="button"
          onClick={() => setSort("answers")}
          className={`transition-colors ${
            sort === "answers"
              ? "font-semibold text-[#111111] underline decoration-2 underline-offset-8 dark:text-[#F5F4F0]"
              : "text-[#787774] hover:text-[#111111] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
          }`}
        >
          {t("questions.sortAnswers")}
        </button>
      </div>

      {loading ? (
        <div className="flex flex-col gap-4">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="editorial-card p-6">
              <div className="skeleton-shimmer h-4 w-20 rounded-full bg-[#EAEAEA] dark:bg-[#232321]" />
              <div className="skeleton-shimmer mt-3 h-5 w-2/3 rounded-[4px] bg-[#EAEAEA] dark:bg-[#232321]" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} />
      ) : items.length === 0 ? (
        <EmptyState title={t("questions.emptyTitle")} hint={t("questions.emptyHint")} />
      ) : (
        <ul className="flex flex-col gap-4">
          {sortedItems.map((item, idx) => (
            <ContentCard key={item.id} item={item} index={idx} />
          ))}
        </ul>
      )}
    </div>
  );
}
