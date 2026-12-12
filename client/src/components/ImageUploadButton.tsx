import { useRef, useState, type ChangeEvent } from "react";
import { useTranslation } from "react-i18next";
import { uploadPostImage } from "../lib/storage";

interface ImageUploadButtonProps {
  userId: string;
  onInserted: (markdownImageTag: string) => void;
  disabled?: boolean;
}

export function ImageUploadButton({ userId, onInserted, disabled }: ImageUploadButtonProps) {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMessage(t("imageUpload.invalidFile"));
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage(t("imageUpload.maxSize"));
      return;
    }

    setUploading(true);
    setErrorMessage(null);

    try {
      const publicUrl = await uploadPostImage(file, userId);
      const altText = file.name.replace(/\.[^/.]+$/, "").replace(/[[\]]/g, "");
      const markdownTag = `\n![${altText || t("imageUpload.defaultAlt")}](${publicUrl})\n`;
      onInserted(markdownTag);
    } catch (err) {
      const msg = err instanceof Error ? err.message : t("imageUpload.uploadFailed");
      setErrorMessage(msg);
    } finally {
      setUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  }

  return (
    <div className="relative inline-flex items-center">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
        disabled={disabled || uploading}
      />
      <button
        type="button"
        disabled={disabled || uploading}
        onClick={() => fileInputRef.current?.click()}
        className="btn-secondary px-2.5 py-1 text-xs disabled:opacity-50"
        title={t("imageUpload.buttonTitle")}
      >
        {uploading ? (
          <span>{t("imageUpload.uploading")}</span>
        ) : (
          <>
            <svg className="h-3.5 w-3.5 text-[#787774]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <span>{t("imageUpload.insertImage")}</span>
          </>
        )}
      </button>

      {errorMessage && (
        <div className="popover-enter absolute top-full right-0 z-20 mt-1.5 max-w-xs rounded-[8px] border border-[#F0A4A6] bg-[#FDEBEC] p-2.5 text-xs text-[#9F2F2D] dark:border-[#4A2224] dark:bg-[#2E191A] dark:text-[#F5B5B7]">
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="ml-2 font-semibold hover:opacity-75"
          >
            ×
          </button>
        </div>
      )}
    </div>
  );
}
