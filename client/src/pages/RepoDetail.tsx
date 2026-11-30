import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { fetchContentById, type FeedItem } from "../lib/content";
import {
  fetchRepoReadme,
  refreshRepoMetadata,
  summarizeWithAi,
  type AiSummaryResult,
  type FullReadme,
} from "../lib/api";
import { LikeButton } from "../components/LikeButton";
import { BookmarkButton } from "../components/BookmarkButton";
import { ReportButton } from "../components/ReportButton";
import { CommentSection } from "../components/CommentSection";
import { ErrorState } from "../components/EmptyState";
import { ContentOwnerActions } from "../components/ContentOwnerActions";
import { RepositoryReadme } from "../components/RepositoryReadme";
import { TagPill } from "../components/TagPill";
import {
  IconArrowUpRight,
  IconBook,
  IconCode,
  IconRefresh,
  IconSpark,
  IconStar,
} from "../components/Icons";
import { setPageMetadata } from "../lib/seo";

export function RepoDetail() {
  const { id } = useParams<{ id: string }>();
  return <RepositoryPage key={id} id={id} />;
}

function RepositoryPage({ id }: { id?: string }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language === "vi" ? "vi-VN" : "en-US";
  const [item, setItem] = useState<FeedItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [readme, setReadme] = useState<FullReadme | null>(null);
  const [readmeLoading, setReadmeLoading] = useState(false);
  const [readmeError, setReadmeError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshMsg, setRefreshMsg] = useState<string | null>(null);
  const [aiSummary, setAiSummary] = useState<AiSummaryResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;
    fetchContentById(id)
      .then((data) => {
        if (active) setItem(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : t("repoDetail.notFound"));
      });
    return () => {
      active = false;
    };
  }, [id, t]);

  useEffect(() => {
    if (item) setPageMetadata(`${item.repoOwner}/${item.repoName}`, item.excerpt ?? undefined);
  }, [item]);

  async function loadReadme() {
    if (!item?.githubUrl) return;
    setReadmeLoading(true);
    setReadmeError(null);
    try {
      const data = await fetchRepoReadme(item.githubUrl);
      setReadme(data);
    } catch (err) {
      setReadmeError(err instanceof Error ? err.message : t("repoDetail.readmeLoadError"));
    } finally {
      setReadmeLoading(false);
    }
  }

  async function handleRefreshMetadata() {
    if (!id) return;
    setRefreshing(true);
    setRefreshMsg(null);
    try {
      const res = await refreshRepoMetadata(id);
      if (res.metadata) {
        setItem((prev) =>
          prev
            ? {
                ...prev,
                stars: res.metadata.stars,
                excerpt: res.metadata.description,
                language: res.metadata.primaryLanguage,
              }
            : null
        );
        setRefreshMsg(t("repoDetail.syncSuccess"));
      }
    } catch (err) {
      setRefreshMsg(err instanceof Error ? err.message : t("repoDetail.syncError"));
    } finally {
      setRefreshing(false);
    }
  }

  if (error) return <ErrorState message={error} />;
  if (!item) {
    return (
      <div className="editorial-card p-6">
        <div className="skeleton-shimmer h-6 w-1/3 rounded-[4px] bg-[#EAEAEA] dark:bg-[#232321]" />
        <div className="skeleton-shimmer mt-3 h-4 w-2/3 rounded-[4px] bg-[#F2F1EE] dark:bg-[#1E1E1C]" />
      </div>
    );
  }

  return (
    <article className="flex flex-col gap-6">
      <header className="editorial-card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#FDEBEC] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9F2F2D] dark:bg-[#2E191A] dark:text-[#F0A4A6]">
                {t("content.kinds.repo")}
              </span>
              {item.language && (
                <span className="rounded-full bg-[#F7F6F3] px-2.5 py-0.5 font-mono text-[11px] text-[#787774] dark:bg-[#232321] dark:text-[#9B9A97]">
                  {item.language}
                </span>
              )}
              {typeof item.stars === "number" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FBF3DB] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#956400] dark:bg-[#2B2413] dark:text-[#E5C267]">
                  <IconStar filled className="h-3 w-3" />
                  {t("repoDetail.starsCount", { count: item.stars.toLocaleString(locale) } as Record<string, unknown>)}
                </span>
              )}
            </div>

            <h1 className="font-editorial mt-3 break-all text-2xl font-medium text-[#111111] dark:text-[#F5F4F0] sm:text-3xl">
              {item.repoOwner}/{item.repoName}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#787774] dark:text-[#9B9A97]">
              {item.author && (
                <span>
                  {t("repoDetail.sharedBy")}{" "}
                  <Link
                    to={`/u/${encodeURIComponent(item.author.username)}`}
                    className="font-medium text-[#111111] hover:underline dark:text-[#F5F4F0]"
                  >
                    @{item.author.username}
                  </Link>
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefreshMetadata}
            disabled={refreshing}
            className="btn-secondary px-3 py-1.5 text-xs disabled:opacity-50"
          >
            <IconRefresh className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            <span>{refreshing ? t("repoDetail.syncing") : t("repoDetail.refreshGithub")}</span>
          </button>
        </div>

        {refreshMsg && (
          <p className="mt-3 text-xs font-medium text-[#346538] dark:text-[#A3CFA7]">{refreshMsg}</p>
        )}

        {item.excerpt && (
          <p className="mt-4 text-[15px] leading-relaxed text-[#2F3437] dark:text-[#D5D4D0]">{item.excerpt}</p>
        )}

        {item.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {item.tags.map((tag) => (
              <TagPill key={tag} tag={tag} />
            ))}
          </div>
        )}

        {item.bodyMarkdown && (
          <div className="mt-5 rounded-[8px] border border-[#EAEAEA] bg-[#F7F6F3] p-4 text-sm text-[#2F3437] dark:border-[#2A2A28] dark:bg-[#141413] dark:text-[#D5D4D0]">
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#346538] dark:text-[#A3CFA7]">
              {t("repoDetail.whyNotable")}
            </p>
            <p className="leading-relaxed">{item.bodyMarkdown}</p>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          {item.githubUrl && (
            <a
              href={item.githubUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-primary px-4 py-2 text-xs"
            >
              <span>{t("repoDetail.viewOnGithub")}</span>
              <IconArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}

          {!readme && (
            <button
              type="button"
              onClick={loadReadme}
              disabled={readmeLoading}
              className="btn-secondary px-4 py-2 text-xs disabled:opacity-50"
            >
              <IconBook className="h-3.5 w-3.5" />
              <span>{readmeLoading ? t("repoDetail.loadingReadme") : t("repoDetail.readReadme")}</span>
            </button>
          )}
        </div>

        <div className="mt-4">
          <ContentOwnerActions item={item} editPath={`/repo/${item.id}/edit`} afterDelete="/repos" />
        </div>
      </header>

      {readmeError && <ErrorState message={readmeError} />}

      {readme && (
        <section className="editorial-card p-6 sm:p-8">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#EAEAEA] pb-3.5 dark:border-[#2A2A28]">
            <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-[#111111] dark:text-[#F5F4F0]">
              <IconCode className="h-3.5 w-3.5 text-[#787774]" />
              <span>{readme.name}</span>
            </span>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={aiLoading}
                onClick={async () => {
                  setAiLoading(true);
                  setAiError(null);
                  try {
                    const res = await summarizeWithAi(readme.content, item.title);
                    setAiSummary(res);
                  } catch (err) {
                    setAiError(err instanceof Error ? err.message : t("repoDetail.summarizeError"));
                  } finally {
                    setAiLoading(false);
                  }
                }}
                className="btn-primary px-3 py-1.5 text-xs disabled:opacity-50"
              >
                <IconSpark className="h-3.5 w-3.5" />
                <span>{aiLoading ? t("repoDetail.summarizing") : t("repoDetail.summarizeAi")}</span>
              </button>
              <span className="font-mono text-[11px] text-[#787774] dark:text-[#9B9A97]">
                {t("repoDetail.autoFetchLabel", { size: (readme.size / 1024).toFixed(1) })}
              </span>
            </div>
          </div>

          {aiError && <ErrorState message={aiError} />}

          {aiSummary && (
            <div className="mb-6 rounded-[8px] border border-[#EAEAEA] bg-[#EDF3EC]/50 p-4 text-sm dark:border-[#2A2A28] dark:bg-[#1E2B1F]/40">
              <p className="mb-1.5 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#346538] dark:text-[#A3CFA7]">
                <IconSpark className="h-3 w-3" />
                <span>
                  {aiSummary.source === "gemini" ? t("repoDetail.summaryGemini") : t("repoDetail.summaryFallback")}
                </span>
              </p>
              <p className="leading-relaxed text-[#111111] dark:text-[#F5F4F0]">{aiSummary.summary}</p>
              {aiSummary.highlights.length > 0 && (
                <ul className="mt-2.5 list-disc space-y-1 pl-5 text-xs text-[#2F3437] dark:text-[#D5D4D0]">
                  {aiSummary.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <RepositoryReadme readme={readme} />
        </section>
      )}

      <div className="editorial-card flex flex-col gap-5 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAEAEA] pb-4 dark:border-[#2A2A28]">
          <div className="flex items-center gap-2">
            <LikeButton contentId={item.id} />
            <BookmarkButton contentId={item.id} />
          </div>
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-[#787774] dark:text-[#9B9A97]">{t("repoDetail.cacheFooter")}</span>
            <ReportButton contentId={item.id} authorId={item.authorId} />
          </div>
        </div>

        <CommentSection contentId={item.id} />
      </div>
    </article>
  );
}
