import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { fetchFeed, type FeedItem } from "../lib/content";
import { ContentCard } from "./ContentCard";
import { EmptyState, ErrorState } from "./EmptyState";

const PAGE_SIZE = 20;
const fieldClass =
  "rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] px-3 py-1.5 text-xs text-[#111111] outline-none transition-colors focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#F5F4F0] dark:focus:border-[#9B9A97]";

function technologyTag(value: string) {
  return value.trim().replace(/^#/, "").trim().toLowerCase();
}

function queueParams(tag: string, oldestFirst: boolean, page = 1) {
  const params = new URLSearchParams({ view: "help" });
  if (tag) params.set("tag", tag);
  if (oldestFirst) params.set("sort", "oldest");
  if (page > 1) params.set("page", String(page));
  return params;
}

function queueUrl(tag: string, oldestFirst: boolean, page = 1) {
  return `/questions?${queueParams(tag, oldestFirst, page)}`;
}

export function HelpQueue() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const tag = technologyTag(params.get("tag") ?? "");
  const oldestFirst = params.get("sort") === "oldest";
  const requestedPage = Number(params.get("page"));
  const page =
    Number.isSafeInteger(requestedPage * PAGE_SIZE) && Number.isInteger(requestedPage) && requestedPage > 0
      ? requestedPage
      : 1;

  function applyFilter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = new FormData(event.currentTarget).get("tag");
    setParams(queueParams(technologyTag(String(value ?? "")), oldestFirst));
  }

  return (
    <>
      <form key={`filter:${tag}`} onSubmit={applyFilter} className="editorial-card flex flex-wrap items-end gap-3 p-4">
        <label className="flex min-w-0 grow basis-44 flex-col gap-1.5 text-xs font-medium text-[#787774] dark:text-[#9B9A97] sm:grow-0">
          <span>{t("helpQueue.techLabel")}</span>
          <input
            type="search"
            name="tag"
            defaultValue={tag}
            placeholder={t("helpQueue.techPlaceholder")}
            className={fieldClass}
          />
        </label>
        <button type="submit" className="btn-primary px-3.5 py-1.5 text-xs">
          {t("helpQueue.filter")}
        </button>
        {tag && (
          <Link
            to={queueUrl("", oldestFirst)}
            className="inline-flex items-center py-1.5 text-xs text-[#787774] underline underline-offset-4 hover:text-[#111111] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
          >
            {t("helpQueue.clearFilter")}
          </Link>
        )}
        <label className="flex flex-col gap-1.5 text-xs font-medium text-[#787774] dark:text-[#9B9A97] sm:ml-auto">
          <span>{t("helpQueue.sortLabel")}</span>
          <select
            value={oldestFirst ? "oldest" : "newest"}
            onChange={(event) => setParams(queueParams(tag, event.target.value === "oldest"))}
            className={fieldClass}
          >
            <option value="newest">{t("helpQueue.sortNewest")}</option>
            <option value="oldest">{t("helpQueue.sortOldest")}</option>
          </select>
        </label>
      </form>
      <HelpResults key={`results:${queueParams(tag, oldestFirst, page)}`} tag={tag} oldestFirst={oldestFirst} page={page} />
    </>
  );
}

function HelpResults({ tag, oldestFirst, page }: { tag: string; oldestFirst: boolean; page: number }) {
  const { t } = useTranslation();
  const [items, setItems] = useState<FeedItem[]>([]);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    fetchFeed({
      unanswered: true,
      tag: tag || undefined,
      oldestFirst,
      limit: PAGE_SIZE + 1,
      offset: (page - 1) * PAGE_SIZE,
    })
      .then((results) => {
        if (!active) return;
        setItems(results.slice(0, PAGE_SIZE));
        setHasNextPage(results.length > PAGE_SIZE);
        setStatus("ready");
      })
      .catch(() => {
        if (active) setStatus("error");
      });
    return () => {
      active = false;
    };
  }, [tag, oldestFirst, page, attempt]);

  if (status === "loading") {
    return (
      <p role="status" className="text-xs text-[#787774] dark:text-[#9B9A97]">
        {t("helpQueue.loading")}
      </p>
    );
  }
  if (status === "error") {
    return (
      <div className="flex flex-col items-start gap-2">
        <div role="alert">
          <ErrorState message={t("helpQueue.loadError")} />
        </div>
        <button
          type="button"
          className="btn-secondary px-3.5 py-1.5 text-xs"
          onClick={() => {
            setStatus("loading");
            setAttempt((current) => current + 1);
          }}
        >
          {t("actions.retry")}
        </button>
      </div>
    );
  }

  return (
    <>
      {items.length ? (
        <ul className="flex flex-col gap-3.5">
          {items.map((item, idx) => (
            <ContentCard
              key={item.id}
              item={item}
              index={idx}
              tagLink={(technology) => queueUrl(technology, oldestFirst)}
            />
          ))}
        </ul>
      ) : (
        <EmptyState
          title={page > 1 ? t("helpQueue.emptyPage") : t("helpQueue.emptyTitle")}
          hint={page === 1 && tag ? t("helpQueue.emptyHint") : undefined}
        />
      )}
      {(page > 1 || hasNextPage) && (
        <nav
          aria-label={t("helpQueue.paginationAria")}
          className="flex flex-wrap items-center justify-center gap-3 text-xs text-[#787774] dark:text-[#9B9A97]"
        >
          {page > 1 && (
            <Link to={queueUrl(tag, oldestFirst, page - 1)} className="btn-secondary px-3 py-1.5">
              {t("helpQueue.prevPage")}
            </Link>
          )}
          <span className="font-mono">{t("helpQueue.pageNumber", { page })}</span>
          {hasNextPage && (
            <Link to={queueUrl(tag, oldestFirst, page + 1)} className="btn-secondary px-3 py-1.5">
              {t("helpQueue.nextPage")}
            </Link>
          )}
        </nav>
      )}
    </>
  );
}
