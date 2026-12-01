"use client";

import React, { useState } from "react";
import { Check, Plus, Sparkles, X } from "lucide-react";
import { useQuizCraft } from "@/context/QuizCraftContext";
import { SUBJECT_LIST } from "@/lib/subjects";

const EXTRA_TOPICS = [
  "Astronomy",
  "Human Biology",
  "Mental Math",
  "World Mythology",
  "Climate & Earth",
  "Creative Writing",
  "Logic Puzzles",
  "Classical Music",
];

export function InterestsModal() {
  const {
    currentUser,
    interestsModalOpen,
    closeInterestsModal,
    saveUserInterests,
  } = useQuizCraft();

  if (!interestsModalOpen || !currentUser) return null;

  return (
    <InterestsModalInner
      key={`${currentUser.id}-${(currentUser.interests ?? []).join("|")}`}
      initialSelected={currentUser.interests ?? []}
      onClose={closeInterestsModal}
      onSave={saveUserInterests}
    />
  );
}

function InterestsModalInner({
  initialSelected,
  onClose,
  onSave,
}: {
  initialSelected: string[];
  onClose: () => void;
  onSave: (topics: string[]) => Promise<void>;
}) {
  const [selected, setSelected] = useState<string[]>(initialSelected);
  const [customTopic, setCustomTopic] = useState("");
  const [saving, setSaving] = useState(false);

  const allSuggestions = Array.from(
    new Set([...SUBJECT_LIST, ...EXTRA_TOPICS, ...selected])
  );

  const toggleTopic = (topic: string) => {
    setSelected((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customTopic.trim();
    if (!cleaned) return;
    if (!selected.includes(cleaned)) {
      setSelected((prev) => [...prev, cleaned]);
    }
    setCustomTopic("");
  };

  const handleSave = async () => {
    setSaving(true);
    await onSave(selected);
    setSaving(false);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="interests-modal-title"
    >
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-slate-200/90 bg-white/95 p-6 shadow-2xl qc-enter">
        <button
          type="button"
          onClick={onClose}
          aria-label="Skip for now"
          className="absolute right-4 top-4 rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50/80 px-3 py-1 text-xs font-semibold text-[#2B59FF]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Personalize Your Feed</span>
        </div>

        <h2
          id="interests-modal-title"
          className="font-display text-2xl font-bold tracking-tight text-slate-900"
        >
          What topics spark your curiosity?
        </h2>
        <p className="mt-1.5 text-sm text-slate-600">
          Pick a few subjects you enjoy. We&apos;ll recommend community quizzes
          tailored to your interests every day.
        </p>

        <div className="mt-5 flex flex-wrap gap-2">
          {allSuggestions.map((topic) => {
            const active = selected.includes(topic);
            return (
              <button
                key={topic}
                type="button"
                onClick={() => toggleTopic(topic)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? "bg-[#2B59FF] text-white shadow-[0_6px_16px_-6px_rgba(43,89,255,0.55)]"
                    : "border border-slate-200 bg-slate-50/80 text-slate-700 hover:border-blue-200 hover:text-[#2B59FF]"
                }`}
              >
                {active && <Check className="h-3.5 w-3.5" />}
                <span>{topic}</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleAddCustom} className="mt-4 flex gap-2">
          <input
            type="text"
            value={customTopic}
            onChange={(e) => setCustomTopic(e.target.value)}
            placeholder="Add another topic (e.g., Robotics, Poetry)..."
            className="min-w-0 flex-1 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 outline-none focus:border-[#2B59FF]"
          />
          <button
            type="submit"
            className="inline-flex items-center gap-1 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </form>

        <div className="mt-6 flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            Maybe later
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="rounded-full bg-[#2B59FF] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_8px_20px_-8px_rgba(43,89,255,0.55)] hover:bg-[#2147D6] disabled:opacity-60 cursor-pointer"
          >
            {saving
              ? "Saving..."
              : selected.length > 0
                ? `Save ${selected.length} ${selected.length === 1 ? "Topic" : "Topics"}`
                : "Continue"}
          </button>
        </div>
      </div>
    </div>
  );
}
