import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { en } from "./locales/en";
import { vi } from "./locales/vi";

export type SupportedLanguage = "en" | "vi";

const STORAGE_KEY = "devnest_lang";

function getInitialLanguage(): SupportedLanguage {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "vi" || saved === "en") return saved;
  } catch {
    // Ignore storage access failures in restricted environments.
  }
  return "en";
}

function syncDocumentMeta(lang: SupportedLanguage) {
  if (typeof document === "undefined") return;
  document.documentElement.lang = lang;
  document.title = lang === "vi" ? vi.app.title : en.app.title;
}

const initialLanguage = getInitialLanguage();

void i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    vi: { translation: vi },
  },
  lng: initialLanguage,
  fallbackLng: "en",
  interpolation: {
    escapeValue: false,
  },
});

syncDocumentMeta(initialLanguage);

i18n.on("languageChanged", (next) => {
  const normalized: SupportedLanguage = next.startsWith("vi") ? "vi" : "en";
  try {
    localStorage.setItem(STORAGE_KEY, normalized);
  } catch {
    // Ignore storage access failures.
  }
  syncDocumentMeta(normalized);
});

export function setAppLanguage(lang: SupportedLanguage) {
  void i18n.changeLanguage(lang);
}

export default i18n;
