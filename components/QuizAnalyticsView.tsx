"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Clock,
  Loader2,
  Lock,
  Trophy,
  Users,
} from "lucide-react";
import { useQuizCraft } from "@/context/QuizCraftContext";
import {
  fetchQuizAnalyticsRpc,
  fetchQuizLeaderboardRpc,
} from "@/lib/quiz-service";
import { SUBJECT_STYLES } from "@/lib/subjects";
import { LeaderboardEntry, QuizAnalyticsRow } from "@/lib/types";

function formatSeconds(totalSeconds: number) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}m ${String(secs).padStart(2, "0")}s`;
}

export function QuizAnalyticsView() {
  const params = useParams<{ id: string }>();
  const { quizzes, currentUser, isReady } = useQuizCraft();

  const quiz = useMemo(
    () => quizzes.find((q) => q.id === params.id),
    [quizzes, params.id]
  );

  const [rows, setRows] = useState<QuizAnalyticsRow[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!quiz || !currentUser) return;

    fetchQuizAnalyticsRpc(quiz.id).then((res) => {
      if (!active) return;
      if (res.error) {
        setErrorMsg(res.error);
      } else {
        setRows(res.rows);
      }
      setLoading(false);
    });

    fetchQuizLeaderboardRpc(quiz.id).then((lb) => {
      if (active) setLeaderboard(lb);
    });

    return () => {
      active = false;
    };
  }, [quiz, currentUser]);

  if (!isReady) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="rounded-3xl p-8 text-center qc-card">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#2B59FF]" />
          <p className="mt-2 text-sm text-slate-500">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (!currentUser || !quiz || quiz.creator.id !== currentUser.id) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 text-center">
        <div className="rounded-3xl p-8 qc-card">
          <Lock className="mx-auto h-9 w-9 text-amber-500" />
          <h1 className="mt-3 text-lg font-bold text-slate-900">
            Creator-Only Quiz Analytics
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Only the creator of a quiz can view participant results and
            completion analytics.
          </p>
          <Link
            href="/account"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  const subjectStyle = SUBJECT_STYLES[quiz.subject];
  const avgScore =
    rows.length > 0
      ? Math.round(rows.reduce((acc, r) => acc + r.scorePercent, 0) / rows.length)
      : null;
  const highestScore =
    rows.length > 0 ? Math.max(...rows.map((r) => r.scorePercent)) : null;
  const fastestTime =
    rows.length > 0
      ? Math.min(...rows.map((r) => r.timeSpentSeconds))
      : null;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6 qc-enter">
      <Link
        href="/account"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition-colors hover:text-[#2B59FF]"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Back to Dashboard</span>
      </Link>

      {/* Header */}
      <div className="rounded-[28px] p-6 sm:p-8 qc-card qc-glow-soft">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold ${subjectStyle.badgeBg} ${subjectStyle.badgeText} ${subjectStyle.badgeBorder}`}
              >
                {quiz.subject}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-3 py-0.5 text-xs font-semibold text-[#2B59FF]">
                <BarChart3 className="h-3.5 w-3.5" />
                <span>Creator Analytics</span>
              </span>
            </div>
            <h1 className="font-display mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {quiz.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Participant results, submission times, and leaderboard standings.
            </p>
          </div>

          <Link
            href={`/create?edit=${quiz.id}`}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-blue-200 hover:text-[#2B59FF]"
          >
            Edit Quiz
          </Link>
        </div>

        {/* Summary Tiles */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-6 sm:grid-cols-4">
          <div className="rounded-2xl bg-slate-50/85 p-4">
            <p className="text-xs font-semibold text-slate-500">
              Total Participants
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {rows.length}
            </p>
          </div>
          <div className="rounded-2xl bg-blue-50/75 p-4">
            <p className="text-xs font-semibold text-[#2B59FF]">
              Average Score
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#2B59FF]">
              {avgScore !== null ? `${avgScore}%` : "—"}
            </p>
          </div>
          <div className="rounded-2xl bg-emerald-50/75 p-4">
            <p className="text-xs font-semibold text-emerald-700">
              Highest Score
            </p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-700">
              {highestScore !== null ? `${highestScore}%` : "—"}
            </p>
          </div>
          <div className="rounded-2xl bg-amber-50/80 p-4">
            <p className="text-xs font-semibold text-amber-800">
              Fastest Completion
            </p>
            <p className="mt-1 text-2xl font-extrabold text-amber-700">
              {fastestTime !== null ? formatSeconds(fastestTime) : "—"}
            </p>
          </div>
        </div>
      </div>

      {errorMsg && (
        <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {/* Participant Results Table + Leaderboard */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <div className="rounded-[28px] p-6 qc-card lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-[#2B59FF]" />
              <h2 className="text-base font-bold text-slate-900">
                Participant Results Table
              </h2>
            </div>
            <span className="text-xs font-semibold text-slate-500">
              {rows.length} submitted
            </span>
          </div>

          {loading ? (
            <div className="py-10 text-center">
              <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#2B59FF]" />
            </div>
          ) : rows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
              <p className="text-sm font-semibold text-slate-700">
                No participant submissions yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Once learners attempt and submit this quiz, their scores and
                timestamps will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="pb-3 pr-4">Participant</th>
                    <th className="pb-3 pr-4">Score</th>
                    <th className="pb-3 pr-4">Correct</th>
                    <th className="pb-3 pr-4">Time Taken</th>
                    <th className="pb-3">Submitted</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((row) => (
                    <tr key={row.attemptId} className="hover:bg-slate-50/70">
                      <td className="py-3.5 pr-4">
                        <p className="font-semibold text-slate-900">
                          {row.participantName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {row.participantEmail}
                        </p>
                      </td>
                      <td className="py-3.5 pr-4">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            row.scorePercent >= 80
                              ? "bg-emerald-50 text-emerald-700"
                              : row.scorePercent >= 50
                                ? "bg-blue-50 text-[#2B59FF]"
                                : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {row.scorePercent}%
                        </span>
                      </td>
                      <td className="py-3.5 pr-4 text-xs font-medium text-slate-700">
                        {row.correctCount} / {row.totalQuestions}
                      </td>
                      <td className="py-3.5 pr-4 text-xs font-medium text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-slate-400" />
                          {formatSeconds(row.timeSpentSeconds)}
                        </span>
                      </td>
                      <td className="py-3.5 text-xs text-slate-500">
                        {new Date(row.submittedAt).toLocaleString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Leaderboard card */}
        <aside className="rounded-[28px] p-6 qc-card lg:col-span-4">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-amber-500" />
              <h2 className="text-base font-bold text-slate-900">Leaderboard</h2>
            </div>
            <span className="text-[11px] font-medium text-slate-400">
              Time tie-break
            </span>
          </div>

          {leaderboard.length === 0 ? (
            <p className="text-xs text-slate-500">
              No ranked submissions yet.
            </p>
          ) : (
            <div className="space-y-2.5">
              {leaderboard.slice(0, 10).map((entry) => (
                <div
                  key={`${entry.rank}-${entry.participantName}-${entry.submittedAt}`}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50/75 px-3 py-2.5"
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
