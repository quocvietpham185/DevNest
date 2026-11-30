import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { isFollowingUser, toggleFollowUser } from "../lib/social";
import { useSession } from "../hooks/useSession";

export function FollowUserButton({ profileId }: { profileId: string }) {
  const { t } = useTranslation();
  const { session } = useSession();
  const [following, setFollowing] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (session && session.user.id !== profileId) {
      void isFollowingUser(session.user.id, profileId).then(setFollowing);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileId, session?.user.id]);

  if (!session || session.user.id === profileId) return null;

  async function handleClick() {
    if (!session || busy) return;
    setBusy(true);
    const next = !following;
    setFollowing(next);
    try {
      await toggleFollowUser(session.user.id, profileId, !next);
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
      className={following ? "btn-secondary px-3.5 py-1.5 text-xs" : "btn-primary px-3.5 py-1.5 text-xs"}
    >
      {following ? t("follow.followingUser") : t("follow.followUser")}
    </button>
  );
}
