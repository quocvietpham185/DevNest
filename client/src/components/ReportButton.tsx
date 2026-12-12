import { useState } from "react";
import { useTranslation } from "react-i18next";
import { reportContent } from "../lib/admin";
import { useSession } from "../hooks/useSession";
import { IconFlag } from "./Icons";

export function ReportButton({ contentId, authorId }: { contentId: string; authorId?: string | null }) {
  const { t } = useTranslation();
  const { session } = useSession();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  if (!session || session.user.id === authorId) return null;

  async function handleSubmit() {
    if (!session) return;
    setBusy(true);
    setMessage(null);
    try {
      await reportContent(contentId, session.user.id, reason.trim());
      setMessage({ ok: true, text: t("report.success") });
      setReason("");
      setOpen(false);
    } catch (err) {
      setMessage({ ok: false, text: err instanceof Error ? err.message : t("report.error") });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative ml-auto">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-xs font-medium text-[#787774] transition-colors hover:bg-[#F7F6F3] hover:text-[#111111] dark:text-[#9B9A97] dark:hover:bg-[#232321] dark:hover:text-[#F5F4F0]"
      >
        <IconFlag className="h-3.5 w-3.5" />
        <span>{t("report.button")}</span>
      </button>
      {open && (
        <div className="popover-enter absolute right-0 z-10 mt-2 flex w-72 flex-col gap-2.5 rounded-[10px] border border-[#EAEAEA] bg-white p-3.5 shadow-sm dark:border-[#2A2A28] dark:bg-[#191918]">
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder={t("report.placeholder")}
            className="rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] px-3 py-2 text-xs text-[#111111] outline-none focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#F5F4F0]"
          />
          <button
            type="button"
            onClick={handleSubmit}
            disabled={busy || reason.trim().length < 3}
            className="btn-primary self-end px-3.5 py-1.5 text-xs disabled:opacity-50"
          >
            {busy ? t("report.submitting") : t("report.submit")}
          </button>
        </div>
      )}
      {message && (
        <p
          className={`absolute right-0 mt-1 whitespace-nowrap text-xs ${
            message.ok ? "text-[#346538] dark:text-[#A3CFA7]" : "text-[#9F2F2D] dark:text-[#F0A4A6]"
          }`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
