import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import type { FeedItem } from "../lib/content";
import { TagPill } from "./TagPill";
import { Reveal } from "./Reveal";
import { IconArrowUpRight, IconHeart, IconMessage, IconStar } from "./Icons";

const KIND_BADGE_CLASS: Record<FeedItem["kind"], string> = {
  post: "bg-[#EDF3EC] text-[#346538] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]",
  project: "bg-[#E1F3FE] text-[#1F6C9F] dark:bg-[#162733] dark:text-[#8EC8EE]",
  question: "bg-[#FBF3DB] text-[#956400] dark:bg-[#2F2815] dark:text-[#E5C267]",
  repo: "bg-[#FDEBEC] text-[#9F2F2D] dark:bg-[#2E191A] dark:text-[#F0A4A6]",
};

const KIND_PATH: Record<FeedItem["kind"], string> = {
  post: "blog",
  project: "projects",
  repo: "repos",
  question: "questions",
};

function formatDate(iso: string, locale: string) {
  try {
    return new Date(iso).toLocaleDateString(locale, { day: "2-digit", month: "2-digit", year: "numeric" });
  } catch {
    return "";
  }
}

export function ContentCard({
  item,
  tagLink,
  index = 0,
}: {
  item: FeedItem;
  tagLink?: (tag: string) => string;
  index?: number;
}) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith("vi") ? "vi-VN" : "en-US";
  const href = `/${KIND_PATH[item.kind]}/${item.id}`;
  const statusLabel =
    item.kind === "project" && item.status
      ? t(`content.projectStatus.${item.status}`, { defaultValue: "" }) || null
      : item.kind === "question" && item.status
        ? t(`content.questionStatus.${item.status}`, { defaultValue: "" }) || null
        : null;
  const dateLabel = formatDate(item.createdAt, locale);

  return (
    <Reveal as="li" index={index} className="editorial-card editorial-card-interactive group p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] ${KIND_BADGE_CLASS[item.kind]}`}
          >
            {t(`content.kinds.${item.kind}`)}
          </span>
          {statusLabel && (
            <span className="rounded-full bg-[#F7F6F3] px-2.5 py-0.5 text-[11px] font-medium text-[#787774] dark:bg-[#232321] dark:text-[#9B9A97]">
              {statusLabel}
            </span>
          )}
          {item.kind === "repo" && item.language && (
            <span className="rounded-full bg-[#F7F6F3] px-2.5 py-0.5 font-mono text-[11px] text-[#787774] dark:bg-[#232321] dark:text-[#9B9A97]">
              {item.language}
            </span>
          )}
          {item.kind === "repo" && typeof item.stars === "number" && (
            <span className="inline-flex items-center gap-1 font-mono text-xs font-medium text-[#956400] dark:text-[#E5C267]">
              <IconStar filled className="h-3 w-3" />
              {item.stars.toLocaleString("en-US")}
            </span>
          )}
        </div>
        {dateLabel && (
          <time dateTime={item.createdAt} className="font-mono text-[11px] text-[#9B9A97] dark:text-[#787774]">
            {dateLabel}
          </time>
        )}
      </div>

      <Link
        to={href}
        className="mt-3 flex items-start justify-between gap-3 text-[18px] font-semibold leading-snug tracking-[-0.01em] text-[#111111] transition-colors group-hover:text-[#346538] dark:text-[#F5F4F0] dark:group-hover:text-[#A3CFA7]"
      >
        <span>{item.kind === "repo" && item.repoOwner ? `${item.repoOwner}/${item.repoName}` : item.title}</span>
        <IconArrowUpRight className="mt-1 h-4 w-4 shrink-0 text-[#9B9A97] opacity-0 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100" />
      </Link>

      {item.excerpt && (
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[#787774] dark:text-[#9B9A97]">{item.excerpt}</p>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EAEAEA] pt-3.5 dark:border-[#2A2A28]">
        <div className="flex flex-wrap items-center gap-2">
          {item.author && (
            <Link
              to={`/u/${encodeURIComponent(item.author.username)}`}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2F3437] transition-colors hover:text-[#111111] hover:underline dark:text-[#D5D4D0] dark:hover:text-[#F5F4F0]"
            >
              <span className="flex h-5 w-5 items-center justify-center rounded-[4px] border border-[#EAEAEA] bg-[#F7F6F3] font-mono text-[10px] font-semibold uppercase text-[#2F3437] dark:border-[#2E2E2B] dark:bg-[#232321] dark:text-[#D5D4D0]">
                {item.author.username.slice(0, 1)}
              </span>
              @{item.author.username}
            </Link>
          )}
          {item.tags.map((tag) => (
            <TagPill key={tag} tag={tag} to={tagLink?.(tag)} />
          ))}
        </div>

        <div className="flex items-center gap-3.5 font-mono text-xs text-[#787774] dark:text-[#9B9A97]">
          {typeof item.likeCount === "number" && (
            <span title={t("content.likesTitle")} className="inline-flex items-center gap-1 tabular-nums">
              <IconHeart className="h-3.5 w-3.5" />
              {item.likeCount}
            </span>
          )}
          {typeof item.answerCount === "number" && (
            <span
              title={item.kind === "question" ? t("content.answersTitle") : t("content.commentsTitle")}
              className="inline-flex items-center gap-1 tabular-nums"
            >
              <IconMessage className="h-3.5 w-3.5" />
              {item.answerCount}
            </span>
          )}
        </div>
      </div>
    </Reveal>
  );
}
