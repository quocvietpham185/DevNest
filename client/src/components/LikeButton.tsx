import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { fetchLikeCount, hasLiked, toggleLike } from "../lib/content";
import { useSession } from "../hooks/useSession";
import { IconHeart } from "./Icons";

export function LikeButton({ contentId, label }: { contentId: string; label?: string }) {
  const { t } = useTranslation();
  const resolvedLabel = label ?? t("actions.like");
  const { session } = useSession();
  const [count, setCount] = useState(0);
  const [liked, setLiked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [popping, setPopping] = useState(false);

  useEffect(() => {
    fetchLikeCount(contentId).then(setCount);
    if (session) hasLiked(contentId, session.user.id).then(setLiked);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentId, session?.user.id]);

  async function handleClick() {
    if (!session || busy) return;
    setBusy(true);
    const next = !liked;
    setLiked(next);
    setCount((c) => c + (next ? 1 : -1));
    if (next) {
      setPopping(true);
      window.setTimeout(() => setPopping(false), 300);
    }
    try {
      await toggleLike(contentId, session.user.id, !next);
    } catch {
      setLiked(!next);
      setCount((c) => c + (next ? -1 : 1));
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      onClick={handleClick}
      aria-label={`${resolvedLabel} (${count})`}
      aria-pressed={liked}
      disabled={!session || busy}
      className={`inline-flex items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 ${
        liked
          ? "border-[#F3D2D5] bg-[#FDEBEC] text-[#9F2F2D] dark:border-[#4A2224] dark:bg-[#2B1516] dark:text-[#F5B5B7]"
          : "border-[#EAEAEA] bg-white text-[#2F3437] hover:bg-[#F7F6F3] dark:border-[#2A2A28] dark:bg-[#191918] dark:text-[#D5D4D0] dark:hover:bg-[#232321]"
      }`}
    >
      <IconHeart filled={liked} className={`h-3.5 w-3.5 ${popping ? "animate-heart-pop" : ""}`} />
      <span className="font-mono tabular-nums">{count}</span>
    </button>
  );
}
