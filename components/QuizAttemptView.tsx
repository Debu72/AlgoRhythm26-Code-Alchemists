"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  Check,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  Flag,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { useQuizCraft } from "@/context/QuizCraftContext";
import { DIFFICULTY_STYLES, SUBJECT_STYLES } from "@/lib/subjects";
import { Quiz, QuizAttempt } from "@/lib/types";
import { getInitials } from "./Navbar";

const OPTION_LETTERS = ["A", "B", "C", "D"];

function formatSeconds(totalSeconds: number) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function QuizAttemptView() {
  const params = useParams<{ id: string }>();
  const searchParams = useSearchParams();
  const attemptParamId = searchParams.get("attempt");

  const { quizzes, attempts, isReady } = useQuizCraft();

  const quiz = useMemo(
    () => quizzes.find((q) => q.id === params.id),
    [quizzes, params.id]
  );

  const preloadedAttempt = useMemo(() => {
    if (!attemptParamId || !quiz) return null;
    const found = attempts.find((a) => a.id === attemptParamId);
    return found && found.quizId === quiz.id ? found : null;
  }, [attempts, attemptParamId, quiz]);

  if (!isReady && !quiz) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <div className="rounded-3xl p-8 text-center qc-card">
          <p className="text-sm font-medium text-slate-500">
            Opening quiz notebook...
          </p>
        </div>
      </div>
    );
  }

  if (!quiz) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="rounded-3xl p-8 qc-card">
          <HelpCircle className="mx-auto h-10 w-10 text-slate-400" />
          <h1 className="mt-3 text-xl font-bold text-slate-900">
            We couldn&apos;t find that quiz
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            It may have been removed or unpublished by its creator.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2147D6]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Community Library</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <QuizAttemptSession
      key={`${quiz.id}-${preloadedAttempt?.id ?? "fresh"}`}
      quiz={quiz}
      preloadedAttempt={preloadedAttempt}
    />
  );
}

function QuizAttemptSession({
  quiz,
  preloadedAttempt,
}: {
  quiz: Quiz;
  preloadedAttempt: QuizAttempt | null;
}) {
  const {
    attempts,
    currentUser,
    savedQuizIds,
    toggleSaveQuiz,
    submitQuizAttempt,
  } = useQuizCraft();

  const [phase, setPhase] = useState<"intro" | "active" | "results">(
    preloadedAttempt ? "results" : "intro"
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<(number | null)[]>(
    () => new Array(quiz.questions.length).fill(null)
  );
  const [flaggedIndices, setFlaggedIndices] = useState<number[]>([]);
  const [calmHideTimer, setCalmHideTimer] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showUnansweredHint, setShowUnansweredHint] = useState(false);
  const [evaluatedAttempt, setEvaluatedAttempt] = useState<QuizAttempt | null>(
    preloadedAttempt
  );
  const [reviewFilter, setReviewFilter] = useState<"all" | "missed">("all");

  // Gentle elapsed timer during active quiz
  useEffect(() => {
    if (phase !== "active") return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase]);

  // Keyboard shortcuts during active quiz (1-4, A-D, Left/Right arrows)
  useEffect(() => {
    if (phase !== "active") return;
    const activeQuestion = quiz.questions[currentIndex];
    if (!activeQuestion) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA")
      ) {
        return;
      }

      const key = e.key.toUpperCase();
      const letterIdx = OPTION_LETTERS.indexOf(key);
      const numIdx = ["1", "2", "3", "4"].indexOf(e.key);
      const chosenIdx = letterIdx !== -1 ? letterIdx : numIdx;

      if (chosenIdx >= 0 && chosenIdx < activeQuestion.options.length) {
        setSelectedAnswers((prev) => {
          const next = [...prev];
          next[currentIndex] = chosenIdx;
          return next;
        });
        setShowUnansweredHint(false);
      } else if (
        e.key === "ArrowRight" &&
        currentIndex < quiz.questions.length - 1
      ) {
        setCurrentIndex((i) => i + 1);
      } else if (e.key === "ArrowLeft" && currentIndex > 0) {
        setCurrentIndex((i) => i - 1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [phase, quiz, currentIndex]);

  const subjectStyle = SUBJECT_STYLES[quiz.subject];
  const diffStyle = DIFFICULTY_STYLES[quiz.difficulty];
  const isSaved = savedQuizIds.includes(quiz.id);

  const previousBest = (() => {
    const uid = currentUser?.id ?? "guest";
    const matching = attempts.filter(
      (a) => a.quizId === quiz.id && a.userId === uid
    );
    if (matching.length === 0) return null;
    return Math.max(...matching.map((m) => m.scorePercent));
  })();

  const startFreshQuiz = () => {
    setSelectedAnswers(new Array(quiz.questions.length).fill(null));
    setFlaggedIndices([]);
    setCurrentIndex(0);
    setElapsedSeconds(0);
    setShowUnansweredHint(false);
    setEvaluatedAttempt(null);
    setReviewFilter("all");
    setPhase("active");
  };

  const handleSelectOption = (optionIndex: number) => {
    setSelectedAnswers((prev) => {
      const next = [...prev];
      next[currentIndex] = optionIndex;
      return next;
    });
    setShowUnansweredHint(false);
  };

  const toggleFlag = (idx: number) => {
    setFlaggedIndices((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  const answeredCount = selectedAnswers.filter((v) => v !== null).length;
  const unansweredCount = quiz.questions.length - answeredCount;

  const handleSubmitQuiz = (force = false) => {
    if (!force && unansweredCount > 0) {
      setShowUnansweredHint(true);
      return;
    }
    const result = submitQuizAttempt(quiz.id, selectedAnswers, elapsedSeconds);
    if (result) {
      setEvaluatedAttempt(result);
      setPhase("results");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  /* -------------------- PHASE 1: INTRO CARD -------------------- */
  if (phase === "intro") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Link
          href="/"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition-colors hover:text-[#2B59FF]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Explore</span>
        </Link>

        <div className="relative overflow-hidden rounded-[28px] p-6 sm:p-8 qc-card qc-glow-soft qc-enter">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-gradient-to-br ${subjectStyle.softGlow}`}
          />

          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${subjectStyle.badgeBg} ${subjectStyle.badgeText} ${subjectStyle.badgeBorder}`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${subjectStyle.accentDot}`}
                  />
                  {quiz.subject}
                </span>
                <span
                  className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${diffStyle.bg} ${diffStyle.text} ${diffStyle.border}`}
                >
                  {quiz.difficulty}
                </span>
              </div>

              <button
                type="button"
                onClick={() => toggleSaveQuiz(quiz.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  isSaved
                    ? "border-amber-200 bg-amber-50 text-amber-700"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                <Bookmark
                  className={`h-3.5 w-3.5 ${isSaved ? "fill-amber-400 text-amber-500" : ""}`}
                />
                <span>{isSaved ? "Saved" : "Save for Later"}</span>
              </button>
            </div>

            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {quiz.title}
            </h1>
            <p className="mt-2.5 text-base leading-relaxed text-slate-600">
              {quiz.description}
            </p>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4">
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold text-white ${quiz.creator.avatarColor}`}
                >
                  {getInitials(quiz.creator.name)}
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    Created by {quiz.creator.name}
                  </p>
                  <p className="text-xs text-slate-500">{quiz.creator.role}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <HelpCircle className="h-4 w-4 text-[#2B59FF]" />
                  {quiz.questions.length} Questions
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-amber-500" />~
                  {quiz.estimatedMinutes} min
                </span>
                {previousBest !== null && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/80 px-2.5 py-1 text-emerald-700">
                    <Award className="h-3.5 w-3.5" />
                    Your Best: {previousBest}%
                  </span>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-2xl border border-blue-100 bg-blue-50/45 p-4 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Calm Study Mode
                </p>
                <p className="text-xs text-slate-600">
                  Prefer no visible clock while thinking? You can hide the timer
                  anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCalmHideTimer((v) => !v)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                  calmHideTimer
                    ? "border-blue-300 bg-[#2B59FF] text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {calmHideTimer ? (
                  <>
                    <EyeOff className="h-3.5 w-3.5" />
                    <span>Timer Hidden</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3.5 w-3.5" />
                    <span>Timer Visible</span>
                  </>
                )}
              </button>
            </div>

            <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500">
                Instant evaluation &amp; explanations appear as soon as you
                submit.
              </p>
              <button
                type="button"
                onClick={startFreshQuiz}
                className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-6 py-3 text-sm font-semibold text-white shadow-[0_12px_26px_-8px_rgba(43,89,255,0.55)] transition-all hover:bg-[#2147D6] cursor-pointer"
              >
                <span>Start Quiz</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* -------------------- PHASE 2: ACTIVE QUIZ ROOM -------------------- */
  if (phase === "active") {
    const activeQuestion = quiz.questions[currentIndex];
    const selectedOption = selectedAnswers[currentIndex] ?? null;
    const isFlagged = flaggedIndices.includes(currentIndex);
    const progressPercent = Math.round(
      ((currentIndex + 1) / quiz.questions.length) * 100
    );

    return (
      <div className="mx-auto max-w-3xl px-4 py-7 sm:px-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setPhase("intro")}
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:text-slate-900 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Overview</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setCalmHideTimer((v) => !v)}
              title="Toggle timer visibility"
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/85 px-3.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:text-slate-900 cursor-pointer"
            >
              {calmHideTimer ? (
                <>
                  <EyeOff className="h-3.5 w-3.5 text-slate-400" />
                  <span>Calm Mode</span>
                </>
              ) : (
                <>
                  <Clock className="h-3.5 w-3.5 text-[#2B59FF]" />
                  <span>{formatSeconds(elapsedSeconds)}</span>
                </>
              )}
            </button>

            <span className="rounded-full border border-blue-200/80 bg-blue-50/80 px-3.5 py-1.5 text-xs font-semibold text-[#2B59FF]">
              {answeredCount} of {quiz.questions.length} answered
            </span>
          </div>
        </div>

        <div className="mb-5 overflow-hidden rounded-full bg-slate-200/75 p-0.5">
          <div
            className="h-2 rounded-full bg-gradient-to-r from-[#2B59FF] to-[#5B82FF] shadow-[0_0_12px_rgba(43,89,255,0.45)] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-center gap-2">
          {quiz.questions.map((q, idx) => {
            const answered = selectedAnswers[idx] !== null;
            const current = idx === currentIndex;
            const flagged = flaggedIndices.includes(idx);

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                aria-label={`Go to question ${idx + 1}`}
                className={`relative flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-all cursor-pointer ${
                  current
                    ? "bg-[#2B59FF] text-white shadow-[0_0_0_4px_rgba(43,89,255,0.16)]"
                    : answered
                      ? "border border-blue-200 bg-blue-50 text-[#2B59FF]"
                      : "border border-slate-200 bg-white text-slate-500 hover:border-slate-300"
                }`}
              >
                {idx + 1}
                {flagged && (
                  <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border border-white bg-amber-400" />
                )}
              </button>
            );
          })}
        </div>

        <div
          key={activeQuestion.id}
          className="rounded-[28px] p-6 sm:p-8 qc-card qc-glow-soft qc-enter"
        >
          <div className="mb-4 flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Question {currentIndex + 1} of {quiz.questions.length}
            </span>

            <button
              type="button"
              onClick={() => toggleFlag(currentIndex)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                isFlagged
                  ? "border-amber-300 bg-amber-50 text-amber-700"
                  : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
              }`}
            >
              <Flag
                className={`h-3.5 w-3.5 ${isFlagged ? "fill-amber-400" : ""}`}
              />
              <span>{isFlagged ? "Marked to review" : "Mark to review"}</span>
            </button>
          </div>

          <h2 className="text-lg font-bold leading-relaxed text-slate-900 sm:text-xl">
            {activeQuestion.prompt}
          </h2>

          <div className="mt-6 space-y-3">
            {activeQuestion.options.map((optionText, optIdx) => {
              const isSelected = selectedOption === optIdx;
              return (
                <button
                  key={`${activeQuestion.id}-opt-${optIdx}`}
                  type="button"
                  onClick={() => handleSelectOption(optIdx)}
                  className={`group flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                    isSelected
                      ? "qc-option-selected"
                      : "border-slate-200/90 bg-white/85 hover:border-blue-200 hover:bg-blue-50/35"
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold transition-colors ${
                        isSelected
                          ? "bg-[#2B59FF] text-white"
                          : "bg-slate-100 text-slate-600 group-hover:bg-blue-100 group-hover:text-[#2B59FF]"
                      }`}
                    >
                      {OPTION_LETTERS[optIdx]}
                    </span>
                    <span className="text-sm font-medium leading-snug text-slate-800 sm:text-base">
                      {optionText}
                    </span>
                  </div>

                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all ${
                      isSelected
                        ? "border-[#2B59FF] bg-[#2B59FF] text-white"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3" />}
                  </span>
                </button>
              );
            })}
          </div>

          {showUnansweredHint && unansweredCount > 0 && (
            <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 sm:flex-row sm:items-center">
              <p className="text-xs font-medium text-amber-900">
                You still have{" "}
                <strong>
                  {unansweredCount}{" "}
                  {unansweredCount === 1 ? "question" : "questions"}
                </strong>{" "}
                unanswered. Want to review them or submit now?
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const firstBlank = selectedAnswers.findIndex(
                      (a) => a === null
                    );
                    if (firstBlank !== -1) setCurrentIndex(firstBlank);
                    setShowUnansweredHint(false);
                  }}
                  className="rounded-full border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
                >
                  Jump to Unanswered
                </button>
                <button
                  type="button"
                  onClick={() => handleSubmitQuiz(true)}
                  className="rounded-full bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
                >
                  Submit Anyway
                </button>
              </div>
            </div>
          )}

          <div className="mt-7 flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-all hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Previous</span>
            </button>

            <span className="hidden text-xs text-slate-400 sm:inline">
              Tip: Press A–D or 1–4 to pick quickly
            </span>

            {currentIndex < quiz.questions.length - 1 ? (
              <button
                type="button"
                onClick={() =>
                  setCurrentIndex((i) =>
                    Math.min(quiz.questions.length - 1, i + 1)
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition-all hover:bg-[#2B59FF] cursor-pointer"
              >
                <span>Next</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => handleSubmitQuiz(false)}
                className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_22px_-8px_rgba(43,89,255,0.55)] transition-all hover:bg-[#2147D6] cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Submit &amp; See Results</span>
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* -------------------- PHASE 3: EVALUATION & REVIEW -------------------- */
  const attempt = evaluatedAttempt;
  if (!attempt) return null;

  const feedbackMessage =
    attempt.scorePercent >= 90
      ? "Outstanding mastery! You nailed almost every detail."
      : attempt.scorePercent >= 70
        ? "Great work! A very solid score—review any highlighted notes below."
        : attempt.scorePercent >= 50
          ? "Good warm-up! Checking the explanations below will help lock in the rest."
          : "Every practice run makes the next one easier—read through the notes below!";

  const visibleQuestions = quiz.questions
    .map((question, index) => ({
      question,
      index,
      answerRecord: attempt.answers[index],
    }))
    .filter((entry) =>
      reviewFilter === "missed" ? !entry.answerRecord?.isCorrect : true
    );

  return (
    <div className="mx-auto max-w-3xl px-4 py-9 sm:px-6 qc-enter">
      <div className="relative overflow-hidden rounded-[28px] p-6 sm:p-8 qc-card qc-glow-soft">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-emerald-100/75 blur-2xl"
        />

        <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Instant Evaluation Complete</span>
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {quiz.title}
            </h1>
            <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-slate-600">
              {feedbackMessage}
            </p>
          </div>

          <div className="flex shrink-0 flex-col items-center justify-center rounded-3xl border border-blue-200/80 bg-gradient-to-br from-blue-50/90 to-white px-7 py-5 text-center shadow-xs">
            <span className="text-4xl font-extrabold tracking-tight text-[#2B59FF]">
              {attempt.scorePercent}%
            </span>
            <span className="mt-1 text-xs font-semibold text-slate-600">
              {attempt.correctCount} / {attempt.totalQuestions} Correct
            </span>
            <span className="mt-0.5 text-[11px] text-slate-400">
              Time: {formatSeconds(attempt.timeSpentSeconds)}
            </span>
          </div>
        </div>

        <div className="relative mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
          <button
            type="button"
            onClick={startFreshQuiz}
            className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_20px_-8px_rgba(43,89,255,0.5)] transition-all hover:bg-[#2147D6] cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Try Again</span>
          </button>

          <button
            type="button"
            onClick={() => toggleSaveQuiz(quiz.id)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
              isSaved
                ? "border-amber-200 bg-amber-50 text-amber-700"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            <Bookmark
              className={`h-4 w-4 ${isSaved ? "fill-amber-400 text-amber-500" : ""}`}
            />
            <span>{isSaved ? "Saved" : "Save Quiz"}</span>
          </button>

          <Link
            href="/account"
            className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <span>View in My Account</span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2B59FF] hover:underline sm:ml-auto"
          >
            <span>More Quizzes</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <div className="mt-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">Answer Breakdown</h2>

          <div className="inline-flex rounded-full border border-slate-200 bg-white/85 p-1">
            <button
              type="button"
              onClick={() => setReviewFilter("all")}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                reviewFilter === "all"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              All ({quiz.questions.length})
            </button>
            <button
              type="button"
              onClick={() => setReviewFilter("missed")}
              className={`rounded-full px-3.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
                reviewFilter === "missed"
                  ? "bg-rose-600 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Missed ({quiz.questions.length - attempt.correctCount})
            </button>
          </div>
        </div>

        {visibleQuestions.length === 0 ? (
          <div className="rounded-3xl p-8 text-center qc-card">
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-500" />
            <p className="mt-2 text-base font-bold text-slate-900">
              Perfect score—no missed questions!
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Switch back to &ldquo;All&rdquo; if you want to re-read the study
              notes.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {visibleQuestions.map(({ question, index, answerRecord }) => {
              const pickedIdx = answerRecord?.selectedIndex ?? null;
              const isCorrect = answerRecord?.isCorrect ?? false;

              return (
                <div key={question.id} className="rounded-3xl p-5 sm:p-6 qc-card">
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Question {index + 1}
                    </span>

                    {isCorrect ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Correct
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                        <XCircle className="h-3.5 w-3.5" />
                        {pickedIdx === null ? "Skipped" : "Needs Review"}
                      </span>
                    )}
                  </div>

                  <p className="text-base font-bold text-slate-900">
                    {question.prompt}
                  </p>

                  <div className="mt-4 space-y-2">
                    {question.options.map((opt, optIdx) => {
                      const isRightOption = optIdx === question.correctIndex;
                      const isUserPick = optIdx === pickedIdx;

                      let rowStyle =
                        "border-slate-200/80 bg-white/70 text-slate-700";
                      if (isRightOption) {
                        rowStyle =
                          "border-emerald-300 bg-emerald-50/85 text-emerald-950 font-semibold";
                      } else if (isUserPick && !isRightOption) {
                        rowStyle =
                          "border-rose-300 bg-rose-50/85 text-rose-900";
                      }

                      return (
                        <div
                          key={`${question.id}-rev-${optIdx}`}
                          className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-sm ${rowStyle}`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/80 text-xs font-bold text-slate-700">
                              {OPTION_LETTERS[optIdx]}
                            </span>
                            <span>{opt}</span>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5 text-xs font-semibold">
                            {isUserPick && !isRightOption && (
                              <span className="rounded-full bg-rose-100 px-2 py-0.5 text-rose-700">
                                Your pick
                              </span>
                            )}
                            {isRightOption && (
                              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800">
                                {isUserPick ? "Your pick ✓" : "Correct answer"}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {question.explanation && (
                    <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-blue-100 bg-blue-50/60 p-3.5 text-xs leading-relaxed text-slate-700">
                      <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                      <div>
                        <span className="font-bold text-slate-900">
                          Study Note:{" "}
                        </span>
                        {question.explanation}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
