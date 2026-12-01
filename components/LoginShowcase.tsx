"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  CheckCircle2,
  Flame,
  Lightbulb,
  Send,
  Sparkles,
  Trophy,
} from "lucide-react";

const STAGES = [
  { label: "Pick Answer" },
  { label: "Auto Submit" },
  { label: "Instant Score" },
  { label: "Leaderboard" },
];

export function LoginShowcase() {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStage((prev) => (prev + 1) % STAGES.length);
    }, 2600);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="relative flex flex-col justify-between overflow-hidden rounded-[28px] p-7 qc-card lg:col-span-5">
      {/* Subtle desk-lamp & indigo radial backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-10 -top-10 h-44 w-44 rounded-full bg-blue-100/75 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-12 left-4 h-44 w-52 rounded-full bg-amber-100/65 blur-3xl"
      />

      <div className="relative">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50/80 px-3 py-1 text-xs font-semibold text-[#2B59FF]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>QuizCraft Study Hall</span>
        </div>
        <h1 className="font-display mt-4 text-3xl font-bold leading-[1.15] tracking-tight text-slate-900 sm:text-[34px]">
          Where curiosity becomes mastery.
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
          See how it works—answer calmly, submit for instant grading, and learn
          from study notes.
        </p>
      </div>

      {/* Live Auto-Animating Quiz Submission Preview */}
      <div className="relative my-6 space-y-3">
        {/* Stage Indicator Pills */}
        <div className="flex items-center justify-between gap-1 rounded-full p-1 qc-glass-pill">
          {STAGES.map((item, idx) => (
            <button
              key={item.label}
              type="button"
              onClick={() => setStage(idx)}
              className={`flex-1 rounded-full py-1 text-[10.5px] font-semibold transition-all cursor-pointer ${
                stage === idx
                  ? "bg-[#2B59FF] text-white shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Floating Live Card Window */}
        <div className="min-h-[218px] rounded-2xl p-4 qc-glass-pill">
          {stage === 0 && (
            <div key="st-0" className="qc-enter space-y-2.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                <span>Question 5 of 5 • Science</span>
                <span className="text-[#2B59FF]">Selecting...</span>
              </div>
              <p className="text-xs font-bold leading-snug text-slate-900">
                Which part of the cell turns food molecules into usable energy?
              </p>
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/70 px-3 py-2 text-xs text-slate-600">
                  <span className="font-bold">A</span>
                  <span>Nucleus</span>
                </div>
                <div className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold text-slate-900 qc-option-selected">
                  <div className="flex items-center gap-2">
                    <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#2B59FF] text-[10px] font-bold text-white">
                      B
                    </span>
                    <span>Mitochondria</span>
                  </div>
                  <Check className="h-3.5 w-3.5 text-[#2B59FF]" />
                </div>
              </div>
            </div>
          )}

          {stage === 1 && (
            <div key="st-1" className="qc-enter space-y-3 py-2">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>5 of 5 answered</span>
                <span className="text-[#2B59FF]">100%</span>
              </div>
              <div className="overflow-hidden rounded-full bg-slate-200/75 p-0.5">
                <div className="h-2 w-full rounded-full bg-[#2B59FF] shadow-[0_0_12px_rgba(43,89,255,0.5)] transition-all duration-500" />
              </div>
              <div className="qc-float-1 mt-2 flex items-center justify-between rounded-2xl border border-blue-200/80 bg-blue-50/75 p-3">
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    Confirm &amp; Auto-Evaluate
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Locking answers &amp; computing score...
                  </p>
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2B59FF] text-white shadow-xs">
                  <Send className="h-3.5 w-3.5" />
                </span>
              </div>
            </div>
          )}

          {stage === 2 && (
            <div key="st-2" className="qc-enter space-y-3">
              <div className="qc-float-1 flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Instant Evaluation
                    </p>
                    <p className="text-[11px] text-slate-600">
                      5 / 5 Correct • Recorded
                    </p>
                  </div>
                </div>
                <span className="text-xl font-extrabold text-emerald-700">
                  100%
                </span>
              </div>

              <div className="qc-float-2 flex items-start gap-2 rounded-2xl border border-amber-200/80 bg-amber-50/70 p-3">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <p className="text-[11px] leading-relaxed text-slate-700">
                  <strong>Study Note:</strong> Mitochondria convert nutrients
                  into chemical energy (ATP) that powers the cell.
                </p>
              </div>
            </div>
          )}

          {stage === 3 && (
            <div key="st-3" className="qc-enter space-y-2.5">
              <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                <span className="inline-flex items-center gap-1.5">
                  <Trophy className="h-3.5 w-3.5 text-amber-500" />
                  Live Leaderboard
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                  <Flame className="h-3 w-3 text-amber-500" />
                  5d Streak
                </span>
              </div>

              <div className="qc-float-1 flex items-center justify-between rounded-xl border border-slate-200/70 bg-white/75 px-3 py-2 text-xs">
                <span className="font-bold text-slate-900">#1 John Doe</span>
                <span className="font-bold text-[#2B59FF]">100% • 01:14</span>
              </div>
              <div className="qc-float-2 flex items-center justify-between rounded-xl border border-slate-200/70 bg-white/75 px-3 py-2 text-xs">
                <span className="font-semibold text-slate-800">#2 Maya Lin</span>
                <span className="font-semibold text-slate-600">100% • 01:28</span>
              </div>
              <div className="qc-float-3 flex items-center justify-between rounded-xl border border-slate-200/70 bg-white/75 px-3 py-2 text-xs">
                <span className="font-semibold text-slate-800">#3 Aarav Mehta</span>
                <span className="font-semibold text-slate-600">80% • 01:40</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <p className="relative text-xs text-slate-500">
        Join classmates, peer tutors, and lifelong learners sharing quizzes
        every day.
      </p>
    </div>
  );
}
