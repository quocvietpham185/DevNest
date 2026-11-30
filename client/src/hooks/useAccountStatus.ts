import { useEffect, useState } from "react";
import { fetchAccountStatus, type AccountStatus } from "../lib/admin";
import { useSession } from "./useSession";

const NONE: AccountStatus = { isAdmin: false, isBanned: false, bannedReason: null };

// UI gate only — real enforcement is RLS + is_admin()/is_banned() in schema.sql.
export function useAccountStatus() {
  const { session, loading: sessionLoading } = useSession();
  const [result, setResult] = useState<{ session: NonNullable<typeof session>; status: AccountStatus }>();

  useEffect(() => {
    if (!session) return;
    let active = true;
    fetchAccountStatus(session.user.id).catch(() => NONE).then((status) => {
      if (active) setResult({ session, status });
    });
    return () => { active = false; };
  }, [session]);

  const status = result?.session === session ? result.status : NONE;
  return { ...status, loading: sessionLoading || Boolean(session && result?.session !== session) };
}
