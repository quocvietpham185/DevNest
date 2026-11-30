import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useSession } from "../hooks/useSession";
import { fetchUserFollowedTags, saveUserFollowedTags } from "../lib/social";

const POPULAR_TAGS = [
  "react",
  "typescript",
  "javascript",
  "nodejs",
  "python",
  "nextjs",
  "tailwindcss",
  "go",
  "rust",
  "docker",
  "ai",
  "postgresql",
  "devops",
  "system-design",
  "mobile",
  "web3",
];

export function TagOnboardingModal() {
  const { session } = useSession();
  return session ? <UserTagOnboarding key={session.user.id} userId={session.user.id} /> : null;
}

function UserTagOnboarding({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [customTag, setCustomTag] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Check if onboarding needs to be shown for user
  useEffect(() => {
    let active = true;
    const onboardedKey = `devnest_onboarded_${userId}`;
    const alreadyOnboarded = localStorage.getItem(onboardedKey);

    if (!alreadyOnboarded) {
      // Check if user already has followed tags
      fetchUserFollowedTags(userId)
        .then((tags) => {
          if (!active) return;
          if (tags.length === 0) {
            setIsOpen(true);
          } else {
            localStorage.setItem(onboardedKey, "true");
          }
        })
        .catch(() => {
          // If check fails, don't block user
        });
    }

    const handleOpen = () => {
      fetchUserFollowedTags(userId)
        .then((tags) => {
          if (!active) return;
          setSelectedTags(tags);
          setIsOpen(true);
        })
        .catch(() => { if (active) setIsOpen(true); });
    };

    window.addEventListener("devnest:open-onboarding", handleOpen);
    return () => {
      active = false;
      window.removeEventListener("devnest:open-onboarding", handleOpen);
    };
  }, [userId]);

  if (!isOpen) return null;

  function toggleTag(tag: string) {
    const cleanTag = tag.toLowerCase().trim();
    if (selectedTags.includes(cleanTag)) {
      setSelectedTags((prev) => prev.filter((t) => t !== cleanTag));
    } else {
      if (selectedTags.length >= 5) {
        setError(t("onboarding.maxError"));
        return;
      }
      setError(null);
      setSelectedTags((prev) => [...prev, cleanTag]);
    }
  }

  function handleAddCustomTag(e: React.FormEvent) {
    e.preventDefault();
    const cleanTag = customTag.toLowerCase().trim().replace(/[^a-z0-9_-]+/g, "");
    if (!cleanTag) return;
    if (selectedTags.includes(cleanTag)) {
      setCustomTag("");
      return;
    }
    if (selectedTags.length >= 5) {
      setError("Bạn chỉ có thể chọn tối đa 5 chủ đề quan tâm.");
      return;
    }
    setError(null);
    setSelectedTags((prev) => [...prev, cleanTag]);
    setCustomTag("");
  }

  async function handleSave() {
    if (selectedTags.length < 3) {
      setError(t("onboarding.minError"));
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await saveUserFollowedTags(userId, selectedTags);
      localStorage.setItem(`devnest_onboarded_${userId}`, "true");
      window.dispatchEvent(new CustomEvent("devnest:followed-tags-updated", { detail: selectedTags }));
      setSaving(false);
      setIsOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("onboarding.saveError"));
      setSaving(false);
    }
  }

  function handleDismiss() {
    localStorage.setItem(`devnest_onboarded_${userId}`, "dismissed");
    setIsOpen(false);
  }

  return (
    <div className="animate-backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/45 p-4 backdrop-blur-xs">
      <div
        className="animate-modal-in w-full max-w-lg rounded-[12px] border border-[#EAEAEA] bg-white p-6 dark:border-[#2A2A28] dark:bg-[#191918] sm:p-8"
        style={{ boxShadow: "0 8px 30px rgba(0,0,0,0.08)" }}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="inline-flex items-center rounded-full bg-[#EDF3EC] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#346538] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]">
              {t("onboarding.badge")}
            </div>
            <h2 className="font-editorial mt-2.5 text-2xl font-medium text-[#111111] dark:text-[#F5F4F0]">
              {t("onboarding.title")}
            </h2>
            <p className="mt-1.5 text-sm text-[#787774] dark:text-[#9B9A97]">
              {t("onboarding.subtitle")}
            </p>
          </div>
          <button
            onClick={handleDismiss}
            className="rounded-[6px] p-1.5 text-[#787774] transition-colors hover:bg-[#F7F6F3] hover:text-[#111111] dark:hover:bg-[#242422] dark:hover:text-[#F5F4F0]"
            title={t("onboarding.close")}
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {POPULAR_TAGS.map((tag) => {
            const isSelected = selectedTags.includes(tag);
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                className={`rounded-full px-3 py-1 font-mono text-xs font-medium transition-all duration-150 active:scale-[0.97] ${
                  isSelected
                    ? "bg-[#111111] text-white dark:bg-[#F5F4F0] dark:text-[#111111]"
                    : "border border-[#EAEAEA] bg-[#F7F6F3] text-[#2F3437] hover:border-[#D6D5D0] dark:border-[#2A2A28] dark:bg-[#232321] dark:text-[#D5D4D0]"
                }`}
              >
                #{tag}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleAddCustomTag} className="mt-5 flex gap-2">
          <input
            type="text"
            value={customTag}
            onChange={(e) => setCustomTag(e.target.value)}
            placeholder={t("onboarding.customPlaceholder")}
            className="flex-1 rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] px-3 py-1.5 text-xs text-[#111111] outline-none transition-colors focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#F5F4F0] dark:focus:border-[#9B9A97]"
          />
          <button type="submit" className="btn-secondary px-3 py-1.5 text-xs">
            {t("onboarding.addTag")}
          </button>
        </form>

        <div className="mt-3 flex items-center justify-between text-xs">
          <span
            className={
              selectedTags.length >= 3 && selectedTags.length <= 5
                ? "font-medium text-[#346538] dark:text-[#A3CFA7]"
                : "text-[#787774] dark:text-[#9B9A97]"
            }
          >
            {t("onboarding.selectedCount")} <span className="font-mono font-semibold">{selectedTags.length}</span>{" "}
            {t("onboarding.selectedRange")}
          </span>
          {error && <span className="text-[#9F2F2D] dark:text-[#F5B5B7]">{error}</span>}
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-[#EAEAEA] pt-4 dark:border-[#2A2A28]">
          <button
            type="button"
            onClick={handleDismiss}
            className="rounded-[6px] px-3.5 py-2 text-xs font-medium text-[#787774] transition-colors hover:text-[#111111] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
          >
            {t("onboarding.later")}
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || selectedTags.length < 3}
            className="btn-primary px-4 py-2 text-xs disabled:cursor-not-allowed disabled:opacity-45"
          >
            {saving ? t("onboarding.saving") : t("onboarding.confirm")}
          </button>
        </div>
      </div>
    </div>
  );
}

