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
  LayoutList,
  Lightbulb,
  Loader2,
  Lock,
  LogIn,
  RotateCcw,
  SkipForward,
  Sparkles,
  SquareStack,
  Trophy,
  XCircle,
} from "lucide-react";
import { useQuizCraft } from "@/context/QuizCraftContext";
import {
  fetchAttemptResultsRpc,
  fetchQuizLeaderboardRpc,
  startQuizAttemptRpc,
  submitQuizAttemptRpc,
} from "@/lib/quiz-service";
import { DIFFICULTY_STYLES, SUBJECT_STYLES } from "@/lib/subjects";
import {
  AttemptResultItem,
  LeaderboardEntry,
  Quiz,
  QuizAttempt,
} from "@/lib/types";
import { UserAvatar } from "./UserAvatar";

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
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#2B59FF]" />
          <p className="mt-2 text-sm font-medium text-slate-500">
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
    openAuthModal,
    refreshUserData,
    refreshQuizzes,
  } = useQuizCraft();

  const [phase, setPhase] = useState<"intro" | "active" | "results">(
    preloadedAttempt ? "results" : "intro"
  );
  const [viewMode, setViewMode] = useState<"single" | "list">("single");
  const [activeAttemptId, setActiveAttemptId] = useState<string | null>(
    preloadedAttempt?.id ?? null
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  // Map of questionId -> selected optionId
  const [selectedByQuestion, setSelectedByQuestion] = useState<
    Record<string, string>
  >({});
  const [flaggedIndices, setFlaggedIndices] = useState<number[]>([]);
  const [calmHideTimer, setCalmHideTimer] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [evaluatedSummary, setEvaluatedSummary] = useState<{
    attemptId: string;
    correctCount: number;
    totalQuestions: number;
    scorePercent: number;
    timeSpentSeconds: number;
  } | null>(
    preloadedAttempt
      ? {
          attemptId: preloadedAttempt.id,
          correctCount: preloadedAttempt.correctCount,
          totalQuestions: preloadedAttempt.totalQuestions,
          scorePercent: preloadedAttempt.scorePercent,
          timeSpentSeconds: preloadedAttempt.timeSpentSeconds,
        }
      : null
  );
  const [resultBreakdown, setResultBreakdown] = useState<AttemptResultItem[]>(
    []
  );
  const [loadingResults, setLoadingResults] = useState(
    Boolean(preloadedAttempt)
  );
  const [reviewFilter, setReviewFilter] = useState<"all" | "missed">("all");
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);

  // Load leaderboard & preloaded attempt results if coming from Dashboard history
  useEffect(() => {
    let active = true;
    fetchQuizLeaderboardRpc(quiz.id).then((rows) => {
      if (active) setLeaderboard(rows);
    });

    if (preloadedAttempt) {
      fetchAttemptResultsRpc(preloadedAttempt.id).then((res) => {
        if (!active) return;
        setResultBreakdown(res.results);
        setLoadingResults(false);
      });
    }

    return () => {
      active = false;
    };
  }, [quiz.id, preloadedAttempt]);

  // Gentle elapsed timer during active quiz
  useEffect(() => {
    if (phase !== "active") return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase]);

  // Keyboard shortcuts during single-question active quiz
  useEffect(() => {
    if (phase !== "active" || viewMode !== "single" || confirmSubmitOpen) {
      return;
    }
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
        const opt = activeQuestion.options[chosenIdx];
        if (opt) {
          setSelectedByQuestion((prev) => ({
            ...prev,
            [activeQuestion.id]: opt.id,
          }));
        }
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
  }, [phase, viewMode, confirmSubmitOpen, quiz, currentIndex]);

  const subjectStyle = SUBJECT_STYLES[quiz.subject];
  const diffStyle = DIFFICULTY_STYLES[quiz.difficulty];
  const isSaved = savedQuizIds.includes(quiz.id);

  const previousBest = useMemo(() => {
    if (!currentUser) return null;
    const matching = attempts.filter(
      (a) => a.quizId === quiz.id && a.userId === currentUser.id
    );
    if (matching.length === 0) return null;
    return Math.max(...matching.map((m) => m.scorePercent));
  }, [attempts, quiz.id, currentUser]);

  const answeredCount = quiz.questions.filter(
    (q) => Boolean(selectedByQuestion[q.id])
  ).length;
  const unansweredCount = quiz.questions.length - answeredCount;

  const startFreshQuiz = async () => {
    if (!currentUser) {
      openAuthModal(
        "Sign in or create an account to start this quiz and record your score."
      );
      return;
    }

    if (quiz.status !== "published") {
      setActionError("Only published quizzes can be attempted.");
      return;
    }

    setActionError(null);
    setStarting(true);

    const res = await startQuizAttemptRpc(quiz.id);
    setStarting(false);

    if (!res.attemptId) {
      setActionError(res.error ?? "Unable to start quiz attempt.");
      return;
    }

    setActiveAttemptId(res.attemptId);
    setSelectedByQuestion({});
    setFlaggedIndices([]);
    setCurrentIndex(0);
    setElapsedSeconds(0);
    setConfirmSubmitOpen(false);
    setEvaluatedSummary(null);
    setResultBreakdown([]);
    setReviewFilter("all");
    setPhase("active");
  };

  const handleSelectOption = (questionId: string, optionId: string) => {
    setSelectedByQuestion((prev) => ({
      ...prev,
      [questionId]: optionId,
    }));
  };

  const handleSkipQuestion = (questionId: string) => {
    setSelectedByQuestion((prev) => {
      if (!(questionId in prev)) return prev;
      const copy = { ...prev };
      delete copy[questionId];
      return copy;
    });
    if (currentIndex < quiz.questions.length - 1) {
      setCurrentIndex((i) => i + 1);
    } else {
      setConfirmSubmitOpen(true);
    }
  };

  const toggleFlag = (idx: number) => {
    setFlaggedIndices((prev) =>
      prev.includes(idx) ? prev.filter((item) => item !== idx) : [...prev, idx]
    );
  };

  const handleConfirmedSubmit = async () => {
    if (!activeAttemptId || submitting) return;
    setSubmitting(true);
    setActionError(null);

    const payload = quiz.questions.map((q) => ({
      question_id: q.id,
      selected_option_id: selectedByQuestion[q.id] ?? null,
    }));

    const submitRes = await submitQuizAttemptRpc(activeAttemptId, payload);
    if (!submitRes.summary) {
      setSubmitting(false);
      setConfirmSubmitOpen(false);
      setActionError(submitRes.error ?? "Could not submit your answers.");
      return;
    }

    setEvaluatedSummary(submitRes.summary);
    setLoadingResults(true);
    setConfirmSubmitOpen(false);
    setPhase("results");
    window.scrollTo({ top: 0, behavior: "smooth" });

    const [resultsRes, lbRows] = await Promise.all([
      fetchAttemptResultsRpc(activeAttemptId),
      fetchQuizLeaderboardRpc(quiz.id),
    ]);

    setResultBreakdown(resultsRes.results);
    setLeaderboard(lbRows);
    setLoadingResults(false);
    setSubmitting(false);

    await Promise.all([refreshUserData(), refreshQuizzes()]);
  };

  /* -------------------- PHASE 1: INTRO CARD -------------------- */
  if (phase === "intro") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <Link
          href="/"
          className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition-colors hover:text-[#2B59FF]"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Explore</span>
        </Link>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="relative overflow-hidden rounded-[28px] p-6 sm:p-8 qc-card qc-glow-soft qc-enter lg:col-span-8">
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

              <h1 className="font-display mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {quiz.title}
              </h1>
              <p className="mt-2.5 text-base leading-relaxed text-slate-600">
                {quiz.description}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/75 p-4">
                <div className="flex items-center gap-3">
                  <UserAvatar
                    name={quiz.creator.name}
                    avatarColor={quiz.creator.avatarColor}
                    avatarUrl={quiz.creator.avatarUrl}
                    sizeClass="h-10 w-10"
                    textClass="text-sm"
                  />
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
                    Prefer no visible clock while thinking? Hide the timer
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

              {actionError && (
                <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                  {actionError}
                </div>
              )}

              {quiz.status !== "published" ? (
                <div className="mt-6 flex items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-900">
                  <Lock className="h-4 w-4 shrink-0" />
                  <span>
                    This quiz is currently a draft. Publish it from your
                    Dashboard before participants can attempt it.
                  </span>
                </div>
              ) : (
                <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-xs text-slate-500">
                    {currentUser
                      ? "Your score and review notes are saved automatically on submit."
                      : "Sign in to record your score and join the leaderboard."}
                  </p>

                  {currentUser ? (
                    <button
                      type="button"
                      disabled={starting}
                      onClick={startFreshQuiz}
                      className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-6 py-3 text-sm font-semibold text-white shadow-[0_12px_26px_-8px_rgba(43,89,255,0.55)] transition-all hover:bg-[#2147D6] disabled:opacity-60 cursor-pointer"
                    >
                      {starting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <ArrowRight className="h-4 w-4" />
                      )}
                      <span>Start Quiz</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        openAuthModal(
                          "Sign in or create an account to start this quiz."
                        )
                      }
                      className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-6 py-3 text-sm font-semibold text-white shadow-[0_12px_26px_-8px_rgba(43,89,255,0.55)] transition-all hover:bg-[#2147D6] cursor-pointer"
                    >
                      <LogIn className="h-4 w-4" />
                      <span>Sign In to Start</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right: Quiz Leaderboard */}
          <aside className="rounded-[28px] p-5 qc-card lg:col-span-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-500" />
                <h2 className="text-sm font-bold text-slate-900">
                  Quiz Leaderboard
                </h2>
              </div>
              <span className="text-[11px] font-medium text-slate-400">
                Fastest tie-break
              </span>
            </div>

            {leaderboard.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-5 text-center">
                <p className="text-xs font-semibold text-slate-600">
                  No scores recorded yet
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Be the first participant to set the benchmark!
                </p>
              </div>
            ) : (
              <div className="mt-4 space-y-2.5">
                {leaderboard.slice(0, 6).map((entry) => (
                  <div
                    key={`${entry.rank}-${entry.participantName}-${entry.submittedAt}`}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50/75 px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                          entry.rank === 1
                            ? "bg-amber-100 text-amber-800"
                            : entry.rank === 2
                              ? "bg-slate-200 text-slate-700"
                              : entry.rank === 3
                                ? "bg-orange-100 text-orange-800"
                                : "bg-white text-slate-500"
                        }`}
                      >
                        {entry.rank}
                      </span>
                      <span className="truncate text-xs font-semibold text-slate-800">
                        {entry.participantName}
                      </span>
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-xs font-extrabold text-[#2B59FF]">
                        {entry.scorePercent}%
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {formatSeconds(entry.timeSpentSeconds)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      </div>
    );
  }

  /* -------------------- PHASE 2: ACTIVE QUIZ ROOM -------------------- */
  if (phase === "active") {
    const activeQuestion = quiz.questions[currentIndex];
    const progressPercent = Math.round(
      ((currentIndex + 1) / quiz.questions.length) * 100
    );

    return (
      <div className="mx-auto max-w-3xl px-4 py-7 sm:px-6">
        {/* Top calm status bar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-full p-1 qc-glass-pill">
            <button
              type="button"
              onClick={() => setViewMode("single")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                viewMode === "single"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <SquareStack className="h-3.5 w-3.5" />
              <span>One at a time</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                viewMode === "list"
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <LayoutList className="h-3.5 w-3.5" />
              <span>All as list</span>
            </button>
          </div>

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

        {actionError && (
          <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            {actionError}
          </div>
        )}

        {viewMode === "single" ? (
          <>
            <div className="mb-5 overflow-hidden rounded-full bg-slate-200/75 p-0.5">
              <div
                className="h-2 rounded-full bg-gradient-to-r from-[#2B59FF] to-[#5B82FF] shadow-[0_0_12px_rgba(43,89,255,0.45)] transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>

            <div className="mb-5 flex flex-wrap items-center justify-center gap-2">
              {quiz.questions.map((q, idx) => {
                const answered = Boolean(selectedByQuestion[q.id]);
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

            {activeQuestion && (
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
                      flaggedIndices.includes(currentIndex)
                        ? "border-amber-300 bg-amber-50 text-amber-700"
                        : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
                    }`}
                  >
                    <Flag
                      className={`h-3.5 w-3.5 ${
                        flaggedIndices.includes(currentIndex)
                          ? "fill-amber-400"
                          : ""
                      }`}
                    />
                    <span>
                      {flaggedIndices.includes(currentIndex)
                        ? "Marked to review"
                        : "Mark to review"}
                    </span>
                  </button>
                </div>

                <h2 className="text-lg font-bold leading-relaxed text-slate-900 sm:text-xl">
                  {activeQuestion.prompt}
                </h2>

                <div className="mt-6 space-y-3">
                  {activeQuestion.options.map((opt, optIdx) => {
                    const isSelected =
                      selectedByQuestion[activeQuestion.id] === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          handleSelectOption(activeQuestion.id, opt.id)
                        }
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
                            {OPTION_LETTERS[optIdx] ?? optIdx + 1}
                          </span>
                          <span className="text-sm font-medium leading-snug text-slate-800 sm:text-base">
                            {opt.optionText}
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

                <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                  <button
                    type="button"
                    disabled={currentIndex === 0}
                    onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-all hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Previous</span>
                  </button>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => handleSkipQuestion(activeQuestion.id)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-600 transition-all hover:border-amber-300 hover:text-amber-700 cursor-pointer"
                    >
                      <SkipForward className="h-3.5 w-3.5" />
                      <span>Skip</span>
                    </button>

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
                        onClick={() => setConfirmSubmitOpen(true)}
                        className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_22px_-8px_rgba(43,89,255,0.55)] transition-all hover:bg-[#2147D6] cursor-pointer"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Submit &amp; See Results</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </>
        ) : (
          /* ALL QUESTIONS AS A LIST VIEW */
          <div className="space-y-4 qc-enter">
            {quiz.questions.map((question, qIndex) => (
              <div
                key={question.id}
                className="rounded-[26px] p-5 sm:p-6 qc-card"
              >
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Question {qIndex + 1} of {quiz.questions.length}
                </span>
                <h2 className="mt-2 text-base font-bold leading-relaxed text-slate-900 sm:text-lg">
                  {question.prompt}
                </h2>
                <div className="mt-4 space-y-2.5">
                  {question.options.map((opt, optIdx) => {
                    const isSelected =
                      selectedByQuestion[question.id] === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => handleSelectOption(question.id, opt.id)}
                        className={`group flex w-full items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                          isSelected
                            ? "qc-option-selected"
                            : "border-slate-200/90 bg-white/85 hover:border-blue-200 hover:bg-blue-50/35"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                              isSelected
                                ? "bg-[#2B59FF] text-white"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {OPTION_LETTERS[optIdx] ?? optIdx + 1}
                          </span>
                          <span className="text-sm font-medium text-slate-800">
                            {opt.optionText}
                          </span>
                        </div>
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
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
              </div>
            ))}

            <div className="sticky bottom-4 z-20 flex items-center justify-between gap-3 rounded-3xl border border-slate-200/90 bg-white/90 px-5 py-4 shadow-[0_14px_36px_-12px_rgba(23,32,51,0.18)] backdrop-blur-md">
              <span className="text-xs font-semibold text-slate-600">
                {answeredCount} of {quiz.questions.length} answered
              </span>
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(true)}
                className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_22px_-8px_rgba(43,89,255,0.55)] hover:bg-[#2147D6] cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4" />
                <span>Submit &amp; See Results</span>
              </button>
            </div>
          </div>
        )}

        {/* Confirmation Modal Before Submission */}
        {confirmSubmitOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-xs"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl qc-enter">
              <h3 className="text-lg font-extrabold text-slate-900">
                Confirm Submission
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                {unansweredCount > 0
                  ? `You have ${answeredCount} answered and ${unansweredCount} unanswered ${unansweredCount === 1 ? "question" : "questions"}. Ready to submit your answers for evaluation?`
                  : `You've answered all ${quiz.questions.length} questions! Once submitted, your score will be recorded and answers locked.`}
              </p>

              <div className="mt-6 flex flex-wrap justify-end gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setConfirmSubmitOpen(false)}
                  className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Review Answers
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmedSubmit}
                  className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#2147D6] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  <span>Confirm &amp; Submit</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* -------------------- PHASE 3: EVALUATION & REVIEW -------------------- */
  if (!evaluatedSummary) return null;

  const feedbackMessage =
    evaluatedSummary.scorePercent >= 90
      ? "Outstanding mastery! You nailed almost every detail."
      : evaluatedSummary.scorePercent >= 70
        ? "Great work! A very solid score—review any highlighted notes below."
        : evaluatedSummary.scorePercent >= 50
          ? "Good warm-up! Checking the explanations below will help lock in the rest."
          : "Every practice run makes the next one easier—read through the notes below!";

  const visibleItems = resultBreakdown.filter((item) =>
    reviewFilter === "missed" ? !item.isCorrect : true
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-9 sm:px-6 qc-enter">
      <div className="relative overflow-hidden rounded-[28px] p-6 sm:p-8 qc-card qc-glow-soft">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-emerald-100/75 blur-2xl"
        />

        <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Evaluation Complete</span>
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
              {evaluatedSummary.scorePercent}%
            </span>
            <span className="mt-1 text-xs font-semibold text-slate-600">
              {evaluatedSummary.correctCount} / {evaluatedSummary.totalQuestions}{" "}
              Correct
            </span>
            <span className="mt-0.5 text-[11px] text-slate-400">
              Time: {formatSeconds(evaluatedSummary.timeSpentSeconds)}
            </span>
          </div>
        </div>

        <div className="relative mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
          <button
            type="button"
            disabled={starting}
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
            <span>View in Dashboard</span>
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

      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        {/* Left: Answer Key Breakdown */}
        <div className="lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold text-slate-900">
              Answer Breakdown
            </h2>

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
                All ({resultBreakdown.length})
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
                Missed (
                {evaluatedSummary.totalQuestions -
                  evaluatedSummary.correctCount}
                )
              </button>
            </div>
          </div>

          {loadingResults ? (
            <div className="rounded-3xl p-8 text-center qc-card">
              <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#2B59FF]" />
              <p className="mt-2 text-sm text-slate-500">
                Loading your answer breakdown...
              </p>
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="rounded-3xl p-8 text-center qc-card">
              <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-500" />
              <p className="mt-2 text-base font-bold text-slate-900">
                Perfect score—no missed questions!
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Switch back to &ldquo;All&rdquo; if you want to re-read the
                study notes.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {visibleItems.map((item) => {
                const questionObj = quiz.questions.find(
                  (q) => q.id === item.questionId
                );
                const options = questionObj?.options ?? [];

                return (
                  <div key={item.questionId} className="rounded-3xl p-5 sm:p-6 qc-card">
                    <div className="mb-3 flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Question {item.questionPosition}
                      </span>

                      {item.isCorrect ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Correct
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700">
                          <XCircle className="h-3.5 w-3.5" />
                          {item.selectedOptionId === null
                            ? "Skipped"
                            : "Incorrect"}
                        </span>
                      )}
                    </div>

                    <p className="text-base font-bold text-slate-900">
                      {item.prompt}
                    </p>

                    <div className="mt-4 space-y-2">
                      {options.map((opt, optIdx) => {
                        const isRightOption = opt.id === item.correctOptionId;
                        const isUserPick = opt.id === item.selectedOptionId;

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
                            key={opt.id}
                            className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-sm ${rowStyle}`}
                          >
                            <div className="flex items-center gap-2.5">
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-white/80 text-xs font-bold text-slate-700">
                                {OPTION_LETTERS[optIdx] ?? optIdx + 1}
                              </span>
                              <span>{opt.optionText}</span>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5 text-xs font-semibold">
                              {isUserPick && !isRightOption && (
                                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-rose-700">
                                  Your pick
                                </span>
                              )}
                              {isRightOption && (
                                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-800">
                                  {isUserPick
                                    ? "Your pick ✓"
                                    : "Correct answer"}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {item.explanation && (
                      <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-blue-100 bg-blue-50/60 p-3.5 text-xs leading-relaxed text-slate-700">
                        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                        <div>
                          <span className="font-bold text-slate-900">
                            Study Note:{" "}
                          </span>
                          {item.explanation}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Updated Leaderboard */}
        <aside className="lg:col-span-4">
          <div className="rounded-3xl p-5 qc-card">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Trophy className="h-4 w-4 text-amber-500" />
                <h2 className="text-sm font-bold text-slate-900">Leaderboard</h2>
              </div>
              <span className="text-[11px] font-medium text-slate-400">
                Score • Time
              </span>
            </div>

            {leaderboard.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">
                No ranked attempts yet.
              </p>
            ) : (
              <div className="mt-4 space-y-2">
                {leaderboard.slice(0, 10).map((entry) => (
                  <div
                    key={`${entry.rank}-${entry.participantName}-${entry.submittedAt}`}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50/75 px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold ${
                          entry.rank === 1
                            ? "bg-amber-100 text-amber-800"
                            : entry.rank === 2
                              ? "bg-slate-200 text-slate-700"
                              : entry.rank === 3
                                ? "bg-orange-100 text-orange-800"
                                : "bg-white text-slate-500"
                        }`}
                      >
                        {entry.rank}
                      </span>
                      <span className="truncate text-xs font-semibold text-slate-800">
                        {entry.participantName}
                      </span>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-xs font-extrabold text-[#2B59FF]">
                        {entry.scorePercent}%
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {formatSeconds(entry.timeSpentSeconds)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
