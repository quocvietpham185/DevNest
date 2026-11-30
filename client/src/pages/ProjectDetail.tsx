import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { fetchContentById, type FeedItem } from "../lib/content";
import { LikeButton } from "../components/LikeButton";
import { BookmarkButton } from "../components/BookmarkButton";
import { ReportButton } from "../components/ReportButton";
import { CommentSection } from "../components/CommentSection";
import { TagPill } from "../components/TagPill";
import { ErrorState } from "../components/EmptyState";
import { ContentOwnerActions } from "../components/ContentOwnerActions";
import { ProjectTasks } from "../components/ProjectTasks";
import { IconArrowUpRight } from "../components/Icons";
import { setPageMetadata } from "../lib/seo";

export function ProjectDetail() {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const [item, setItem] = useState<FeedItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    fetchContentById(id)
      .then(setItem)
      .catch((err) => setError(err instanceof Error ? err.message : t("projectDetail.notFound")));
  }, [id, t]);

  useEffect(() => {
    if (item) setPageMetadata(item.title, item.excerpt ?? undefined);
  }, [item]);

  if (error) return <ErrorState message={error} />;
  if (!item || item.id !== id) {
    return (
      <div className="editorial-card p-6">
        <div className="skeleton-shimmer h-6 w-1/3 rounded-[4px] bg-[#EAEAEA] dark:bg-[#232321]" />
        <div className="skeleton-shimmer mt-3 h-4 w-2/3 rounded-[4px] bg-[#F2F1EE] dark:bg-[#1E1E1C]" />
      </div>
    );
  }
  if (item.kind !== "project") return <ErrorState message={t("projectDetail.notFound")} />;

  const statusLabel =
    item.status === "in_progress" || item.status === "completed" || item.status === "looking_for_collaborators"
      ? t(`content.projectStatus.${item.status}`)
      : item.status;

  return (
    <article className="flex flex-col gap-6">
      <header className="editorial-card p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#E8F1FA] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#245885] dark:bg-[#162433] dark:text-[#98C3ED]">
            {t("content.kinds.project")}
          </span>
          {statusLabel && (
            <span className="rounded-full bg-[#EDF3EC] px-2.5 py-0.5 text-[11px] font-semibold text-[#346538] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]">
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

        <p className="mt-5 whitespace-pre-wrap text-[15px] leading-relaxed text-[#2F3437] dark:text-[#D5D4D0]">
          {item.description}
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-2.5">
          {item.demoUrl && (
            <a href={item.demoUrl} target="_blank" rel="noreferrer" className="btn-primary px-4 py-2 text-xs">
              <span>{t("projectDetail.viewDemo")}</span>
              <IconArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}
          {item.githubUrl && (
            <a href={item.githubUrl} target="_blank" rel="noreferrer" className="btn-secondary px-4 py-2 text-xs">
              <span>{t("projectDetail.viewRepo")}</span>
              <IconArrowUpRight className="h-3.5 w-3.5" />
            </a>
          )}
        </div>

        <div className="mt-4">
          <ContentOwnerActions item={item} editPath={`/project/${item.id}/edit`} afterDelete="/" />
        </div>
      </header>

      <ProjectTasks key={item.id} project={{ id: item.id, authorId: item.authorId }} />

      {item.status === "looking_for_collaborators" && (
        <p className="rounded-[10px] border border-[#EAEAEA] bg-[#EDF3EC]/60 p-4 text-sm text-[#346538] dark:border-[#2A2A28] dark:bg-[#1E2B1F]/40 dark:text-[#A3CFA7]">
          {t("projectDetail.recruitingBanner")}
        </p>
      )}

      <div className="editorial-card flex flex-col gap-5 p-6">
        <div className="flex items-center gap-2 border-b border-[#EAEAEA] pb-4 dark:border-[#2A2A28]">
          <LikeButton contentId={item.id} />
          <BookmarkButton contentId={item.id} />
          <ReportButton contentId={item.id} authorId={item.authorId} />
        </div>
        <CommentSection contentId={item.id} />
      </div>
    </article>
  );
}
