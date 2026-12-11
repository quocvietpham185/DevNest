import { useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { lookupRepo } from "../lib/api";
import { createRepo } from "../lib/content";
import { useSession } from "../hooks/useSession";
import { ErrorState } from "../components/EmptyState";

function parseRepository(reference: string) {
  const match = reference.trim().match(/^(?:(?:https?:\/\/)?(?:www\.)?github\.com\/)?([a-z0-9-]+)\/([a-z0-9_.-]+)(?:[/?#].*)?$/i);
  if (!match) return null;
  const owner = match[1];
  const name = match[2].replace(/\.git$/i, "");
  if (!name || name === "." || name === "..") return null;
  return { owner, name, githubUrl: `https://github.com/${owner}/${name}` };
}

function sharingError(error: unknown) {
  const code = (error as { code?: string } | null)?.code;
  if (code === "23505") return "Repo này đã được chia sẻ trên DevNest.";
  if (code === "23503") return "DevNest chưa tìm thấy hồ sơ của bạn. Hãy đăng nhập lại rồi thử lại.";
  if (code === "42501" || code === "PGRST301") return "Tài khoản hoặc phiên đăng nhập hiện không có quyền chia sẻ repo.";
  return "Không chia sẻ được repo. Hãy thử lại sau.";
}

const INVALID_URL = "Nhập link GitHub hợp lệ, ví dụ https://github.com/vitejs/vite.";
const inputClass = "rounded-xl border border-zinc-300 px-3 py-2 text-sm outline-none focus:border-accent-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50";

export function ShareRepo() {
  const { session, loading } = useSession();
  const navigate = useNavigate();
  const [repoUrl, setRepoUrl] = useState("");
  const [description, setDescription] = useState("");
  const [stars, setStars] = useState<number | undefined>();
  const [language, setLanguage] = useState("");
  const [note, setNote] = useState("");
  const [lookupNotice, setLookupNotice] = useState<string | null>(null);
  const [lookupLoading, setLookupLoading] = useState(false);
  const lookupRequest = useRef<AbortController | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function cancelLookup() {
    lookupRequest.current?.abort();
    lookupRequest.current = null;
    setLookupLoading(false);
  }

  function changeRepoUrl(value: string) {
    cancelLookup();
    setRepoUrl(value);
    setDescription("");
    setStars(undefined);
    setLanguage("");
    setLookupNotice(null);
    setSubmitError(null);
  }

  async function handleLookup() {
    setSubmitError(null);
    const repo = parseRepository(repoUrl);
    if (!repo) {
      setLookupNotice(INVALID_URL);
      return;
    }

    const request = new AbortController();
    lookupRequest.current = request;
    setLookupLoading(true);
    setLookupNotice(null);
    try {
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(8_000)]);
      const metadata = await lookupRepo(repo.githubUrl, signal);
      if (lookupRequest.current !== request) return;
      setDescription(metadata.description ?? "");
      setStars(metadata.stars);
      setLanguage(metadata.primaryLanguage ?? "");
      setLookupNotice("Đã điền thông tin từ GitHub.");
    } catch {
      if (lookupRequest.current === request) {
        setLookupNotice("Không lấy được thông tin từ GitHub. Bạn vẫn có thể chia sẻ bằng link và ghi chú.");
      }
    } finally {
      if (lookupRequest.current === request) {
        lookupRequest.current = null;
        setLookupLoading(false);
      }
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!session || submitting) return;
    setSubmitError(null);
    const repo = parseRepository(repoUrl);
    if (!repo) {
      setSubmitError(INVALID_URL);
      return;
    }
    if (!note.trim()) {
      setSubmitError("Thêm ghi chú để người đọc biết vì sao bạn chia sẻ repo này.");
      return;
    }

    cancelLookup();
    setSubmitting(true);
    try {
      const id = await createRepo({
        ...repo,
        authorId: session.user.id,
        title: `${repo.owner}/${repo.name}`,
        description,
        stars,
        primaryLanguage: language,
        note: note.trim(),
      });
      navigate(`/repos/${id}`);
    } catch (error) {
      setSubmitError(sharingError(error));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <p role="status" className="text-sm text-zinc-500">Đang kiểm tra đăng nhập...</p>;
  if (!session) {
    return (
      <div className="flex flex-col items-start gap-3">
        <ErrorState message="Bạn cần đăng nhập để chia sẻ repo." />
        <Link to="/login" className="text-sm font-medium text-accent-600 underline">Đăng nhập</Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold text-zinc-950 dark:text-zinc-50">Chia sẻ repo</h1>
        <p className="text-sm text-zinc-500 dark:text-zinc-400">
          Dán link repo GitHub và viết ghi chú để cộng đồng biết vì sao repo đáng xem.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
        <fieldset disabled={submitting} className="flex min-w-0 flex-col gap-3">
          <div className="flex flex-wrap items-start gap-2">
            <input
              required
              value={repoUrl}
              onChange={(e) => changeRepoUrl(e.target.value)}
              aria-label="Link repo GitHub"
              placeholder="owner/name hoặc https://github.com/owner/name"
              className={`${inputClass} min-w-0 flex-1`}
            />
            <button
              type="button"
              onClick={handleLookup}
              disabled={lookupLoading}
              className="rounded-full border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              {lookupLoading ? "Đang tìm..." : "Lấy thông tin từ GitHub"}
            </button>
          </div>
          {lookupNotice && <p role="status" className="text-sm text-zinc-600 dark:text-zinc-400">{lookupNotice}</p>}

          <input
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            aria-label="Mô tả ngắn"
            placeholder="Mô tả ngắn"
            className={inputClass}
          />
          <div className="flex gap-3">
            <input
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              aria-label="Ngôn ngữ chính"
              placeholder="Ngôn ngữ chính"
              className={`${inputClass} min-w-0 flex-1`}
            />
            <input
              type="number"
              min={0}
              value={stars ?? ""}
              onChange={(e) => setStars(e.target.value ? Number(e.target.value) : undefined)}
              aria-label="Stars"
              placeholder="Stars"
              className={`${inputClass} w-24`}
            />
          </div>
          <textarea
            required
            value={note}
            onChange={(e) => setNote(e.target.value)}
            aria-label="Ghi chú"
            placeholder="Vì sao repo này đáng chú ý?"
            rows={3}
            className={inputClass}
          />
        </fieldset>

        {submitError && <div role="alert"><ErrorState message={submitError} /></div>}
        <button
          type="submit"
          disabled={submitting}
          className="self-end rounded-full bg-accent-500 px-5 py-2 text-sm font-medium text-white hover:bg-accent-600 disabled:opacity-50"
        >
          {submitting ? "Đang chia sẻ..." : "Chia sẻ repo"}
        </button>
      </form>
    </div>
  );
}
