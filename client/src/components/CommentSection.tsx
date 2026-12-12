import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { addComment, fetchComments, markAcceptedAnswer, type CommentRow } from "../lib/content";
import { useSession } from "../hooks/useSession";

export function CommentSection({
  contentId,
  isQuestion,
  questionAuthorId,
  onAccepted,
}: {
  contentId: string;
  isQuestion?: boolean;
  questionAuthorId?: string | null;
  onAccepted?: () => void;
}) {
  const { t } = useTranslation();
  const { session } = useSession();
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    try {
      setComments(await fetchComments(contentId));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [contentId]);

  async function handleSubmit() {
    if (!session || !draft.trim()) return;
    setSubmitting(true);
    setActionError(null);
    try {
      await addComment(contentId, session.user.id, draft.trim());
      setDraft("");
      await load();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t("comments.submitError"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAccept(commentId: string) {
    setActionError(null);
    try {
      await markAcceptedAnswer(contentId, commentId);
      await load();
      onAccepted?.();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : t("comments.acceptError"));
    }
  }

  const canAccept = isQuestion && session && questionAuthorId === session.user.id;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <h2 className="text-sm font-semibold text-[#111111] dark:text-[#F5F4F0]">
          {isQuestion ? t("comments.answersTitle") : t("comments.commentsTitle")}
        </h2>
        {!loading && (
          <span className="rounded-full bg-[#F7F6F3] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[#787774] dark:bg-[#232321] dark:text-[#9B9A97]">
            {comments.length}
          </span>
        )}
      </div>

      {actionError && <p className="text-xs text-[#9F2F2D] dark:text-[#F0A4A6]">{actionError}</p>}

      {loading ? (
        <p className="text-xs text-[#787774] dark:text-[#9B9A97]">{t("comments.loading")}</p>
      ) : comments.length === 0 ? (
        <p className="text-sm text-[#787774] dark:text-[#9B9A97]">
          {isQuestion ? t("comments.emptyAnswers") : t("comments.emptyComments")}
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {comments.map((c) => (
            <li
              key={c.id}
              className={`rounded-[10px] border p-4 ${
                c.isAcceptedAnswer
                  ? "border-[#346538]/40 bg-[#EDF3EC]/60 dark:border-[#A3CFA7]/40 dark:bg-[#1E2B1F]/40"
                  : "border-[#EAEAEA] bg-white dark:border-[#2A2A28] dark:bg-[#191918]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                {c.author ? (
                  <Link
                    to={`/u/${encodeURIComponent(c.author.username)}`}
                    className="text-xs font-semibold text-[#111111] hover:underline dark:text-[#F5F4F0]"
                  >
                    @{c.author.username}
                  </Link>
                ) : (
                  <span className="text-xs font-medium text-[#787774] dark:text-[#9B9A97]">
                    @{t("comments.anonymous")}
                  </span>
                )}
                {c.isAcceptedAnswer && (
                  <span className="rounded-full bg-[#EDF3EC] px-2.5 py-0.5 text-[11px] font-semibold text-[#346538] dark:bg-[#1E2B1F] dark:text-[#A3CFA7]">
                    ✓ {t("comments.bestAnswer")}
                  </span>
                )}
                {canAccept && !c.isAcceptedAnswer && (
                  <button
                    type="button"
                    onClick={() => handleAccept(c.id)}
                    className="text-xs font-medium text-[#346538] hover:underline dark:text-[#A3CFA7]"
                  >
                    {t("comments.markBestAnswer")}
                  </button>
                )}
              </div>
              <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#2F3437] dark:text-[#D5D4D0]">
                {c.body}
              </p>
            </li>
          ))}
        </ul>
      )}

      {session ? (
        <div className="flex flex-col gap-2.5">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={isQuestion ? t("comments.answerPlaceholder") : t("comments.commentPlaceholder")}
            rows={3}
            className="rounded-[8px] border border-[#EAEAEA] bg-white px-3.5 py-2.5 text-sm text-[#111111] outline-none transition-colors focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#191918] dark:text-[#F5F4F0] dark:focus:border-[#9B9A97]"
          />
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting || !draft.trim()}
            className="btn-primary self-end px-4 py-1.5 text-xs disabled:opacity-50"
          >
            {submitting ? t("comments.submitting") : t("comments.submit")}
          </button>
        </div>
      ) : (
        <p className="text-xs text-[#787774] dark:text-[#9B9A97]">
          <Link to="/login" className="font-medium text-[#111111] underline underline-offset-4 dark:text-[#F5F4F0]">
            {t("nav.signIn")}
          </Link>{" "}
          — {t("comments.signInPrompt")}
        </p>
      )}
    </div>
  );
}
