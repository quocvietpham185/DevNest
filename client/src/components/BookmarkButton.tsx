import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { isBookmarked, toggleBookmark } from "../lib/social";
import { useSession } from "../hooks/useSession";
import { IconBookmark } from "./Icons";

export function BookmarkButton({ contentId }: { contentId: string }) {
  const { t } = useTranslation();
  const { session } = useSession();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (session) isBookmarked(contentId, session.user.id).then(setSaved);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentId, session?.user.id]);

  async function handleClick() {
    if (!session || busy) return;
    setBusy(true);
    const next = !saved;
    setSaved(next);
    try {
      await toggleBookmark(contentId, session.user.id, !next);
    } catch {
      setSaved(!next);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      onClick={handleClick}
      disabled={!session || busy}
      aria-pressed={saved}
      className={`inline-flex items-center gap-1.5 rounded-[6px] border px-3 py-1.5 text-xs font-medium transition-all duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 ${
        saved
          ? "border-[#111111] bg-[#111111] text-white dark:border-[#F5F4F0] dark:bg-[#F5F4F0] dark:text-[#111111]"
          : "border-[#EAEAEA] bg-white text-[#2F3437] hover:bg-[#F7F6F3] dark:border-[#2A2A28] dark:bg-[#191918] dark:text-[#D5D4D0] dark:hover:bg-[#232321]"
      }`}
    >
      <IconBookmark filled={saved} className="h-3.5 w-3.5" />
      <span>{saved ? t("actions.saved") : t("actions.save")}</span>
    </button>
  );
}
