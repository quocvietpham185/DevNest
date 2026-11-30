import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { supabase } from "../lib/supabaseClient";
import type { ContentKind } from "../lib/content";

const PAGE_SIZE = 15;
const CONTENT_PATH: Record<ContentKind, string> = {
  post: "blog",
  project: "projects",
  question: "questions",
  repo: "repos",
};
const MESSAGE = {
  comment: "đã bình luận về",
  answer: "đã trả lời câu hỏi",
  follow: "đã theo dõi bạn",
};

type Notification = {
  id: string;
  kind: keyof typeof MESSAGE;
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
        aria-label={unread ? `Thông báo, ${unread} chưa đọc` : "Thông báo"}
        onClick={() => {
          if (!open) setLoading(true);
          setOpenedAt(open ? null : location);
        }}
        className="inline-flex min-h-9 items-center gap-2 rounded-full border border-zinc-200 px-3 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-900"
      >
        Thông báo
        {unread > 0 && (
          <span aria-hidden="true" className="rounded-full bg-accent-600 px-2 py-0.5 text-xs text-white">{unread > 99 ? "99+" : unread}</span>
        )}
      </button>
      {open && (
        <section id="notification-inbox" aria-labelledby="notification-title" className="absolute inset-x-4 z-30 mt-2 overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-lg sm:left-auto sm:right-6 sm:w-96 dark:border-zinc-800 dark:bg-zinc-950">
          <header className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
            <h2 id="notification-title" className="font-semibold text-zinc-950 dark:text-zinc-50">Thông báo</h2>
            <button type="button" disabled={saving || !unread} onClick={() => void markRead()} className="text-sm font-medium text-accent-600 hover:underline disabled:opacity-50 dark:text-accent-400">
              Đánh dấu tất cả đã đọc
            </button>
          </header>
          <div className="max-h-[55vh] overflow-y-auto overscroll-contain">
            {error && <p role="alert" className="px-4 py-3 text-sm text-red-700 dark:text-red-300">
              Không tải được thông báo. <button type="button" className="underline" onClick={() => setRevision((current) => current + 1)}>Thử lại</button>
            </p>}
            {saveError && <p role="alert" className="px-4 py-3 text-sm text-red-700 dark:text-red-300">Không cập nhật được trạng thái đã đọc.</p>}
            {loading && items.length === 0 && <p role="status" className="px-4 py-5 text-sm text-zinc-600 dark:text-zinc-400">Đang tải thông báo…</p>}
            {!loading && !error && items.length === 0 && <p className="px-4 py-5 text-sm text-zinc-600 dark:text-zinc-400">Bạn chưa có thông báo nào.</p>}
            <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {items.map((item) => {
                const href = notificationLink(item);
                const message = (
                  <>
                    <span className="font-semibold">@{item.actor?.username ?? "thành viên"}</span>{" "}
                    {MESSAGE[item.kind]}{item.kind !== "follow" && ` “${item.content?.title ?? "Nội dung không còn hiển thị"}”`}
                  </>
                );
                return (
                  <li key={item.id} className={`px-4 py-3 text-sm wrap-anywhere text-zinc-800 dark:text-zinc-200 ${item.read_at ? "" : "bg-accent-50 dark:bg-accent-700/15"}`}>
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
                    ) : <p>{message}</p>}
                    <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">
                      <time dateTime={item.created_at}>{new Date(item.created_at).toLocaleString("vi-VN")}</time>
                      {!item.read_at && " · Chưa đọc"}
                    </p>
                  </li>
                );
              })}
            </ul>
            {hasMore && <button type="button" className="w-full border-t border-zinc-200 px-4 py-2 text-sm font-medium text-accent-600 hover:underline dark:border-zinc-800 dark:text-accent-400" onClick={() => setLimit((current) => current + PAGE_SIZE)}>Xem thêm</button>}
          </div>
        </section>
      )}
    </div>
  );
}
