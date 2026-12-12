import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { fetchContentById, type FeedItem } from "../lib/content";
import { CommentSection } from "../components/CommentSection";
import { TagPill } from "../components/TagPill";
import { ErrorState } from "../components/EmptyState";
import { LikeButton } from "../components/LikeButton";
import { BookmarkButton } from "../components/BookmarkButton";
import { ReportButton } from "../components/ReportButton";
import { ContentOwnerActions } from "../components/ContentOwnerActions";
import { CodeBlock } from "../components/CodeBlock";
import { setPageMetadata } from "../lib/seo";

export function QuestionDetail() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<FeedItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!id) return;
    fetchContentById(id)
      .then(setItem)
      .catch((err) => setError(err instanceof Error ? err.message : t("questionDetail.notFound")));
  }, [id, t]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (item) setPageMetadata(item.title, item.excerpt ?? undefined);
  }, [item]);

  if (error) return <ErrorState message={error} />;
  if (!item) {
    return (
      <div className="editorial-card p-6">
        <div className="skeleton-shimmer h-6 w-1/3 rounded-[4px] bg-[#EAEAEA] dark:bg-[#232321]" />
        <div className="skeleton-shimmer mt-3 h-4 w-2/3 rounded-[4px] bg-[#F2F1EE] dark:bg-[#1E1E1C]" />
      </div>
    );
  }

  const statusLabel =
    item.status === "open" || item.status === "resolved" ? t(`content.questionStatus.${item.status}`) : item.status;

  return (
    <article className="flex flex-col gap-6">
      <header className="editorial-card p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#FBF3DB] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#956400] dark:bg-[#2B2413] dark:text-[#E5C267]">
            {t("content.kinds.question")}
          </span>
          {statusLabel && (
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                item.status === "resolved"
                  ? "bg-[#EDF3EC] text-[#346538] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]"
                  : "bg-[#F7F6F3] text-[#787774] dark:bg-[#232321] dark:text-[#9B9A97]"
              }`}
            >
              {statusLabel}
            </span>
          )}
        </div>

        <h1 className="font-editorial mt-3 text-2xl font-medium text-[#111111] dark:text-[#F5F4F0] sm:text-3xl">
          {item.title}
        </h1>

        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-xs text-[#787774] dark:text-[#9B9A97]">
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

        <div className="markdown-body mt-5 border-t border-[#EAEAEA] pt-5 text-[15px] dark:border-[#2A2A28] dark:text-[#E3E2DE]">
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

        <div className="mt-4">
          <ContentOwnerActions item={item} editPath={`/question/${item.id}/edit`} afterDelete="/questions" />
        </div>
      </header>

      <div className="editorial-card flex flex-col gap-5 p-6">
        <div className="flex items-center gap-2 border-b border-[#EAEAEA] pb-4 dark:border-[#2A2A28]">
          <LikeButton contentId={item.id} />
          <BookmarkButton contentId={item.id} />
          <ReportButton contentId={item.id} authorId={item.authorId} />
        </div>

        <CommentSection contentId={item.id} isQuestion questionAuthorId={item.author?.id} onAccepted={load} />
      </div>
    </article>
  );
}
