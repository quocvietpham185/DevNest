import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { searchContent, type ContentKind, type FeedItem } from "../lib/content";
import { ContentCard } from "../components/ContentCard";
import { EmptyState, ErrorState } from "../components/EmptyState";

const KIND_VALUES: (ContentKind | "all")[] = ["all", "post", "project", "question", "repo"];

export function Search() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const q = params.get("q") ?? "";
  const [kind, setKind] = useState<ContentKind | "all">("all");
  const [result, setResult] = useState<{ q: string; kind: typeof kind; items: FeedItem[]; error?: string }>();
  const current = result?.q === q && result.kind === kind ? result : undefined;
  const loading = Boolean(q && !current);
  const items = current?.items ?? [];
  const error = current?.error;

  useEffect(() => {
    if (!q) return;
    let active = true;
    searchContent(q, { kind: kind === "all" ? undefined : kind })
      .then((found) => {
        if (active) setResult({ q, kind, items: found });
      })
      .catch((err) => {
        if (active) setResult({ q, kind, items: [], error: err instanceof Error ? err.message : t("search.failed") });
      });
    return () => {
      active = false;
    };
  }, [q, kind, t]);

  return (
    <div className="flex flex-col gap-6">
      <header className="border-b border-[#EAEAEA] pb-5 dark:border-[#2A2A28]">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#787774] dark:text-[#9B9A97]">
          {t("search.eyebrow")}
        </p>
        <h1 className="font-editorial mt-1.5 text-3xl font-medium text-[#111111] dark:text-[#F5F4F0]">
          {t("search.resultsFor", { q })}
        </h1>
      </header>

      <div className="flex flex-wrap gap-1.5">
        {KIND_VALUES.map((value) => (
          <button
            type="button"
            key={value}
            onClick={() => setKind(value)}
            className={`rounded-[6px] px-3 py-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.98] ${
              kind === value
                ? "bg-[#111111] text-white dark:bg-[#F5F4F0] dark:text-[#111111]"
                : "border border-[#EAEAEA] bg-white text-[#787774] hover:border-[#D6D5D0] hover:text-[#111111] dark:border-[#2A2A28] dark:bg-[#191918] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
            }`}
          >
            {t(`content.kinds.${value}`)}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="text-xs text-[#787774] dark:text-[#9B9A97]">{t("search.searching")}</p>
      ) : error ? (
        <ErrorState message={error} />
      ) : items.length === 0 ? (
        <EmptyState title={t("search.emptyTitle")} hint={t("search.emptyHint")} />
      ) : (
        <ul className="flex flex-col gap-4">
          {items.map((item, idx) => (
            <ContentCard key={item.id} item={item} index={idx} />
          ))}
        </ul>
      )}
    </div>
  );
}
