import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "../lib/supabaseClient";
import type { ContentKind } from "../lib/content";
import { IconBell } from "./Icons";

const PAGE_SIZE = 15;
const CONTENT_PATH: Record<ContentKind, string> = {
  post: "blog",
  project: "projects",
  question: "questions",
  repo: "repos",
};
type NotificationKind = "comment" | "answer" | "follow";

type Notification = {
  id: string;
  kind: NotificationKind;
  created_at: string;
  read_at: string | null;
  actor: { username: string } | null;
  content: { id: string; title: string; kind: ContentKind } | null;
};

function notificationLink(item: Notification) {
  if (item.kind === "follow" && item.actor) return `/u/${encodeURIComponent(item.actor.username)}`;
  if (item.content) return `/${CONTENT_PATH[item.content.kind]}/${item.content.id}`;
  return null;
}

export function NotificationInbox({ userId }: { userId: string }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language.startsWith("vi") ? "vi-VN" : "en-US";
  const location = useLocation();
  const [openedAt, setOpenedAt] = useState<typeof location | null>(null);
  const open = openedAt === location;
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [revision, setRevision] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const refresh = () => setRevision((current) => current + 1);
    const changes = { schema: "public", table: "notifications", filter: `recipient_id=eq.${userId}` };
    const channel = supabase
      .channel(`notifications:${userId}:${Math.random().toString(36).slice(2)}`)
      .on("postgres_changes", { ...changes, event: "INSERT" }, refresh)
      .on("postgres_changes", { ...changes, event: "UPDATE" }, refresh)
      .subscribe((status) => { if (status === "SUBSCRIBED") refresh(); });
    const timer = window.setInterval(refresh, 60_000);
    window.addEventListener("focus", refresh);
    return () => {
      void supabase.removeChannel(channel);
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [userId]);

  useEffect(() => {
    let active = true;
    const countQuery = supabase.from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("recipient_id", userId)
      .is("read_at", null);
    const inboxQuery = open
      ? supabase.from("notifications")
        .select(`id, kind, created_at, read_at,
          actor:profiles!notifications_actor_id_fkey(username),
          content:content_items(id, title, kind)`)
        .eq("recipient_id", userId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(limit + 1)
        .overrideTypes<Notification[], { merge: false }>()
      : null;

    void Promise.all([countQuery, inboxQuery]).then(([count, inbox]) => {
      if (!active) return;
      if (!count.error) setUnread(count.count ?? 0);
      setError(Boolean(count.error || inbox?.error));
      if (inbox?.data) {
        setItems(inbox.data.slice(0, limit));
        setHasMore(inbox.data.length > limit);
      }
      setLoading(false);
    });
    return () => { active = false; };
  }, [userId, open, limit, revision]);

  useEffect(() => {
    if (!open) return;
    function closeOnOutside(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpenedAt(null);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpenedAt(null);
      trigger.current?.focus();
    }
    document.addEventListener("pointerdown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  async function markRead(id?: string) {
    setSaving(true);
    setSaveError(false);
    try {
      let query = supabase.from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("recipient_id", userId)
        .is("read_at", null);
      if (id) query = query.eq("id", id);
      const { error: updateError } = await query;
      if (updateError) throw updateError;
      setRevision((current) => current + 1);
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div ref={root}>
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={open ? "notification-inbox" : undefined}
        aria-label={unread ? t("notifications.unreadAria", { count: unread }) : t("notifications.title")}
        onClick={() => {
          if (!open) setLoading(true);
          setOpenedAt(open ? null : location);
        }}
        className="btn-secondary h-7 px-2.5 text-xs"
      >
        <IconBell className="h-3.5 w-3.5 text-[#787774]" />
        <span className="hidden sm:inline">{t("notifications.title")}</span>
        {unread > 0 && (
          <span
            aria-hidden="true"
            className="rounded-full bg-[#FDEBEC] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#9F2F2D] dark:bg-[#3A1B1D] dark:text-[#F5B5B7]"
          >
            {unread > 99 ? "99+" : unread}
          </span>
        )}
      </button>
      {open && (
        <section
          id="notification-inbox"
          aria-labelledby="notification-title"
          className="animate-popover-in absolute inset-x-4 z-30 mt-2 overflow-hidden rounded-[10px] border border-[#EAEAEA] bg-white sm:left-auto sm:right-6 sm:w-96 dark:border-[#2A2A28] dark:bg-[#191918]"
          style={{ boxShadow: "0 4px 18px rgba(0,0,0,0.06)" }}
        >
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAEAEA] px-4 py-3 dark:border-[#2A2A28]">
            <h2 id="notification-title" className="text-sm font-semibold text-[#111111] dark:text-[#F5F4F0]">
              {t("notifications.title")}
            </h2>
            <button
              type="button"
              disabled={saving || !unread}
              onClick={() => void markRead()}
              className="text-xs font-medium text-[#346538] underline-offset-4 hover:underline disabled:opacity-40 dark:text-[#84B889]"
            >
              {t("notifications.markAllRead")}
            </button>
          </header>
          <div className="max-h-[55vh] overflow-y-auto overscroll-contain">
            {error && (
              <p role="alert" className="bg-[#FDEBEC] px-4 py-3 text-xs text-[#9F2F2D] dark:bg-[#2B1516] dark:text-[#F5B5B7]">
                {t("notifications.loadError")}{" "}
                <button type="button" className="underline" onClick={() => setRevision((current) => current + 1)}>
                  {t("notifications.retry")}
                </button>
              </p>
            )}
            {saveError && (
              <p role="alert" className="bg-[#FDEBEC] px-4 py-3 text-xs text-[#9F2F2D] dark:bg-[#2B1516] dark:text-[#F5B5B7]">
                {t("notifications.saveError")}
              </p>
            )}
            {loading && items.length === 0 && (
              <p role="status" className="px-4 py-5 text-xs text-[#787774] dark:text-[#9B9A97]">
                {t("notifications.loading")}
              </p>
            )}
            {!loading && !error && items.length === 0 && (
              <p className="px-4 py-6 text-center text-xs text-[#787774] dark:text-[#9B9A97]">
                {t("notifications.empty")}
              </p>
            )}
            <ul className="divide-y divide-[#EAEAEA] dark:divide-[#2A2A28]">
              {items.map((item) => {
                const href = notificationLink(item);
                const message = (
                  <>
                    <span className="font-semibold text-[#111111] dark:text-[#F5F4F0]">
                      @{item.actor?.username ?? t("notifications.member")}
                    </span>{" "}
                    {t(`notifications.kind.${item.kind}`)}
                    {item.kind !== "follow" && ` “${item.content?.title ?? t("notifications.unavailableContent")}”`}
                  </>
                );
                return (
                  <li
                    key={item.id}
                    className={`px-4 py-3 text-xs leading-relaxed wrap-anywhere text-[#2F3437] transition-colors dark:text-[#D5D4D0] ${
                      item.read_at ? "" : "bg-[#EDF3EC]/60 dark:bg-[#1E2B1F]/40"
                    }`}
                  >
                    {href ? (
                      <Link
                        to={href}
                        onClick={() => {
                          if (!item.read_at && !saving) void markRead(item.id);
                          setOpenedAt(null);
                        }}
                        className="hover:underline"
                      >
                        {message}
                      </Link>
                    ) : (
                      <p>{message}</p>
                    )}
                    <p className="mt-1 font-mono text-[11px] text-[#787774] dark:text-[#9B9A97]">
                      <time dateTime={item.created_at}>{new Date(item.created_at).toLocaleString(locale)}</time>
                      {!item.read_at && ` · ${t("notifications.unreadDot")}`}
                    </p>
                  </li>
                );
              })}
            </ul>
            {hasMore && (
              <button
                type="button"
                className="w-full border-t border-[#EAEAEA] px-4 py-2.5 text-xs font-medium text-[#2F3437] transition-colors hover:bg-[#F7F6F3] dark:border-[#2A2A28] dark:text-[#E3E2DE] dark:hover:bg-[#232321]"
                onClick={() => setLimit((current) => current + PAGE_SIZE)}
              >
                {t("notifications.loadMore")}
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
