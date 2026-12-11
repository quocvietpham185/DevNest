import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { supabase } from "../lib/supabaseClient";
import { ErrorState } from "../components/EmptyState";
import { IconGithub } from "../components/Icons";

export function Login() {
  const { t } = useTranslation();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const { error } =
        mode === "signin"
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({ email, password });
      if (error) throw error;
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("login.genericError"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-sm py-10">
      <div className="editorial-card flex flex-col gap-6 p-7 sm:p-8">
        <div className="text-center">
          <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-[6px] bg-[#111111] font-mono text-sm font-semibold text-white dark:bg-[#F5F4F0] dark:text-[#111111]">
            D
          </div>
          <h1 className="font-editorial mt-3 text-2xl font-medium text-[#111111] dark:text-[#F5F4F0]">DevNest</h1>
          <p className="mt-1 text-xs text-[#787774] dark:text-[#9B9A97]">
            {mode === "signin" ? t("login.signInSubtitle") : t("login.signUpSubtitle")}
          </p>
        </div>

        <button
          onClick={() => supabase.auth.signInWithOAuth({ provider: "github" })}
          className="btn-secondary w-full px-4 py-2.5 text-xs"
        >
          <IconGithub className="h-4 w-4" />
          <span>{t("login.githubButton")}</span>
        </button>

        <div className="flex items-center gap-3 text-[11px] uppercase tracking-[0.06em] text-[#9B9A97]">
          <div className="h-px flex-1 bg-[#EAEAEA] dark:bg-[#2A2A28]" />
          {t("login.orEmail")}
          <div className="h-px flex-1 bg-[#EAEAEA] dark:bg-[#2A2A28]" />
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("login.emailPlaceholder")}
            className="rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] px-3.5 py-2.5 text-sm text-[#111111] outline-none transition-colors focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#F5F4F0] dark:focus:border-[#9B9A97]"
          />
          <input
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t("login.passwordPlaceholder")}
            className="rounded-[6px] border border-[#EAEAEA] bg-[#F7F6F3] px-3.5 py-2.5 text-sm text-[#111111] outline-none transition-colors focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#111110] dark:text-[#F5F4F0] dark:focus:border-[#9B9A97]"
          />
          {error && <ErrorState message={error} />}
          <button
            type="submit"
            disabled={loading}
            className="btn-primary mt-1 w-full px-4 py-2.5 text-xs disabled:opacity-50"
          >
            {loading ? t("login.processing") : mode === "signin" ? t("login.signInButton") : t("login.signUpButton")}
          </button>
        </form>

        <button
          onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
          className="text-center text-xs text-[#787774] underline-offset-4 hover:text-[#111111] hover:underline dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
        >
          {mode === "signin" ? t("login.toSignUp") : t("login.toSignIn")}
        </button>
      </div>
    </div>
  );
}
