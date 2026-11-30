import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../hooks/useSession";
import { useAccountStatus } from "../hooks/useAccountStatus";
import { supabase } from "../lib/supabaseClient";
import { ThemeToggle } from "./ThemeToggle";
import { LanguageToggle } from "./LanguageToggle";
import { NotificationInbox } from "./NotificationInbox";
import { IconGitBranch, IconLayers, IconMessage, IconPen, IconPlus, IconSearch } from "./Icons";

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `relative py-1 text-[13.5px] font-medium transition-colors duration-200 focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#111111] dark:focus-visible:outline-[#F5F4F0] ${
    isActive
      ? "text-[#111111] after:absolute after:inset-x-0 after:-bottom-[13px] after:h-[2px] after:bg-[#111111] dark:text-[#F5F4F0] dark:after:bg-[#F5F4F0]"
      : "text-[#787774] hover:text-[#111111] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
  }`;

export function Navbar() {
  const { t } = useTranslation();
  const { session, loading } = useSession();
  const { isAdmin, username } = useAccountStatus();
  const profileHandle = username ?? session?.user.user_metadata.user_name ?? null;
  const [query, setQuery] = useState("");
  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const newMenu = useRef<HTMLDivElement>(null);
  const searchInput = useRef<HTMLInputElement>(null);
  const ignoreNextSlash = useRef(false);
  const navigate = useNavigate();

  const newLinks = [
    { to: "/blog/new", label: t("nav.newPost"), icon: IconPen },
    { to: "/projects/new", label: t("nav.newProject"), icon: IconLayers },
    { to: "/questions/new", label: t("nav.newQuestion"), icon: IconMessage },
    { to: "/share-repo", label: t("nav.shareRepo"), icon: IconGitBranch },
  ];

  useEffect(() => {
    if (!newMenuOpen) return;
    function closeOnOutsideClick(event: PointerEvent) {
      if (event.target instanceof Node && !newMenu.current?.contains(event.target)) setNewMenuOpen(false);
    }
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [newMenuOpen]);

  useEffect(() => {
    function handleSlashShortcut(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      event.preventDefault();
      ignoreNextSlash.current = true;
      searchInput.current?.focus();
      window.setTimeout(() => {
        ignoreNextSlash.current = false;
      }, 60);
    }
    window.addEventListener("keydown", handleSlashShortcut, true);
    return () => window.removeEventListener("keydown", handleSlashShortcut, true);
  }, []);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    if (query.trim()) navigate(`/search?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-[#EAEAEA] bg-[#F7F6F3]/85 backdrop-blur-md dark:border-[#2A2A28] dark:bg-[#111110]/85">
      <div className="relative mx-auto flex max-w-5xl flex-wrap items-center gap-x-3.5 gap-y-2.5 px-5 py-3 sm:px-6">
        <Link
          to="/"
          className="group inline-flex items-center gap-2 text-[#111111] transition-opacity hover:opacity-80 dark:text-[#F5F4F0]"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-[5px] bg-[#111111] font-mono text-[11px] font-semibold text-white transition-transform duration-200 group-hover:scale-[0.96] dark:bg-[#F5F4F0] dark:text-[#111111]">
            D
          </span>
          <span className="font-editorial text-[19px] font-medium tracking-tight">DevNest</span>
        </Link>

        <nav className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 sm:ml-1">
          <NavLink to="/" end className={navLinkClass}>
            {t("nav.feed")}
          </NavLink>
          <NavLink to="/questions" className={navLinkClass}>
            {t("nav.qa")}
          </NavLink>
          <NavLink to="/repos" className={navLinkClass}>
            {t("nav.repos")}
          </NavLink>
          <NavLink to="/collaborations" className={navLinkClass}>
            {t("nav.collaborations")}
          </NavLink>
          <NavLink to="/challenges" className={navLinkClass}>
            {t("nav.challenges")}
          </NavLink>
          <NavLink to="/pulse" className={navLinkClass}>
            {t("nav.pulse")}
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              {t("nav.admin")}
            </NavLink>
          )}
        </nav>

        <form onSubmit={handleSearch} role="search" className="relative ml-auto min-w-32 flex-1 max-w-[200px]">
          <IconSearch className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#787774]" />
          <input
            ref={searchInput}
            value={query}
            onChange={(e) => {
              if (ignoreNextSlash.current && e.target.value === "/") {
                ignoreNextSlash.current = false;
                return;
              }
              ignoreNextSlash.current = false;
              setQuery(e.target.value);
            }}
            type="search"
            aria-label={t("nav.searchAria")}
            placeholder={t("nav.searchPlaceholder")}
            className="w-full rounded-[6px] border border-[#EAEAEA] bg-white py-1.5 pl-8 pr-8 text-xs text-[#111111] outline-none transition-colors placeholder:text-[#9B9A97] focus:border-[#111111] dark:border-[#2A2A28] dark:bg-[#191918] dark:text-[#F5F4F0] dark:focus:border-[#9B9A97]"
          />
          {!query && (
            <kbd className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 sm:inline-block">
              /
            </kbd>
          )}
        </form>

        <div className="flex items-center gap-2">
          {!loading && session && (
            <div
              ref={newMenu}
              className="relative"
              onBlur={(event) => {
                if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setNewMenuOpen(false);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape" && newMenuOpen) {
                  setNewMenuOpen(false);
                  event.currentTarget.querySelector("button")?.focus();
                }
              }}
            >
              <button
                type="button"
                aria-expanded={newMenuOpen}
                aria-controls="new-content-links"
                onClick={() => setNewMenuOpen((v) => !v)}
                className="btn-primary px-3 py-1.5 text-xs"
              >
                <IconPlus className="h-3.5 w-3.5" />
                <span>{t("nav.newButton")}</span>
              </button>
              {newMenuOpen && (
                <div
                  id="new-content-links"
                  className="animate-popover-in absolute right-0 z-20 mt-2 w-48 rounded-[10px] border border-[#EAEAEA] bg-white p-1.5 dark:border-[#2A2A28] dark:bg-[#191918]"
                  style={{ boxShadow: "0 4px 16px rgba(0,0,0,0.06)" }}
                >
                  {newLinks.map((link) => {
                    const Icon = link.icon;
                    return (
                      <Link
                        key={link.to}
                        to={link.to}
                        onClick={() => setNewMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-xs font-medium text-[#2F3437] transition-colors hover:bg-[#F7F6F3] hover:text-[#111111] dark:text-[#D5D4D0] dark:hover:bg-[#242422] dark:hover:text-[#F5F4F0]"
                      >
                        <Icon className="h-3.5 w-3.5 text-[#787774]" />
                        <span>{link.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          <LanguageToggle />
          <ThemeToggle />
          {!loading && session && <NotificationInbox key={session.user.id} userId={session.user.id} />}

          {!loading &&
            (session ? (
              <div className="flex items-center gap-2.5 pl-1">
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent("devnest:open-onboarding"))}
                  title={t("nav.topicsTitle")}
                  className="hidden text-xs font-medium text-[#787774] transition-colors hover:text-[#111111] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0] sm:inline"
                >
                  {t("nav.topics")}
                </button>
                <Link
                  to={profileHandle ? `/u/${encodeURIComponent(profileHandle)}` : "/settings/profile"}
                  className="text-xs font-medium text-[#2F3437] underline-offset-4 hover:underline dark:text-[#E3E2DE]"
                >
                  {profileHandle ? `@${profileHandle}` : t("nav.profile")}
                </Link>
                <button
                  onClick={() => supabase.auth.signOut()}
                  className="text-xs font-medium text-[#787774] transition-colors hover:text-[#9F2F2D] dark:text-[#9B9A97] dark:hover:text-[#F5B5B7]"
                >
                  {t("nav.signOut")}
                </button>
              </div>
            ) : (
              <Link to="/login" className="btn-primary px-3.5 py-1.5 text-xs">
                {t("nav.signIn")}
              </Link>
            ))}
        </div>
      </div>
    </header>
  );
}
