import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../hooks/useSession";
import { fetchProfileByUsername, updateProfile } from "../lib/profile";
import { syncGitHubProfile } from "../lib/api";
import { ErrorState } from "../components/EmptyState";
import { IconRefresh } from "../components/Icons";
import { supabase } from "../lib/supabaseClient";

const inputClass =
  "w-full rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] px-3.5 py-2 text-sm text-[#111111] outline-none transition-colors focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#F5F4F0] dark:focus:border-[#9B9A97]";

export function EditProfile() {
  const { t } = useTranslation();
  const { session } = useSession();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [githubUsername, setGithubUsername] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    if (!session) return;
    supabase
      .from("profiles")
      .select("username, github_username, bio, avatar_url")
      .eq("id", session.user.id)
      .maybeSingle()
      .then(({ data }) => {
        if (data) {
          setUsername(data.username);
          setGithubUsername(data.github_username ?? "");
          setBio(data.bio ?? "");
          setAvatarUrl(data.avatar_url ?? "");
        } else {
          const handle = session.user.user_metadata.user_name ?? session.user.email?.split("@")[0] ?? "";
          if (handle) {
            void fetchProfileByUsername(handle).then((p) => {
              if (p) {
                setUsername(p.username);
                setGithubUsername(p.githubUsername ?? "");
                setBio(p.bio ?? "");
                setAvatarUrl(p.avatarUrl ?? "");
              }
            });
          }
        }
      });
  }, [session]);

  async function handleSyncGitHub() {
    if (!session || !githubUsername.trim()) return;
    setSyncing(true);
    setSyncMsg(null);
    setError(null);
    try {
      const res = await syncGitHubProfile(session.user.id, githubUsername.trim());
      if (res.profile) {
        if (!avatarUrl && res.profile.avatarUrl) setAvatarUrl(res.profile.avatarUrl);
        if (!bio && res.profile.bio) setBio(res.profile.bio);
        setSyncMsg(t("editProfile.syncSuccess"));
      }
    } catch (err) {
      setSyncMsg(err instanceof Error ? err.message : t("editProfile.syncError"));
    } finally {
      setSyncing(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!session) return;
    setSubmitting(true);
    setError(null);
    try {
      const nextUsername = username.trim();
      await updateProfile(session.user.id, {
        username: nextUsername,
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim(),
        githubUsername: githubUsername.trim() || undefined,
      });
      window.dispatchEvent(new CustomEvent("devnest:profile-updated"));
      navigate(`/u/${encodeURIComponent(nextUsername)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("editProfile.saveError"));
    } finally {
      setSubmitting(false);
    }
  }

  if (!session) return <ErrorState message={t("editProfile.signInRequired")} />;

  return (
    <form onSubmit={handleSubmit} className="editorial-card mx-auto flex max-w-lg flex-col gap-4 p-6 sm:p-8">
      <div>
        <span className="inline-flex rounded-full bg-[#EDF3EC] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#346538] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]">
          {t("editProfile.badge")}
        </span>
        <h1 className="font-editorial mt-2.5 text-2xl font-medium text-[#111111] dark:text-[#F5F4F0]">
          {t("editProfile.heading")}
        </h1>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-[#787774] dark:text-[#9B9A97]">
          {t("editProfile.usernameLabel")}
        </label>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder={t("editProfile.usernamePlaceholder")}
          required
          className={inputClass}
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-[#787774] dark:text-[#9B9A97]">
          {t("editProfile.githubLabel")}
        </label>
        <div className="flex gap-2">
          <input
            value={githubUsername}
            onChange={(e) => setGithubUsername(e.target.value)}
            placeholder={t("editProfile.githubPlaceholder")}
            className={`${inputClass} flex-1`}
          />
          <button
            type="button"
            onClick={handleSyncGitHub}
            disabled={syncing || !githubUsername.trim()}
            className="btn-secondary shrink-0 px-3 py-2 text-xs disabled:opacity-50"
          >
            <IconRefresh className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            <span>{syncing ? t("editProfile.syncing") : t("editProfile.syncNow")}</span>
          </button>
        </div>
        {syncMsg && <p className="mt-1.5 text-xs text-[#346538] dark:text-[#A3CFA7]">{syncMsg}</p>}
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-[#787774] dark:text-[#9B9A97]">
          {t("editProfile.avatarLabel")}
        </label>
        <input
          value={avatarUrl}
          onChange={(e) => setAvatarUrl(e.target.value)}
          placeholder="https://..."
          className={inputClass}
        />
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-medium text-[#787774] dark:text-[#9B9A97]">
          {t("editProfile.bioLabel")}
        </label>
        <textarea
          value={bio}
          onChange={(e) => setBio(e.target.value)}
          placeholder={t("editProfile.bioPlaceholder")}
          rows={3}
          className={inputClass}
        />
      </div>

      {error && <ErrorState message={error} />}

      <div className="flex justify-end border-t border-[#EAEAEA] pt-4 dark:border-[#2A2A28]">
        <button type="submit" disabled={submitting} className="btn-primary px-5 py-2 text-xs disabled:opacity-50">
          {submitting ? t("editProfile.saving") : t("editProfile.save")}
        </button>
      </div>
    </form>
  );
}
