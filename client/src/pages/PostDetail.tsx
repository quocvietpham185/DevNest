import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { fetchContentById, type FeedItem } from "../lib/content";
import { LikeButton } from "../components/LikeButton";
import { BookmarkButton } from "../components/BookmarkButton";
import { ReportButton } from "../components/ReportButton";
import { CommentSection } from "../components/CommentSection";
import { TagPill } from "../components/TagPill";
import { ErrorState } from "../components/EmptyState";
import { ContentOwnerActions } from "../components/ContentOwnerActions";
import { ReadingProgressBar } from "../components/ReadingProgressBar";
import { CodeBlock } from "../components/CodeBlock";
import { IconClock } from "../components/Icons";
import { setPageMetadata } from "../lib/seo";

export function PostDetail() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<FeedItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    fetchContentById(id)
      .then(setItem)
      .catch((err) => setError(err instanceof Error ? err.message : t("postDetail.notFound")));
  }, [id, t]);

  useEffect(() => {
    if (item) setPageMetadata(item.title, item.excerpt ?? undefined);
  }, [item]);

  if (error) return <ErrorState message={error} />;
  if (!item) {
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="skeleton-shimmer h-9 w-3/4 rounded-[6px] bg-[#EAEAEA] dark:bg-[#232321]" />
        <div className="skeleton-shimmer h-4 w-48 rounded-full bg-[#EAEAEA] dark:bg-[#232321]" />
        <div className="skeleton-shimmer h-64 w-full rounded-[10px] bg-[#EAEAEA]/70 dark:bg-[#1D1D1B]" />
      </div>
    );
  }

  const readMinutes = item.bodyMarkdown
    ? Math.max(1, Math.ceil(item.bodyMarkdown.trim().split(/\s+/).length / 200))
    : null;

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-8">
      <ReadingProgressBar />
      <header className="border-b border-[#EAEAEA] pb-6 dark:border-[#2A2A28]">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="rounded-full bg-[#EDF3EC] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#346538] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]">
            {t("content.kinds.post")}
          </span>
          {readMinutes && (
            <span className="inline-flex items-center gap-1 font-mono text-xs text-[#787774] dark:text-[#9B9A97]">
              <IconClock className="h-3.5 w-3.5" />
              <span>{t("postDetail.readTime", { minutes: readMinutes })}</span>
            </span>
          )}
        </div>

        <h1 className="font-editorial mt-3.5 text-3xl font-medium text-[#111111] sm:text-4xl dark:text-[#F5F4F0]">
          {item.title}
        </h1>

        <div className="mt-4 flex flex-wrap items-center gap-2.5 text-xs text-[#787774] dark:text-[#9B9A97]">
          {item.author && (
            <Link
              to={`/u/${encodeURIComponent(item.author.username)}`}
              className="font-medium text-[#111111] hover:underline dark:text-[#F5F4F0]"
            >
              @{item.author.username}
            </Link>
          )}
          {item.tags.map((tag) => (
            <TagPill key={tag} tag={tag} />
          ))}
        </div>

        <div className="mt-4">
          <ContentOwnerActions item={item} editPath={`/post/${item.id}/edit`} afterDelete="/" />
        </div>
      </header>

      <div className="editorial-card p-6 sm:p-9">
        <div className="markdown-body text-[15.5px] text-[#2F3437] dark:text-[#E3E2DE]">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            rehypePlugins={[rehypeHighlight]}
            components={{
              code: CodeBlock,
              pre: ({ children }) => <>{children}</>,
            }}
          >
            {item.bodyMarkdown ?? ""}
          </ReactMarkdown>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 border-t border-[#EAEAEA] pt-5 dark:border-[#2A2A28]">
        <LikeButton contentId={item.id} />
        <BookmarkButton contentId={item.id} />
        <ReportButton contentId={item.id} authorId={item.authorId} />
      </div>

      <CommentSection contentId={item.id} />
    </article>
  );
}
