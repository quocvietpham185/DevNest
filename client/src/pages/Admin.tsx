import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  deleteContent,
  fetchAdminStats,
  fetchReports,
  fetchUsers,
  setReportStatus,
  setUserBanned,
  setUserRole,
  type AdminStats,
  type AdminUser,
  type ReportRow,
  type ReportStatus,
} from "../lib/admin";
import { fetchFeed, type ContentKind, type FeedItem } from "../lib/content";
import { useAccountStatus } from "../hooks/useAccountStatus";
import { useSession } from "../hooks/useSession";
import { EmptyState, ErrorState } from "../components/EmptyState";

type Tab = "overview" | "reports" | "content" | "users";
const TAB_IDS: Tab[] = ["overview", "reports", "content", "users"];

const KIND_PATH: Record<ContentKind, string> = {
  post: "blog",
  project: "projects",
  repo: "repos",
  question: "questions",
};

const rowClass = "editorial-card flex flex-wrap items-center gap-x-3 gap-y-2 p-4";
const smallBtn = "btn-secondary px-3 py-1.5 text-xs disabled:opacity-50";
const dangerBtn =
  "rounded-[6px] border border-[#F0A4A6] bg-[#FDEBEC] px-3 py-1.5 text-xs font-medium text-[#9F2F2D] transition-colors hover:bg-[#FBD8DA] disabled:opacity-50 dark:border-[#4A2224] dark:bg-[#2E191A] dark:text-[#F5B5B7]";

function useAsync<T>(load: () => Promise<T>, deps: unknown[], fallbackMsg: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    load()
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : fallbackMsg))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, loading, reload, setData };
}

function Overview() {
  const { t } = useTranslation();
  const { data, error, loading } = useAsync<AdminStats>(fetchAdminStats, [], t("admin.loadError"));
  if (loading) return <p className="text-xs text-[#787774] dark:text-[#9B9A97]">{t("actions.loading")}</p>;
  if (error || !data) return <ErrorState message={error ?? t("admin.noData")} />;

  const tiles = [
    { label: t("admin.stats.openReports"), value: data.openReports, alert: data.openReports > 0 },
    { label: t("admin.stats.users"), value: data.users },
    { label: t("admin.stats.posts"), value: data.byKind.post },
    { label: t("admin.stats.projects"), value: data.byKind.project },
    { label: t("admin.stats.questions"), value: data.byKind.question },
    { label: t("admin.stats.repos"), value: data.byKind.repo },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {tiles.map((tile) => (
        <div
          key={tile.label}
          className={`rounded-[10px] border p-5 ${
            tile.alert
              ? "border-[#F0A4A6] bg-[#FDEBEC]/60 dark:border-[#4A2224] dark:bg-[#2E191A]/60"
              : "border-[#EAEAEA] bg-white dark:border-[#2A2A28] dark:bg-[#191918]"
          }`}
        >
          <p className="text-xs text-[#787774] dark:text-[#9B9A97]">{tile.label}</p>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
              tile.alert ? "text-[#9F2F2D] dark:text-[#F5B5B7]" : "text-[#111111] dark:text-[#F5F4F0]"
            }`}
          >
            {tile.value}
          </p>
        </div>
      ))}
    </div>
  );
}

function Reports() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith("vi") ? "vi-VN" : "en-US";
  const dateFmt = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short" }), [locale]);
  const [status, setStatus] = useState<ReportStatus | "all">("open");
  const { data, error, loading, reload } = useAsync<ReportRow[]>(
    () => fetchReports(status),
    [status],
    t("admin.loadError"),
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function run(id: string, action: () => Promise<void>) {
    setBusyId(id);
    setActionError(null);
    try {
      await action();
      reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t("admin.actionFailed"));
    } finally {
      setBusyId(null);
    }
  }

  function removeContent(report: ReportRow) {
    if (!report.content) return;
    if (!window.confirm(t("admin.confirmDeleteContent", { title: report.content.title }))) return;
    void run(report.id, () => deleteContent(report.content!.id));
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5">
        {(["open", "resolved", "dismissed", "all"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setStatus(s)}
            className={`rounded-[6px] px-3 py-1.5 text-xs font-medium transition-colors ${
              status === s
                ? "bg-[#111111] text-white dark:bg-[#F5F4F0] dark:text-[#111111]"
                : "border border-[#EAEAEA] bg-white text-[#787774] hover:text-[#111111] dark:border-[#2A2A28] dark:bg-[#191918] dark:text-[#9B9A97]"
            }`}
          >
            {t(`admin.reportFilters.${s}`)}
          </button>
        ))}
      </div>

      {actionError && <ErrorState message={actionError} />}
      {loading ? (
        <p className="text-xs text-[#787774] dark:text-[#9B9A97]">{t("actions.loading")}</p>
      ) : error ? (
        <ErrorState message={error} />
      ) : !data || data.length === 0 ? (
        <EmptyState title={t("admin.emptyReports")} />
      ) : (
        <ul className="flex flex-col gap-3">
          {data.map((r) => (
            <li key={r.id} className={`${rowClass} flex-col items-stretch`}>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#787774] dark:text-[#9B9A97]">
                {r.content && (
                  <span className="rounded-full bg-[#EDF3EC] px-2 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#346538] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]">
                    {t(`content.kinds.${r.content.kind}`)}
                  </span>
                )}
                <span>{t("admin.reportedBy", { reporter: r.reporter ?? t("comments.anonymous") })}</span>
                <span className="font-mono text-[11px]">· {dateFmt.format(new Date(r.createdAt))}</span>
                {r.status !== "open" && (
                  <span className="rounded-full bg-[#F7F6F3] px-2 py-0.5 text-[11px] dark:bg-[#232321]">
                    {t(`admin.reportFilters.${r.status}`)}
                  </span>
                )}
              </div>
              {r.content && (
                <Link
                  to={`/${KIND_PATH[r.content.kind]}/${r.content.id}`}
                  className="text-sm font-semibold text-[#111111] hover:underline dark:text-[#F5F4F0]"
                >
                  {r.content.title}
                  {r.content.author && <span className="font-normal text-[#787774]"> · @{r.content.author}</span>}
                </Link>
              )}
              <p className="whitespace-pre-wrap rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] px-3 py-2 text-xs text-[#2F3437] dark:border-[#2A2A28] dark:bg-[#141413] dark:text-[#D5D4D0]">
                {r.reason}
              </p>
              {r.status === "open" && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" disabled={busyId === r.id} onClick={() => removeContent(r)} className={dangerBtn}>
                    {t("admin.deleteContentBtn")}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => void run(r.id, () => setReportStatus(r.id, "resolved"))}
                    className={smallBtn}
                  >
                    {t("admin.markResolved")}
                  </button>
                  <button
                    type="button"
                    disabled={busyId === r.id}
                    onClick={() => void run(r.id, () => setReportStatus(r.id, "dismissed"))}
                    className={smallBtn}
                  >
                    {t("admin.dismiss")}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const PAGE_SIZE = 20;

function ContentList() {
  const { t } = useTranslation();
  const [kind, setKind] = useState<ContentKind | undefined>(undefined);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-1.5">
        {([undefined, "post", "project", "question", "repo"] as const).map((filter) => (
          <button
            key={filter ?? "all"}
            type="button"
            onClick={() => setKind(filter)}
            className={`rounded-[6px] px-3 py-1.5 text-xs font-medium transition-colors ${
              kind === filter
                ? "bg-[#111111] text-white dark:bg-[#F5F4F0] dark:text-[#111111]"
                : "border border-[#EAEAEA] bg-white text-[#787774] hover:text-[#111111] dark:border-[#2A2A28] dark:bg-[#191918] dark:text-[#9B9A97]"
            }`}
          >
            {filter ? t(`content.kinds.${filter}`) : t("content.kinds.all")}
          </button>
        ))}
      </div>
      <ContentListResults key={kind} kind={kind} />
    </div>
  );
}

function ContentListResults({ kind }: { kind?: ContentKind }) {
  const { t } = useTranslation();
  const [items, setItems] = useState<FeedItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchFeed({ kind, limit: PAGE_SIZE, offset: 0 })
      .then((page) => {
        if (!active) return;
        setItems(page);
        setHasMore(page.length === PAGE_SIZE);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : t("admin.loadError"));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [kind, t]);

  async function loadMore() {
    setLoading(true);
    setError(null);
    try {
      const page = await fetchFeed({ kind, limit: PAGE_SIZE, offset: items.length });
      setItems((previous) => [...previous, ...page]);
      setHasMore(page.length === PAGE_SIZE);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("admin.loadError"));
    } finally {
      setLoading(false);
    }
  }

  async function remove(item: FeedItem) {
    if (!window.confirm(t("admin.confirmDeleteContent", { title: item.title }))) return;
    setBusyId(item.id);
    try {
      await deleteContent(item.id);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("admin.deleteError"));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <>
      {error && <ErrorState message={error} />}
      {items.length === 0 && !loading && !error ? (
        <EmptyState title={t("admin.emptyContent")} />
      ) : (
        <ul className="flex flex-col gap-2.5">
          {items.map((item) => (
            <li key={item.id} className={rowClass}>
              <span className="w-16 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#346538] dark:text-[#A3CFA7]">
                {t(`content.kinds.${item.kind}`)}
              </span>
              <Link
                to={`/${KIND_PATH[item.kind]}/${item.id}`}
                className="min-w-0 flex-1 truncate text-sm font-medium text-[#111111] hover:underline dark:text-[#F5F4F0]"
              >
                {item.title}
              </Link>
              <span className="font-mono text-xs text-[#787774]">
                @{item.author?.username ?? t("comments.anonymous")}
              </span>
              <button type="button" disabled={busyId === item.id} onClick={() => void remove(item)} className={dangerBtn}>
                {t("ownerActions.delete")}
              </button>
            </li>
          ))}
        </ul>
      )}
      {loading && <p className="text-xs text-[#787774] dark:text-[#9B9A97]">{t("actions.loading")}</p>}
      {hasMore && !loading && (
        <button type="button" onClick={() => void loadMore()} className={`${smallBtn} self-center`}>
          {t("actions.loadMore")}
        </button>
      )}
    </>
  );
}

function Users() {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith("vi") ? "vi-VN" : "en-US";
  const dateFmt = useMemo(() => new Intl.DateTimeFormat(locale, { dateStyle: "short", timeStyle: "short" }), [locale]);
  const { session } = useSession();
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const { data, error, loading, reload } = useAsync<AdminUser[]>(
    () => fetchUsers(query),
    [query],
    t("admin.loadError"),
  );
  const [busyId, setBusyId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  async function toggleRole(user: AdminUser) {
    const next = user.role === "admin" ? "user" : "admin";
    const confirmKey = next === "admin" ? "admin.confirmGrantAdmin" : "admin.confirmRevokeAdmin";
    if (!window.confirm(t(confirmKey, { username: user.username }))) return;
    setBusyId(user.id);
    setActionError(null);
    try {
      await setUserRole(user.id, next);
      reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t("admin.roleChangeError"));
    } finally {
      setBusyId(null);
    }
  }

  async function toggleBan(user: AdminUser) {
    let reason: string | undefined;
    if (!user.isBanned) {
      const input = window.prompt(t("admin.banReasonPrompt", { username: user.username }));
      if (input === null) return;
      reason = input;
    } else if (!window.confirm(t("admin.confirmUnban", { username: user.username }))) {
      return;
    }
    setBusyId(user.id);
    setActionError(null);
    try {
      await setUserBanned(user.id, !user.isBanned, reason);
      reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t("admin.banStatusError"));
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(search);
        }}
      >
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("admin.searchUsersPlaceholder")}
          className="w-full rounded-[6px] border border-[#EAEAEA] bg-white px-3.5 py-2 text-xs text-[#111111] outline-none transition-colors focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#191918] dark:text-[#F5F4F0]"
        />
      </form>

      {actionError && <ErrorState message={actionError} />}
      {loading ? (
        <p className="text-xs text-[#787774] dark:text-[#9B9A97]">{t("actions.loading")}</p>
      ) : error ? (
        <ErrorState message={error} />
      ) : !data || data.length === 0 ? (
        <EmptyState title={t("admin.emptyUsers")} />
      ) : (
        <ul className="flex flex-col gap-2.5">
          {data.map((u) => (
            <li key={u.id} className={rowClass}>
              <Link to={`/u/${u.username}`} className="flex-1 font-mono text-xs font-semibold text-[#111111] hover:underline dark:text-[#F5F4F0]">
                @{u.username}
              </Link>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  u.role === "admin"
                    ? "bg-[#EDF3EC] text-[#346538] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]"
                    : "bg-[#F7F6F3] text-[#787774] dark:bg-[#232321] dark:text-[#9B9A97]"
                }`}
              >
                {u.role === "admin" ? t("admin.roleAdmin") : t("admin.roleMember")}
              </span>
              {u.isBanned && (
                <span
                  title={u.bannedReason ?? undefined}
                  className="rounded-full bg-[#FDEBEC] px-2.5 py-0.5 text-[11px] font-semibold text-[#9F2F2D] dark:bg-[#2E191A] dark:text-[#F5B5B7]"
                >
                  {t("admin.bannedBadge")}
                </span>
              )}
              <span className="font-mono text-[11px] text-[#787774]">{dateFmt.format(new Date(u.createdAt))}</span>
              {u.id !== session?.user.id && (
                <>
                  <button type="button" disabled={busyId === u.id} onClick={() => void toggleRole(u)} className={smallBtn}>
                    {u.role === "admin" ? t("admin.revokeAdmin") : t("admin.grantAdmin")}
                  </button>
                  {u.role !== "admin" && (
                    <button
                      type="button"
                      disabled={busyId === u.id}
                      onClick={() => void toggleBan(u)}
                      className={u.isBanned ? smallBtn : dangerBtn}
                    >
                      {u.isBanned ? t("admin.unbanBtn") : t("admin.banBtn")}
                    </button>
                  )}
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function Admin() {
  const { t } = useTranslation();
  const { session, loading: sessionLoading } = useSession();
  const { isAdmin, loading } = useAccountStatus();
  const [tab, setTab] = useState<Tab>("overview");

  if (sessionLoading || loading) {
    return <p className="text-xs text-[#787774] dark:text-[#9B9A97]">{t("admin.checkingAccess")}</p>;
  }
  if (!session) return <ErrorState message={t("admin.signInRequired")} />;
  if (!isAdmin) return <ErrorState message={t("admin.forbidden")} />;

  return (
    <div className="flex flex-col gap-5">
      <header className="editorial-card p-6 sm:p-8">
        <span className="inline-flex rounded-full bg-[#EDF3EC] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#346538] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]">
          {t("admin.badge")}
        </span>
        <h1 className="font-editorial mt-2.5 text-2xl font-medium text-[#111111] dark:text-[#F5F4F0] sm:text-3xl">
          {t("admin.heading")}
        </h1>
      </header>

      <div className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-[8px] border border-[#EAEAEA] bg-white p-1 dark:border-[#2A2A28] dark:bg-[#191918]">
        {TAB_IDS.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`whitespace-nowrap rounded-[6px] px-3.5 py-1.5 text-xs font-medium transition-colors ${
              tab === id
                ? "bg-[#111111] text-white dark:bg-[#F5F4F0] dark:text-[#111111]"
                : "text-[#787774] hover:text-[#111111] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
            }`}
          >
            {t(`admin.tabs.${id}`)}
          </button>
        ))}
      </div>

      {tab === "overview" && <Overview />}
      {tab === "reports" && <Reports />}
      {tab === "content" && <ContentList />}
      {tab === "users" && <Users />}
    </div>
  );
}
