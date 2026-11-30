import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { fetchAcceptedAnswerCount, fetchProfileByUsername, type Profile as ProfileType } from "../lib/profile";
import { fetchFeed, type FeedItem } from "../lib/content";
import { fetchBookmarkedItems, fetchFollowerCount } from "../lib/social";
import {
  fetchGitHubActivity,
  fetchGitHubPinnedRepos,
  syncGitHubProfile,
  type GitHubActivityEvent,
  type PinnedRepo,
} from "../lib/api";
import { ContentCard } from "../components/ContentCard";
import { EmptyState, ErrorState } from "../components/EmptyState";
import { FollowUserButton } from "../components/FollowUserButton";
import {
  IconArrowUpRight,
  IconBolt,
  IconBuilding,
  IconGitBranch,
  IconGithub,
  IconMapPin,
  IconRefresh,
  IconStar,
  IconUsers,
} from "../components/Icons";
import { useSession } from "../hooks/useSession";
import { setPageMetadata } from "../lib/seo";

type Tab = "posts" | "bookmarks" | "pinned" | "activity";

const QA_BADGES = [
  { minimum: 25, key: "expert" as const },
  { minimum: 5, key: "contributor" as const },
  { minimum: 1, key: "helper" as const },
];

export function Profile() {
  const { username } = useParams<{ username: string }>();
  return <ProfilePage key={username} username={username} />;
}

function ProfilePage({ username }: { username?: string }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith("vi") ? "vi-VN" : "en-US";
  const { session } = useSession();
  const [profile, setProfile] = useState<ProfileType | null>(null);
  const [items, setItems] = useState<FeedItem[]>([]);
  const [bookmarks, setBookmarks] = useState<FeedItem[]>([]);
  const [pinnedRepos, setPinnedRepos] = useState<PinnedRepo[]>([]);
  const [activity, setActivity] = useState<GitHubActivityEvent[]>([]);
  const [followerCount, setFollowerCount] = useState(0);
  const [acceptedAnswers, setAcceptedAnswers] = useState<number | null>(null);
  const [tab, setTab] = useState<Tab>("posts");
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!username) return;
    let active = true;
    fetchProfileByUsername(username)
      .then(async (p) => {
        if (!active) return;
        setProfile(p);
        if (p) {
          setPageMetadata(`@${p.username}`, p.bio ?? t("profile.seoBio", { username: p.username }));
          void fetchAcceptedAnswerCount(p.id)
            .then((count) => { if (active) setAcceptedAnswers(count); })
            .catch(() => { /* Keep the profile usable if Q&A stats are unavailable. */ });
          // includeDrafts: RLS only returns drafts to their author, so other
          // visitors still see published content only.
          const [feed, count] = await Promise.all([
            fetchFeed({ authorId: p.id, includeDrafts: true, limit: 100 }),
            fetchFollowerCount(p.id),
          ]);
          if (!active) return;
          setItems(feed);
          setFollowerCount(count);

          // Phase 2: Load GitHub Pinned Repos & Activity
          if (p.githubUsername) {
            fetchGitHubPinnedRepos(p.githubUsername)
              .then(setPinnedRepos)
              .catch(() => setPinnedRepos(p.pinnedRepos ?? []));

            fetchGitHubActivity(p.githubUsername)
              .then(setActivity)
              .catch(() => setActivity(p.githubActivity ?? []));
          }
        }
      })
      .catch((err) => { if (active) setError(err instanceof Error ? err.message : t("profile.loadError")); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [username, locale, t]);

  const isOwnProfile = session?.user.id === profile?.id;
  const qaBadge = acceptedAnswers === null ? undefined : QA_BADGES.find(({ minimum }) => acceptedAnswers >= minimum);

  useEffect(() => {
    if (tab === "bookmarks" && isOwnProfile && session) {
      fetchBookmarkedItems(session.user.id).then(setBookmarks);
    }
  }, [tab, isOwnProfile, session]);

  async function handleSync() {
    if (!session || !profile?.githubUsername) return;
    setSyncing(true);
    setSyncMsg(null);
    try {
      const res = await syncGitHubProfile(session.user.id, profile.githubUsername);
      if (res.profile) {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                company: res.profile.company,
                location: res.profile.location,
                followersCount: res.profile.followers,
                followingCount: res.profile.following,
                publicReposCount: res.profile.publicRepos,
              }
            : null
        );
        if (res.pinned) setPinnedRepos(res.pinned);
        if (res.activity) setActivity(res.activity);
        setSyncMsg(t("profile.syncSuccess"));
      }
    } catch (err) {
      setSyncMsg(err instanceof Error ? err.message : t("profile.syncError"));
    } finally {
      setSyncing(false);
    }
  }

  if (loading) return <p className="text-sm text-[#787774] dark:text-[#9B9A97]">{t("actions.loading")}</p>;
  if (error) return <ErrorState message={error} />;
  if (!profile) return <EmptyState title={t("profile.notFound")} />;

  return (
    <div className="flex flex-col gap-6">
      <header className="editorial-card flex flex-col gap-5 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt={profile.username}
                className="h-16 w-16 rounded-[10px] border border-[#EAEAEA] object-cover dark:border-[#2A2A28]"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-[10px] border border-[#EAEAEA] bg-[#F7F6F3] font-mono text-lg font-semibold text-[#111111] dark:border-[#2A2A28] dark:bg-[#232321] dark:text-[#F5F4F0]">
                {profile.username[0]?.toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="font-editorial text-2xl font-medium text-[#111111] dark:text-[#F5F4F0]">
                @{profile.username}
              </h1>
              {profile.githubUsername && (
                <a
                  href={`https://github.com/${profile.githubUsername}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#346538] hover:underline dark:text-[#A3CFA7]"
                >
                  <IconGithub className="h-3.5 w-3.5" />
                  <span>github.com/{profile.githubUsername}</span>
                  <IconArrowUpRight className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isOwnProfile && profile.githubUsername && (
              <button
                type="button"
                onClick={handleSync}
                disabled={syncing}
                className="btn-secondary px-3 py-1.5 text-xs disabled:opacity-50"
              >
                <IconRefresh className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
                <span>{syncing ? t("profile.syncing") : t("profile.syncGithub")}</span>
              </button>
            )}

            {isOwnProfile ? (
              <Link to="/settings/profile" className="btn-secondary px-3.5 py-1.5 text-xs">
                {t("profile.editProfile")}
              </Link>
            ) : (
              <FollowUserButton profileId={profile.id} />
            )}
          </div>
        </div>

        {syncMsg && <p className="text-xs text-[#346538] dark:text-[#A3CFA7]">{syncMsg}</p>}

        {profile.bio && <p className="max-w-2xl text-sm leading-relaxed text-[#2F3437] dark:text-[#D5D4D0]">{profile.bio}</p>}

        {qaBadge && acceptedAnswers !== null && (
          <section aria-label={t("profile.qaContribAria")} className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span className="rounded-full bg-[#EDF3EC] px-3 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#346538] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]">
              {t(`profile.qaBadges.${qaBadge.key}`)}
            </span>
            <span className="font-mono text-xs text-[#787774] dark:text-[#9B9A97]">
              {t("profile.acceptedAnswers", { count: acceptedAnswers })}
            </span>
          </section>
        )}

        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#EAEAEA] pt-4 text-xs text-[#787774] dark:border-[#2A2A28] dark:text-[#9B9A97]">
          <span className="inline-flex items-center gap-1.5">
            <IconUsers className="h-3.5 w-3.5" />
            <span>{t("profile.followersOnDevNest", { count: followerCount })}</span>
          </span>
          {profile.company && (
            <span className="inline-flex items-center gap-1.5">
              <IconBuilding className="h-3.5 w-3.5" />
              <span>{profile.company}</span>
            </span>
          )}
          {profile.location && (
            <span className="inline-flex items-center gap-1.5">
              <IconMapPin className="h-3.5 w-3.5" />
              <span>{profile.location}</span>
            </span>
          )}
          {profile.followersCount !== undefined && profile.followersCount > 0 && (
            <span className="inline-flex items-center gap-1.5 font-mono">
              <IconStar className="h-3.5 w-3.5" />
              <span>{t("profile.githubFollowers", { count: profile.followersCount })}</span>
            </span>
          )}
          {profile.publicReposCount !== undefined && profile.publicReposCount > 0 && (
            <span className="inline-flex items-center gap-1.5 font-mono">
              <IconGitBranch className="h-3.5 w-3.5" />
              <span>{t("profile.publicRepos", { count: profile.publicReposCount })}</span>
            </span>
          )}
        </div>
      </header>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1 rounded-[8px] border border-[#EAEAEA] bg-white p-1 dark:border-[#2A2A28] dark:bg-[#191918]" style={{ width: "fit-content" }}>
        <button
          onClick={() => setTab("posts")}
          className={`rounded-[6px] px-3.5 py-1.5 text-xs font-medium transition-colors ${
            tab === "posts"
              ? "bg-[#111111] text-white dark:bg-[#F5F4F0] dark:text-[#111111]"
              : "text-[#787774] hover:text-[#111111] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
          }`}
        >
          {t("profile.tabPosts", { count: items.length })}
        </button>

        {isOwnProfile && (
          <button
            onClick={() => setTab("bookmarks")}
            className={`rounded-[6px] px-3.5 py-1.5 text-xs font-medium transition-colors ${
              tab === "bookmarks"
                ? "bg-[#111111] text-white dark:bg-[#F5F4F0] dark:text-[#111111]"
                : "text-[#787774] hover:text-[#111111] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
            }`}
          >
            {t("profile.tabBookmarks")}
          </button>
        )}

        {profile.githubUsername && (
          <>
            <button
              onClick={() => setTab("pinned")}
              className={`rounded-[6px] px-3.5 py-1.5 text-xs font-medium transition-colors ${
                tab === "pinned"
                  ? "bg-[#111111] text-white dark:bg-[#F5F4F0] dark:text-[#111111]"
                  : "text-[#787774] hover:text-[#111111] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
              }`}
            >
              {t("profile.tabPinned", { count: pinnedRepos.length })}
            </button>
            <button
              onClick={() => setTab("activity")}
              className={`rounded-[6px] px-3.5 py-1.5 text-xs font-medium transition-colors ${
                tab === "activity"
                  ? "bg-[#111111] text-white dark:bg-[#F5F4F0] dark:text-[#111111]"
                  : "text-[#787774] hover:text-[#111111] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
              }`}
            >
              {t("profile.tabActivity")}
            </button>
          </>
        )}
      </div>

      {/* Content based on tab */}
      {tab === "posts" && (
        items.length === 0 ? (
          <EmptyState title={t("profile.emptyPosts")} />
        ) : (
          <ul className="flex flex-col gap-4">
            {items.map((item, idx) => (
              <ContentCard key={item.id} item={item} index={idx} />
            ))}
          </ul>
        )
      )}

      {tab === "bookmarks" && (
        bookmarks.length === 0 ? (
          <EmptyState title={t("profile.emptyBookmarks")} />
        ) : (
          <ul className="flex flex-col gap-4">
            {bookmarks.map((item, idx) => (
              <ContentCard key={item.id} item={item} index={idx} />
            ))}
          </ul>
        )
      )}

      {tab === "pinned" && (
        pinnedRepos.length === 0 ? (
          <EmptyState title={t("profile.emptyPinned")} />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {pinnedRepos.map((repo) => (
              <a
                key={repo.name}
                href={repo.url}
                target="_blank"
                rel="noreferrer"
                className="editorial-card editorial-card-interactive flex flex-col justify-between p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-semibold text-[#111111] dark:text-[#F5F4F0]">
                      {repo.name}
                    </span>
                    <IconArrowUpRight className="h-3.5 w-3.5 text-[#787774]" />
                  </div>
                  {repo.description && (
                    <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#787774] dark:text-[#9B9A97]">
                      {repo.description}
                    </p>
                  )}
                </div>
                <div className="mt-4 flex items-center gap-3.5 font-mono text-xs text-[#787774] dark:text-[#9B9A97]">
                  {repo.language && (
                    <span className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-[#346538] dark:bg-[#A3CFA7]" />
                      {repo.language}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1">
                    <IconStar className="h-3 w-3" />
                    {repo.stars}
                  </span>
                </div>
              </a>
            ))}
          </div>
        )
      )}

      {tab === "activity" && (
        activity.length === 0 ? (
          <EmptyState title={t("profile.emptyActivity")} />
        ) : (
          <ul className="editorial-card flex flex-col divide-y divide-[#EAEAEA] dark:divide-[#2A2A28]">
            {activity.map((ev) => (
              <li key={ev.id} className="flex items-start justify-between gap-4 p-4">
                <div className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] bg-[#F7F6F3] text-[#787774] dark:bg-[#232321] dark:text-[#9B9A97]">
                    <IconBolt className="h-3.5 w-3.5" />
                  </span>
                  <div>
                    <p className="text-sm font-medium text-[#111111] dark:text-[#F5F4F0]">{ev.summary}</p>
                    <a
                      href={`https://github.com/${ev.repo}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-mono text-xs text-[#346538] hover:underline dark:text-[#A3CFA7]"
                    >
                      <span>{ev.repo}</span>
                      <IconArrowUpRight className="h-3 w-3" />
                    </a>
                  </div>
                </div>
                <time className="shrink-0 font-mono text-[11px] text-[#9B9A97]">
                  {new Date(ev.createdAt).toLocaleDateString(locale)}
                </time>
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  );
}
