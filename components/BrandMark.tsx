import React from "react";

export function BrandMark({ size = 34 }: { size?: number }) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        className="relative flex items-center justify-center rounded-xl bg-gradient-to-br from-[#2B59FF] to-[#3E6CFF] text-white shadow-[0_6px_18px_-4px_rgba(43,89,255,0.45)]"
        style={{ width: size, height: size }}
      >
        <svg
          width={Math.round(size * 0.6)}
          height={Math.round(size * 0.6)}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M5 4.5C5 3.67157 5.67157 3 6.5 3H15.5C17.433 3 19 4.567 19 6.5V19.5C19 20.0523 18.5523 20.5 18 20.5H6.5C5.67157 20.5 5 19.8284 5 19V4.5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M9 11.5L11.2 13.7L15.5 9.2"
            stroke="#FDE68A"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="17.5" cy="5.5" r="1.5" fill="#FCD34D" />
        </svg>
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
