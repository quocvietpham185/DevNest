import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useSession } from "../hooks/useSession";
import { deleteContent, type FeedItem } from "../lib/content";
import { IconPen } from "./Icons";

export function ContentOwnerActions({
  item,
  editPath,
  afterDelete,
}: {
  item: FeedItem;
  editPath: string;
  afterDelete: string;
}) {
  const { t } = useTranslation();
  const { session } = useSession();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);

  if (!session || session.user.id !== item.authorId) return null;

  async function handleDelete() {
    if (!window.confirm(t("ownerActions.confirmDelete"))) return;
    setDeleting(true);
    try {
      await deleteContent(item.id);
      navigate(afterDelete);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Link to={editPath} className="btn-secondary px-2.5 py-1 text-xs">
        <IconPen className="h-3 w-3 text-[#787774]" />
        <span>{t("ownerActions.edit")}</span>
      </Link>
      <button
        type="button"
        onClick={handleDelete}
        disabled={deleting}
        className="inline-flex items-center rounded-[6px] border border-[#EAEAEA] bg-white px-2.5 py-1 text-xs font-medium text-[#9F2F2D] transition-colors hover:border-[#F0A4A6] hover:bg-[#FDEBEC]/60 disabled:opacity-50 dark:border-[#2A2A28] dark:bg-[#191918] dark:text-[#F5B5B7] dark:hover:bg-[#2E191A]"
      >
        {deleting ? t("ownerActions.deleting") : t("ownerActions.delete")}
      </button>
    </div>
  );
}
