import React from "react";

export function BrandMark({ size = 36 }: { size?: number }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className="relative overflow-hidden rounded-xl border border-slate-200/80 bg-white/90 shadow-[0_6px_18px_-6px_rgba(43,89,255,0.35)] dark:border-white/15 dark:bg-slate-900/80"
        style={{ width: size, height: size }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/logo.jpeg"
          alt="QuizCraft logo"
          className="h-full w-full object-cover"
        />
      </div>
      <div className="flex flex-col leading-none">
        <span className="font-display text-[19px] font-bold tracking-tight text-slate-900">
          Quiz<span className="text-[#2B59FF]">Craft</span>
        </span>
        <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-500">
          Study Hall
        </span>
      </div>
    </div>
  );
}
