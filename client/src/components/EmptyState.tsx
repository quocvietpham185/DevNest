import { IconLayers } from "./Icons";

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="animate-reveal-up flex flex-col items-center gap-2 rounded-[10px] border border-dashed border-[#D6D5D0] bg-white/70 px-6 py-16 text-center dark:border-[#2E2E2B] dark:bg-[#191918]/70">
      <span className="flex h-10 w-10 items-center justify-center rounded-[8px] border border-[#EAEAEA] bg-[#F7F6F3] text-[#787774] dark:border-[#2A2A28] dark:bg-[#232321] dark:text-[#9B9A97]">
        <IconLayers className="h-4 w-4" />
      </span>
      <p className="mt-1 font-medium text-[#111111] dark:text-[#F5F4F0]">{title}</p>
      {hint && <p className="max-w-sm text-sm text-[#787774] dark:text-[#9B9A97]">{hint}</p>}
    </div>
  );
}

export function ErrorState({ message }: { message: string }) {
  return (
    <div className="rounded-[8px] border border-[#F3D2D5] bg-[#FDEBEC] px-4 py-3 text-sm text-[#9F2F2D] dark:border-[#4A2224] dark:bg-[#2B1516] dark:text-[#F5B5B7]">
      {message}
    </div>
  );
}
