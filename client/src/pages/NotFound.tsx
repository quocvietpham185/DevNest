import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

export function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center gap-4 py-20 text-center">
      <p className="font-mono text-3xl font-semibold text-[#111111] dark:text-[#F5F4F0]">404</p>
      <p className="text-sm text-[#787774] dark:text-[#9B9A97]">{t("notFound.message")}</p>
      <Link to="/" className="btn-primary px-4 py-2 text-xs">
        {t("actions.backHome")}
      </Link>
    </div>
  );
}
