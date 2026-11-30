import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { isFollowingTag, toggleFollowTag } from "../lib/social";
import { useSession } from "../hooks/useSession";

export function FollowTagButton({ tag }: { tag: string }) {
  const { t } = useTranslation();
  const { session } = useSession();
  const [following, setFollowing] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (session) void isFollowingTag(tag, session.user.id).then(setFollowing);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tag, session?.user.id]);

  if (!session) return null;

  async function handleClick() {
    if (!session || busy) return;
    setBusy(true);
    const next = !following;
    setFollowing(next);
    try {
      await toggleFollowTag(tag, session.user.id, !next);
      window.dispatchEvent(new CustomEvent("devnest:followed-tags-updated"));
    } catch {
      setFollowing(!next);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      className="text-xs font-medium text-[#346538] underline-offset-4 hover:underline dark:text-[#A3CFA7]"
    >
      {following ? t("follow.unfollowTag") : t("follow.followTag")}
    </button>
  );
}
