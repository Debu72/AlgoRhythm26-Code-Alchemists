"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CalendarCheck2,
  CheckCircle2,
  Compass,
  Flame,
  Loader2,
  PenLine,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trophy,
} from "lucide-react";
import { useQuizCraft } from "@/context/QuizCraftContext";
import { SUBJECT_LIST } from "@/lib/subjects";
import { DifficultyLevel, SubjectCategory } from "@/lib/types";
import { QuizCard } from "@/components/QuizCard";

interface RecommendationItem {
  quizId: string;
  reason: string;
}

export function HomeExplorer() {
  const searchParams = useSearchParams();
  const isForYouFeed = searchParams.get("feed") === "for-you";

  const {
    quizzes,
    currentUser,
    attempts,
    savedQuizIds,
    studyStreak,
    isReady,
    dbNotice,
    openInterestsModal,
  } = useQuizCraft();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSubject, setSelectedSubject] = useState<
    SubjectCategory | "All"
  >("All");
  const [selectedDifficulty, setSelectedDifficulty] = useState<
    DifficultyLevel | "All"
  >("All");
  const [sortBy, setSortBy] = useState<"popular" | "newest" | "quickest">(
    "popular"
  );

  const [recommendations, setRecommendations] = useState<RecommendationItem[]>(
    []
  );
  const [loadingRecs, setLoadingRecs] = useState(false);

  const publishedQuizzes = useMemo(
    () => quizzes.filter((q) => q.status === "published"),
    [quizzes]
  );

  const bestScoreByQuiz = useMemo(() => {
    const map = new Map<string, number>();
    if (!currentUser) return map;
    for (const attempt of attempts) {
      if (attempt.userId !== currentUser.id) continue;
      const existing = map.get(attempt.quizId);
      if (existing === undefined || attempt.scorePercent > existing) {
        map.set(attempt.quizId, attempt.scorePercent);
      }
    }
    return map;
  }, [attempts, currentUser]);

  const userAttempts = useMemo(() => {
    if (!currentUser) return [];
    return attempts.filter((a) => a.userId === currentUser.id);
  }, [attempts, currentUser]);

  const userAvgScore = useMemo(() => {
    if (userAttempts.length === 0) return null;
    const total = userAttempts.reduce((acc, a) => acc + a.scorePercent, 0);
    return Math.round(total / userAttempts.length);
  }, [userAttempts]);

  const [dayIndex] = useState(() => Math.floor(Date.now() / 86_400_000));

  // Deterministic Daily Challenge pick based on calendar day
  const dailyChallengeQuiz = useMemo(() => {
    if (publishedQuizzes.length === 0) return null;
    return publishedQuizzes[dayIndex % publishedQuizzes.length];
  }, [publishedQuizzes, dayIndex]);

  const interestsKey = (currentUser?.interests ?? []).join("|");

  // Fetch tailored recommendations whenever on For You or user interests change
  useEffect(() => {
    let active = true;
    if (!isReady || publishedQuizzes.length === 0) return;

    const userInterests = currentUser?.interests ?? [];
    const attemptedSubjects = Array.from(
      new Set(attempts.map((a) => a.subject))
    );

    // Only call API when on For You feed or user has interests
    if (!isForYouFeed && userInterests.length === 0) return;

    const payload = {
      interests: userInterests,
      attemptedSubjects,
      quizzes: publishedQuizzes.map((q) => ({
        id: q.id,
        title: q.title,
        subject: q.subject,
        difficulty: q.difficulty,
        description: q.description,
        estimatedMinutes: q.estimatedMinutes,
      })),
    };

    const run = async () => {
      setLoadingRecs(true);
      try {
        const res = await fetch("/api/ai/recommend", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) return;
        const json = (await res.json()) as {
          recommendations?: RecommendationItem[];
        };
        if (active && Array.isArray(json.recommendations)) {
          setRecommendations(json.recommendations);
        }
      } catch {
        // Ignore network glitches gracefully
      } finally {
        if (active) setLoadingRecs(false);
      }
    };

    run();
    return () => {
      active = false;
    };
  }, [isReady, isForYouFeed, interestsKey, publishedQuizzes, currentUser?.interests, attempts]);

  const recommendedEntries = useMemo(() => {
    return recommendations
      .map((rec) => {
        const quiz = publishedQuizzes.find((q) => q.id === rec.quizId);
        return quiz ? { quiz, reason: rec.reason } : null;
      })
      .filter((x): x is { quiz: (typeof publishedQuizzes)[number]; reason: string } => x !== null);
  }, [recommendations, publishedQuizzes]);

  const filteredQuizzes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = publishedQuizzes.filter((quiz) => {
      if (selectedSubject !== "All" && quiz.subject !== selectedSubject) {
        return false;
      }
      if (
        selectedDifficulty !== "All" &&
        quiz.difficulty !== selectedDifficulty
      ) {
        return false;
      }
      if (!query) return true;
      return (
        quiz.title.toLowerCase().includes(query) ||
        quiz.description.toLowerCase().includes(query) ||
        quiz.subject.toLowerCase().includes(query) ||
        quiz.creator.name.toLowerCase().includes(query)
      );
    });

    if (sortBy === "popular") {
      return [...list].sort((a, b) => b.attemptsCount - a.attemptsCount);
    }
    if (sortBy === "quickest") {
      return [...list].sort((a, b) => a.estimatedMinutes - b.estimatedMinutes);
    }
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [
    publishedQuizzes,
    searchQuery,
    selectedSubject,
    selectedDifficulty,
    sortBy,
  ]);

  const firstName = currentUser?.name.split(" ")[0];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-8 pt-6 sm:px-6 sm:pt-8">
      {/* Daily Habit & Community Welcome Header */}
      <section className="relative overflow-hidden rounded-[28px] border border-slate-200/85 bg-white/80 p-5 shadow-[0_12px_40px_-18px_rgba(43,89,255,0.14)] backdrop-blur-md sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-12 -top-16 h-52 w-52 rounded-full bg-blue-100/75 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 right-12 h-48 w-64 rounded-full bg-amber-100/65 blur-3xl"
        />

        <div className="relative grid items-center gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50/80 px-3 py-1 text-xs font-semibold text-[#2B59FF]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{isForYouFeed ? "Picked For You" : "Community Study Hub"}</span>
              </span>

              {currentUser && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/80 bg-amber-50/80 px-3 py-1 text-xs font-semibold text-amber-800">
                  <Flame className="h-3.5 w-3.5 text-amber-500" />
                  <span>
                    {studyStreak.streakDays > 0
                      ? `${studyStreak.streakDays}-day streak`
                      : "Start your streak today"}
                  </span>
                </span>
              )}
            </div>

            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              {isForYouFeed
                ? firstName
                  ? `Today's picks for you, ${firstName}`
                  : "Personalized daily study picks"
                : firstName
                  ? `Welcome back, ${firstName}. Ready for a quick quiz?`
                  : "Learn together, one thoughtful quiz at a time."}
            </h1>

            <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              {isForYouFeed
                ? "Community quizzes matched to your favorite topics so building a daily 5-minute study habit feels effortless."
                : "Attempt multiple-choice quizzes shared by classmates and mentors for instant evaluation and clear explanations."}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:gap-3">
              {dailyChallengeQuiz && (
                <Link
                  href={`/quiz/${dailyChallengeQuiz.id}`}
                  className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-xs font-semibold text-white shadow-[0_10px_24px_-8px_rgba(43,89,255,0.55)] transition-all hover:bg-[#2147D6] sm:text-sm"
                >
                  <CalendarCheck2 className="h-4 w-4" />
                  <span>Today&apos;s Quick Quiz</span>
                </Link>
              )}

              <Link
                href="/create"
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/90 px-4 py-2.5 text-xs font-semibold text-slate-800 shadow-xs transition-all hover:border-blue-200 hover:text-[#2B59FF] sm:px-5 sm:text-sm"
              >
                <PenLine className="h-4 w-4" />
                <span>Create a Quiz</span>
              </Link>

              {currentUser && (
                <button
                  type="button"
                  onClick={openInterestsModal}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white/75 px-3.5 py-2 text-xs font-semibold text-slate-600 hover:border-blue-200 hover:text-[#2B59FF] cursor-pointer"
                >
                  <Compass className="h-3.5 w-3.5" />
                  <span>
                    {(currentUser.interests ?? []).length > 0
                      ? "Edit Topics"
                      : "Pick Topics"}
                  </span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-3 lg:col-span-5">
            {currentUser ? (
              <div className="rounded-2xl border border-slate-200/80 bg-white/90 p-4 shadow-xs">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Daily Study Pulse
                  </span>
                  <Link
                    href="/account"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2B59FF] hover:underline"
                  >
                    <span>Dashboard</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-slate-50/90 px-2 py-2.5">
                    <p className="text-base font-bold text-slate-900 sm:text-lg">
                      {studyStreak.completedTodayCount > 0 ? "Done" : "0 / 1"}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500">
                      Today&apos;s Goal
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-50/75 px-2 py-2.5">
                    <p className="text-base font-bold text-emerald-700 sm:text-lg">
                      {userAvgScore !== null ? `${userAvgScore}%` : "—"}
                    </p>
                    <p className="text-[11px] font-medium text-emerald-700/80">
                      Avg Score
                    </p>
                  </div>
                  <div className="rounded-xl bg-amber-50/80 px-2 py-2.5">
                    <p className="text-base font-bold text-amber-700 sm:text-lg">
                      {savedQuizIds.length}
                    </p>
                    <p className="text-[11px] font-medium text-amber-800/80">
                      Saved
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-blue-200/70 bg-blue-50/60 p-4">
                <p className="text-sm font-bold text-slate-900">
                  Build your daily streak
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Sign in, pick topics you love, and get tailored quizzes ready
                  for a quick daily check-in.
                </p>
                <Link
                  href="/login"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#2B59FF] hover:underline"
                >
                  <span>Sign In or Create Account</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}

            {dailyChallengeQuiz && (
              <Link
                href={`/quiz/${dailyChallengeQuiz.id}`}
                className="group block rounded-2xl border border-blue-200/70 bg-gradient-to-br from-blue-50/80 via-white/90 to-amber-50/50 p-4 transition-all hover:border-blue-300 hover:shadow-[0_12px_28px_-12px_rgba(43,89,255,0.24)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2B59FF]">
                    <Trophy className="h-3.5 w-3.5 text-amber-500" />
                    <span>Daily Spotlight</span>
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {dailyChallengeQuiz.questions.length} Qs • ~
                    {dailyChallengeQuiz.estimatedMinutes} min
                  </span>
                </div>
                <p className="font-display mt-1.5 text-base font-bold text-slate-900 group-hover:text-[#2B59FF] transition-colors">
                  {dailyChallengeQuiz.title}
                </p>
                <p className="mt-0.5 line-clamp-1 text-xs text-slate-600">
                  By {dailyChallengeQuiz.creator.name} •{" "}
                  {dailyChallengeQuiz.attemptsCount} attempts
                </p>
              </Link>
            )}
          </div>
        </div>
      </section>

      {dbNotice && (
        <div className="mt-6 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-xs text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">Could not load community quizzes yet</p>
            <p className="mt-0.5">{dbNotice}</p>
          </div>
        </div>
      )}

      {/* FOR YOU PERSONALIZED SECTION (shown prominently on For You tab, or compact strip when interests set) */}
      {(isForYouFeed || (currentUser && (currentUser.interests ?? []).length > 0)) &&
        publishedQuizzes.length > 0 && (
          <section className="mt-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 px-1">
              <div>
                <h2 className="font-display text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                  Recommended for You
                </h2>
                <p className="text-xs text-slate-500">
                  {(currentUser?.interests ?? []).length > 0
                    ? `Matched to: ${(currentUser?.interests ?? []).join(", ")}`
                    : "Choose your favorite topics to sharpen these suggestions."}
                </p>
              </div>
              {currentUser && (
                <button
                  type="button"
                  onClick={openInterestsModal}
                  className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-200 hover:text-[#2B59FF] cursor-pointer"
                >
                  Update Interests
                </button>
              )}
            </div>

            {loadingRecs ? (
              <div className="rounded-3xl p-8 text-center qc-card">
                <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#2B59FF]" />
                <p className="mt-2 text-xs font-medium text-slate-500">
                  Finding quizzes that match your interests...
                </p>
              </div>
            ) : recommendedEntries.length > 0 ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {recommendedEntries.slice(0, isForYouFeed ? 4 : 3).map(({ quiz, reason }) => (
                  <div key={`rec-${quiz.id}`} className="flex flex-col gap-2">
                    <div className="inline-flex items-center gap-1.5 self-start rounded-full border border-blue-200/80 bg-blue-50/70 px-3 py-1 text-[11px] font-semibold text-[#2B59FF]">
                      <Sparkles className="h-3 w-3 shrink-0" />
                      <span className="line-clamp-1">{reason}</span>
                    </div>
                    <QuizCard
                      quiz={quiz}
                      bestScore={bestScoreByQuiz.get(quiz.id) ?? null}
                    />
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-3xl p-7 text-center qc-card">
                <p className="text-sm font-semibold text-slate-800">
                  Pick a couple of topics to unlock personalized recommendations
                </p>
                <button
                  type="button"
                  onClick={openInterestsModal}
                  className="mt-3 rounded-full bg-[#2B59FF] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  Choose Interests
                </button>
              </div>
            )}
          </section>
        )}

      {/* Search & Subject Filters */}
      <section id="quiz-library" className="mt-9">
        <div className="flex flex-col gap-4 rounded-3xl p-4 qc-glass-pill sm:p-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search quizzes by topic, title, or creator..."
                className="w-full rounded-2xl border border-slate-200/90 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition-all focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/12"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white px-3 py-2 text-xs font-medium text-slate-600">
                <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" />
                <select
                  aria-label="Filter by difficulty level"
                  value={selectedDifficulty}
                  onChange={(e) =>
                    setSelectedDifficulty(
                      e.target.value as DifficultyLevel | "All"
                    )
                  }
                  className="bg-transparent font-semibold text-slate-800 outline-none cursor-pointer"
                >
                  <option value="All">All Levels</option>
                  <option value="Starter">Starter</option>
                  <option value="Intermediate">Intermediate</option>
                  <option value="Challenge">Challenge</option>
                </select>
              </div>

              <div className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200/90 bg-white px-3 py-2 text-xs font-medium text-slate-600">
                <span>Sort:</span>
                <select
                  aria-label="Sort quizzes"
                  value={sortBy}
                  onChange={(e) =>
                    setSortBy(
                      e.target.value as "popular" | "newest" | "quickest"
                    )
                  }
                  className="bg-transparent font-semibold text-slate-800 outline-none cursor-pointer"
                >
                  <option value="popular">Most Popular</option>
                  <option value="newest">Newest First</option>
                  <option value="quickest">Quickest</option>
                </select>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedSubject("All")}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                selectedSubject === "All"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "border border-slate-200/80 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900"
              }`}
            >
              All Subjects
            </button>
            {SUBJECT_LIST.map((subject) => {
              const active = selectedSubject === subject;
              return (
                <button
                  key={subject}
                  type="button"
                  onClick={() => setSelectedSubject(subject)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-[#2B59FF] text-white shadow-[0_6px_16px_-6px_rgba(43,89,255,0.55)]"
                      : "border border-slate-200/80 bg-white text-slate-600 hover:border-blue-200 hover:text-[#2B59FF]"
                  }`}
                >
                  {subject}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 mb-4 flex items-center justify-between px-1">
          <h2 className="font-display text-lg font-bold tracking-tight text-slate-900">
            {selectedSubject === "All"
              ? "Community Quizzes"
              : `${selectedSubject} Quizzes`}
          </h2>
          <span className="text-xs font-semibold text-slate-500">
            {filteredQuizzes.length}{" "}
            {filteredQuizzes.length === 1
              ? "quiz available"
              : "quizzes available"}
          </span>
        </div>

        {!isReady ? (
          <div className="rounded-3xl p-10 text-center qc-card">
            <Loader2 className="mx-auto h-7 w-7 animate-spin text-[#2B59FF]" />
            <p className="mt-2 text-sm font-medium text-slate-500">
              Loading community quizzes...
            </p>
          </div>
        ) : publishedQuizzes.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white/75 p-10 text-center">
            <BookOpen className="mx-auto h-9 w-9 text-[#2B59FF]" />
            <h3 className="mt-3 text-base font-bold text-slate-900">
              The community library is ready for its first quizzes
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
              Be the first member to craft and publish a multiple-choice quiz
              for the study community.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/create"
                className="rounded-full bg-[#2B59FF] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2147D6]"
              >
                Create First Quiz
              </Link>
            </div>
          </div>
        ) : filteredQuizzes.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredQuizzes.map((quiz) => (
              <QuizCard
                key={quiz.id}
                quiz={quiz}
                bestScore={bestScoreByQuiz.get(quiz.id) ?? null}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-10 text-center">
            <BookOpen className="mx-auto h-9 w-9 text-slate-400" />
            <h3 className="mt-3 text-base font-bold text-slate-900">
              No quizzes matched your filter
            </h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
              Try clearing your search or picking another subject—or create a
              brand-new quiz for the community!
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setSelectedSubject("All");
                  setSelectedDifficulty("All");
                }}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Reset Filters
              </button>
              <Link
                href="/create"
                className="rounded-full bg-[#2B59FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2147D6]"
              >
                Create This Quiz
              </Link>
            </div>
          </div>
        )}
      </section>

      {/* Calm 3-Step Community Guide */}
      <section className="mt-12 rounded-3xl border border-slate-200/80 bg-white/75 p-6 backdrop-blur-sm sm:p-7">
        <div className="mb-5 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-base font-bold text-slate-900">
              Made for calm, rewarding practice
            </h2>
            <p className="text-xs text-slate-500">
              Whether you are revising for class or sharing notes with friends.
            </p>
          </div>
          <Link
            href="/create"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2B59FF] hover:underline"
          >
            <span>Share your first quiz</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="group qc-float-1 rounded-2xl p-4 qc-card qc-card-interactive">
            <div className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-sm font-bold text-[#2B59FF] transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
              1
            </div>
            <h3 className="text-sm font-bold text-slate-900 transition-colors group-hover:text-[#2B59FF]">
              Pick a topic you like
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Browse quizzes across science, math, history, and more—each made
              by fellow learners and mentors.
            </p>
          </div>

          <div className="group qc-float-2 rounded-2xl p-4 qc-card qc-card-interactive">
            <div className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-sm font-bold text-amber-700 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-3">
              2
            </div>
            <h3 className="text-sm font-bold text-slate-900 transition-colors group-hover:text-amber-600">
              Answer without pressure
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Switch between one question at a time or full list view, skip
              tricky items, and hide the timer anytime.
            </p>
          </div>

          <div className="group qc-float-3 rounded-2xl p-4 qc-card qc-card-interactive">
            <div className="mb-2.5 flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 transition-colors group-hover:text-emerald-600">
              Get instant results &amp; notes
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              See your score right away along with every correct answer,
              helpful explanations, and the quiz leaderboard.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
