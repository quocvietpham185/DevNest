import { useTranslation } from "react-i18next";
import { setAppLanguage, type SupportedLanguage } from "../i18n";

const OPTIONS: { code: SupportedLanguage; label: string }[] = [
  { code: "en", label: "EN" },
  { code: "vi", label: "VI" },
];

export function LanguageToggle() {
  const { i18n, t } = useTranslation();
  const current: SupportedLanguage = i18n.language.startsWith("vi") ? "vi" : "en";

  return (
    <div
      role="group"
      aria-label={t("nav.languageSwitchAria")}
      className="flex items-center rounded-[6px] border border-[#EAEAEA] bg-white p-0.5 dark:border-[#2A2A28] dark:bg-[#191918]"
    >
      {OPTIONS.map((opt) => {
        const active = current === opt.code;
        return (
          <button
            key={opt.code}
            type="button"
            aria-pressed={active}
            onClick={() => setAppLanguage(opt.code)}
            className={`flex h-6 items-center justify-center rounded-[4px] px-2 font-mono text-[11px] font-semibold tracking-[0.03em] transition-all duration-150 active:scale-95 ${
              active
                ? "bg-[#111111] text-white dark:bg-[#F5F4F0] dark:text-[#111111]"
                : "text-[#787774] hover:text-[#111111] dark:text-[#9B9A97] dark:hover:text-[#F5F4F0]"
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
