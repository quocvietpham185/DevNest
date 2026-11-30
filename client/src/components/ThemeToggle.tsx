import { useTranslation } from "react-i18next";
import { useTheme } from "../hooks/useTheme";

export function ThemeToggle() {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();

  return (
    <div className="flex items-center rounded-[6px] border border-[#EAEAEA] bg-white p-0.5 dark:border-[#2A2A28] dark:bg-[#191918]">
      <button
        type="button"
        onClick={() => setTheme("light")}
        title={t("theme.light")}
        aria-label={t("theme.lightAria")}
        className={`flex h-6 w-6 items-center justify-center rounded-[4px] transition-all duration-150 active:scale-95 ${
          theme === "light"
            ? "bg-[#F7F6F3] text-[#111111] dark:bg-[#2A2A28] dark:text-[#F5F4F0]"
            : "text-[#9B9A97] hover:text-[#2F3437] dark:hover:text-[#E3E2DE]"
        }`}
      >
        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
          />
        </svg>
      </button>

      <button
        type="button"
        onClick={() => setTheme("system")}
        title={t("theme.system")}
        aria-label={t("theme.systemAria")}
        className={`flex h-6 w-6 items-center justify-center rounded-[4px] transition-all duration-150 active:scale-95 ${
          theme === "system"
            ? "bg-[#F7F6F3] text-[#111111] dark:bg-[#2A2A28] dark:text-[#F5F4F0]"
            : "text-[#9B9A97] hover:text-[#2F3437] dark:hover:text-[#E3E2DE]"
        }`}
      >
        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
          />
        </svg>
      </button>

      <button
        type="button"
        onClick={() => setTheme("dark")}
        title={t("theme.dark")}
        aria-label={t("theme.darkAria")}
        className={`flex h-6 w-6 items-center justify-center rounded-[4px] transition-all duration-150 active:scale-95 ${
          theme === "dark"
            ? "bg-[#F7F6F3] text-[#111111] dark:bg-[#2A2A28] dark:text-[#F5F4F0]"
            : "text-[#9B9A97] hover:text-[#2F3437] dark:hover:text-[#E3E2DE]"
        }`}
      >
        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
          />
        </svg>
      </button>
    </div>
  );
}
