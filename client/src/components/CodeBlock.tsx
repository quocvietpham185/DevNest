import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";

interface CodeProps {
  className?: string;
  children?: ReactNode;
  node?: unknown;
}

export function CodeBlock({ className, children, ...props }: CodeProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || "");
  const language = match ? match[1] : "";
  const codeString = String(children).replace(/\n$/, "");

  const isInline = !match && !codeString.includes("\n");

  if (isInline) {
    return (
      <code
        className="rounded-[4px] border border-[#EAEAEA] bg-[#F7F6F3] px-1.5 py-0.5 font-mono text-[0.86em] text-[#111111] dark:border-[#2A2A28] dark:bg-[#232321] dark:text-[#F5F4F0]"
        {...props}
      >
        {children}
      </code>
    );
  }

  function handleCopy() {
    void navigator.clipboard.writeText(codeString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="group relative my-4 overflow-hidden rounded-[10px] border border-[#2A2A28] bg-[#141413] text-[#F5F4F0]">
      <div className="flex items-center justify-between border-b border-[#2A2A28] bg-[#191918] px-4 py-1.5 font-mono text-[11px] text-[#9B9A97]">
        <span className="font-semibold uppercase tracking-wider text-[#A3CFA7]">{language || "text"}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 rounded-[5px] px-2 py-1 text-[11px] text-[#9B9A97] transition-colors hover:bg-[#242422] hover:text-[#F5F4F0]"
          title={t("codeBlock.copyAria")}
          aria-label={t("codeBlock.copyAria")}
        >
          {copied ? (
            <>
              <svg className="h-3.5 w-3.5 text-[#A3CFA7]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
              <span className="font-medium text-[#A3CFA7]">{t("codeBlock.copied")}</span>
            </>
          ) : (
            <>
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
                />
              </svg>
              <span>{t("codeBlock.copy")}</span>
            </>
          )}
        </button>
      </div>
      <pre className="!m-0 overflow-x-auto !rounded-none !bg-transparent p-4 text-[13px] leading-relaxed">
        <code className={className} {...props}>
          {children}
        </code>
      </pre>
    </div>
  );
}
