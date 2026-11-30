import { Link } from "react-router-dom";

export function TagPill({ tag, active, to }: { tag: string; active?: boolean; to?: string }) {
  return (
    <Link
      to={to ?? `/?tag=${encodeURIComponent(tag)}`}
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium tracking-[0.02em] transition-colors duration-150 ${
        active
          ? "bg-[#111111] text-white dark:bg-[#F5F4F0] dark:text-[#111111]"
          : "bg-[#F7F6F3] text-[#787774] hover:bg-[#EDF3EC] hover:text-[#346538] dark:bg-[#232321] dark:text-[#9B9A97] dark:hover:bg-[#1E2B1F] dark:hover:text-[#A3CFA7]"
      }`}
    >
      #{tag}
    </Link>
  );
}
