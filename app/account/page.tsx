"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart3,
  Bookmark,
  Camera,
  Check,
  Clock,
  Edit3,
  Eye,
  FileText,
  History,
  Loader2,
  LogIn,
  LogOut,
  PenLine,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  UserPlus,
} from "lucide-react";
import { useQuizCraft } from "@/context/QuizCraftContext";
import { AVATAR_COLORS, SUBJECT_STYLES } from "@/lib/subjects";
import { UserAvatar } from "@/components/UserAvatar";
import { QuizCard } from "@/components/QuizCard";

export default function AccountPage() {
  const {
    currentUser,
    quizzes,
    attempts,
    savedQuizIds,
    studyStreak,
    isReady,
    signOut,
    updateProfile,
    uploadAvatar,
    deleteQuiz,
    toggleQuizStatus,
    openInterestsModal,
  } = useQuizCraft();

  const [activeTab, setActiveTab] = useState<
    "my-quizzes" | "history" | "saved"
  >("my-quizzes");
  const [editingProfile, setEditingProfile] = useState(false);
  const [editName, setEditName] = useState("");
  const [editRole, setEditRole] = useState("");
  const [editBio, setEditBio] = useState("");
  const [editColor, setEditColor] = useState(AVATAR_COLORS[0]);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const myQuizzes = useMemo(() => {
    if (!currentUser) return [];
    return quizzes.filter((q) => q.creator.id === currentUser.id);
  }, [quizzes, currentUser]);

  const myAttempts = useMemo(() => {
    if (!currentUser) return [];
    return attempts.filter((a) => a.userId === currentUser.id);
  }, [attempts, currentUser]);

  const savedQuizzes = useMemo(() => {
    return quizzes.filter(
      (q) => savedQuizIds.includes(q.id) && q.status === "published"
    );
  }, [quizzes, savedQuizIds]);

  const avgScore = useMemo(() => {
    if (myAttempts.length === 0) return null;
    const sum = myAttempts.reduce((acc, item) => acc + item.scorePercent, 0);
    return Math.round(sum / myAttempts.length);
  }, [myAttempts]);

  const totalCommunityAttemptsOnMine = useMemo(() => {
    return myQuizzes.reduce((acc, q) => acc + q.attemptsCount, 0);
  }, [myQuizzes]);

  const bestScoreByQuiz = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of myAttempts) {
      const prev = map.get(a.quizId);
      if (prev === undefined || a.scorePercent > prev) {
        map.set(a.quizId, a.scorePercent);
      }
    }
    return map;
  }, [myAttempts]);

  const startEditingProfile = () => {
    if (!currentUser) return;
    setEditName(currentUser.name);
    setEditRole(currentUser.role);
    setEditBio(currentUser.bio);
    setEditColor(currentUser.avatarColor);
    setProfileNotice(null);
    setEditingProfile(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    const res = await updateProfile({
      name: editName.trim(),
      role: editRole.trim() || "Student",
      bio: editBio.trim(),
      avatarColor: editColor,
    });
    if (!res.ok) {
      setProfileNotice(res.message ?? "Could not save profile changes.");
      return;
    }
    setProfileNotice(null);
    setEditingProfile(false);
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setProfileNotice(null);
    const res = await uploadAvatar(file);
    setUploadingAvatar(false);
    if (!res.url) {
      setProfileNotice(res.message ?? "Could not upload profile picture.");
    } else {
      setProfileNotice("Profile picture updated!");
    }
  };

  if (!isReady) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14 text-center">
        <div className="rounded-3xl p-8 qc-card">
          <p className="text-sm font-medium text-slate-500">
            Loading your dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6 qc-enter">
        <div className="relative overflow-hidden rounded-[28px] p-8 text-center qc-card qc-glow-soft">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 left-1/2 h-40 w-64 -translate-x-1/2 rounded-full bg-blue-100/75 blur-2xl"
          />
          <div className="relative">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-[#2B59FF]">
              <UserPlus className="h-7 w-7" />
            </div>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900">
              Sign in to open your Dashboard
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
              Keep all your quiz scores, review past answers, view participant
              analytics on quizzes you create, and save quizzes for later.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-6 py-2.5 text-sm font-semibold text-white shadow-[0_10px_22px_-8px_rgba(43,89,255,0.55)] hover:bg-[#2147D6]"
              >
                <LogIn className="h-4 w-4" />
                <span>Sign In or Create Account</span>
              </Link>
              <Link
                href="/"
                className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Explore Quizzes
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16 pt-8 sm:px-6">
      {/* Profile Header Card */}
      <section className="relative overflow-hidden rounded-[28px] p-6 sm:p-8 qc-card qc-glow-soft">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-48 w-56 rounded-full bg-blue-100/65 blur-3xl"
        />

        {!editingProfile ? (
          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <UserAvatar
                name={currentUser.name}
                avatarColor={currentUser.avatarColor}
                avatarUrl={currentUser.avatarUrl}
                sizeClass="h-16 w-16"
                textClass="text-xl"
              />

              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                    {currentUser.name}
                  </h1>
                  <span className="rounded-full border border-blue-200 bg-blue-50 px-3 py-0.5 text-xs font-semibold text-[#2B59FF]">
                    {currentUser.role}
                  </span>
                  {studyStreak.streakDays > 0 && (
                    <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                      {studyStreak.streakDays}-day streak
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs font-medium text-slate-500">
                  {currentUser.email} • Joined {currentUser.joinedAt}
                </p>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
                  {currentUser.bio || "Exploring community quizzes and sharing study sets."}
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  {(currentUser.interests ?? []).map((topic) => (
                    <span
                      key={topic}
                      className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700"
                    >
                      {topic}
                    </span>
                  ))}
                  <button
                    type="button"
                    onClick={openInterestsModal}
                    className="rounded-full border border-blue-200/80 bg-blue-50/70 px-2.5 py-0.5 text-[11px] font-semibold text-[#2B59FF] hover:bg-blue-100/70 cursor-pointer"
                  >
                    {(currentUser.interests ?? []).length > 0
                      ? "Edit Topics"
                      : "+ Pick Topic Interests"}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={startEditingProfile}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:border-blue-200 hover:text-[#2B59FF] cursor-pointer"
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>Edit Profile</span>
              </button>

              <button
                type="button"
                onClick={() => signOut()}
                className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSaveProfile} className="relative space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                Edit Your Profile
              </h2>
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
            </div>

            {profileNotice && (
              <div className="rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-medium text-slate-800">
                {profileNotice}
              </div>
            )}

            {/* Profile Picture Upload Row */}
            <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <UserAvatar
                name={editName || currentUser.name}
                avatarColor={editColor}
                avatarUrl={currentUser.avatarUrl}
                sizeClass="h-14 w-14"
                textClass="text-lg"
              />
              <div>
                <p className="text-xs font-bold text-slate-800">
                  Profile Picture
                </p>
                <p className="text-[11px] text-slate-500">
                  Upload a square photo (PNG or JPG).
                </p>
                <label className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-300 hover:text-[#2B59FF] cursor-pointer">
                  {uploadingAvatar ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Camera className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {uploadingAvatar ? "Uploading..." : "Upload Photo"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingAvatar}
                    onChange={handleAvatarUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Display Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2B59FF]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Email Address{" "}
                  <span className="font-normal text-slate-400">
                    (cannot be changed)
                  </span>
                </label>
                <input
                  type="email"
                  value={currentUser.email}
                  disabled
                  readOnly
                  className="w-full cursor-not-allowed rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2 text-sm text-slate-500 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Role or Grade
                </label>
                <input
                  type="text"
                  value={editRole}
                  onChange={(e) => setEditRole(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2B59FF]"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Fallback Badge Color
                </label>
                <div className="flex h-[38px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3">
                  {AVATAR_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setEditColor(color)}
                      className={`flex h-6 w-6 items-center justify-center rounded-full ${color} text-white cursor-pointer`}
                    >
                      {editColor === color && <Check className="h-3.5 w-3.5" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Short Study Bio
              </label>
              <input
                type="text"
                value={editBio}
                onChange={(e) => setEditBio(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2B59FF]"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="submit"
                className="rounded-full bg-[#2B59FF] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2147D6] cursor-pointer"
              >
                Save Profile
              </button>
            </div>
          </form>
        )}

        {/* 4 Summary Tiles */}
        <div className="relative mt-6 grid grid-cols-2 gap-3 border-t border-slate-100 pt-6 sm:grid-cols-4">
          <div className="rounded-2xl bg-slate-50/85 p-4">
            <p className="text-xs font-semibold text-slate-500">
              Quizzes Taken
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {myAttempts.length}
            </p>
          </div>
          <div className="rounded-2xl bg-emerald-50/75 p-4">
            <p className="text-xs font-semibold text-emerald-700">
              Average Score
            </p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-700">
              {avgScore !== null ? `${avgScore}%` : "—"}
            </p>
          </div>
          <div className="rounded-2xl bg-blue-50/75 p-4">
            <p className="text-xs font-semibold text-[#2B59FF]">
              Quizzes Created
            </p>
            <p className="mt-1 text-2xl font-extrabold text-[#2B59FF]">
              {myQuizzes.length}
            </p>
          </div>
          <div className="rounded-2xl bg-amber-50/80 p-4">
            <p className="text-xs font-semibold text-amber-800">
              Learners Reached
            </p>
            <p className="mt-1 text-2xl font-extrabold text-amber-700">
              {totalCommunityAttemptsOnMine}
            </p>
          </div>
        </div>
      </section>

      {/* Tabs Navigation */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex flex-wrap gap-1.5 rounded-full p-1.5 qc-glass-pill">
          <button
            type="button"
            onClick={() => setActiveTab("my-quizzes")}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer sm:text-sm ${
              activeTab === "my-quizzes"
                ? "bg-[#2B59FF] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileText className="h-4 w-4" />
            <span>My Quizzes ({myQuizzes.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer sm:text-sm ${
              activeTab === "history"
                ? "bg-[#2B59FF] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <History className="h-4 w-4" />
            <span>Attempt History ({myAttempts.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("saved")}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all cursor-pointer sm:text-sm ${
              activeTab === "saved"
                ? "bg-[#2B59FF] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Bookmark className="h-4 w-4" />
            <span>Saved ({savedQuizzes.length})</span>
          </button>
        </div>

        <Link
          href="/create"
          className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white transition-all hover:bg-[#2B59FF] sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          <span>Create New Quiz</span>
        </Link>
      </div>

      {/* TAB 1: MY QUIZZES */}
      {activeTab === "my-quizzes" && (
        <section className="mt-6 qc-enter">
          {myQuizzes.length === 0 ? (
            <div className="rounded-3xl p-10 text-center qc-card">
              <Sparkles className="mx-auto h-9 w-9 text-[#2B59FF]" />
              <h2 className="mt-3 text-lg font-bold text-slate-900">
                You haven&apos;t created a quiz yet
              </h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                Turn your study notes into a quick multiple-choice quiz for
                classmates and see how everyone scores.
              </p>
              <Link
                href="/create"
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2147D6]"
              >
                <PenLine className="h-4 w-4" />
                <span>Build Your First Quiz</span>
              </Link>
            </div>
          ) : (
            <div className="space-y-4">
              {myQuizzes.map((quiz) => {
                const subStyle = SUBJECT_STYLES[quiz.subject];
                const isPublished = quiz.status === "published";

                return (
                  <div
                    key={quiz.id}
                    className="flex flex-col justify-between gap-4 rounded-3xl p-5 sm:flex-row sm:items-center qc-card"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${subStyle.badgeBg} ${subStyle.badgeText} ${subStyle.badgeBorder}`}
                        >
                          {quiz.subject}
                        </span>
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            isPublished
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-800"
                          }`}
                        >
                          {isPublished ? "Published" : "Draft"}
                        </span>
                        <span className="text-xs text-slate-400">
                          {quiz.questions.length} questions •{" "}
                          {quiz.attemptsCount} community attempts
                        </span>
                      </div>

                      <h3 className="mt-2 text-lg font-bold text-slate-900">
                        {quiz.title}
                      </h3>
                      <p className="mt-0.5 line-clamp-1 text-sm text-slate-500">
                        {quiz.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Link
                        href={`/analytics/${quiz.id}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50/70 px-3.5 py-1.5 text-xs font-semibold text-[#2B59FF] hover:bg-blue-100/70"
                      >
                        <BarChart3 className="h-3.5 w-3.5" />
                        <span>Analytics</span>
                      </Link>

                      <Link
                        href={`/create?edit=${quiz.id}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-200 hover:text-[#2B59FF]"
                      >
                        <PenLine className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </Link>

                      <button
                        type="button"
                        onClick={() => toggleQuizStatus(quiz.id)}
                        className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        {isPublished ? "Move to Draft" : "Publish"}
                      </button>

                      {isPublished && (
                        <Link
                          href={`/quiz/${quiz.id}`}
                          className="inline-flex items-center gap-1 rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2B59FF]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Open</span>
                        </Link>
                      )}

                      {confirmDeleteId === quiz.id ? (
                        <div className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1">
                          <button
                            type="button"
                            onClick={async () => {
                              await deleteQuiz(quiz.id);
                              setConfirmDeleteId(null);
                            }}
                            className="text-xs font-bold text-rose-700 hover:underline cursor-pointer"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(quiz.id)}
                          aria-label={`Delete ${quiz.title}`}
                          className="rounded-full p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 2: ATTEMPT HISTORY */}
      {activeTab === "history" && (
        <section className="mt-6 qc-enter">
          {myAttempts.length === 0 ? (
            <div className="rounded-3xl p-10 text-center qc-card">
              <Award className="mx-auto h-9 w-9 text-slate-400" />
              <h2 className="mt-3 text-lg font-bold text-slate-900">
                No completed quizzes yet
              </h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                Once you finish any quiz, your score and full answer review will
                be saved right here.
              </p>
              <Link
                href="/"
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2147D6]"
              >
                <span>Explore Quizzes</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="space-y-3.5">
              {myAttempts.map((att) => {
                const subStyle = SUBJECT_STYLES[att.subject];
                const mins = Math.floor(att.timeSpentSeconds / 60);
                const secs = att.timeSpentSeconds % 60;
                const formattedDate = new Date(
                  att.completedAt
                ).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                });

                return (
                  <div
                    key={att.id}
                    className="flex flex-col justify-between gap-4 rounded-3xl p-5 sm:flex-row sm:items-center qc-card"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${subStyle.badgeBg} ${subStyle.badgeText} ${subStyle.badgeBorder}`}
                        >
                          {att.subject}
                        </span>
                        <span className="text-xs text-slate-400">
                          {formattedDate}
                        </span>
                      </div>

                      <h3 className="mt-1.5 text-base font-bold text-slate-900">
                        {att.quizTitle}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                        <span>
                          {att.correctCount} of {att.totalQuestions} correct
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {mins}m {secs}s
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <span
                        className={`rounded-full px-3.5 py-1 text-sm font-extrabold ${
                          att.scorePercent >= 80
                            ? "bg-emerald-50 text-emerald-700"
                            : att.scorePercent >= 50
                              ? "bg-blue-50 text-[#2B59FF]"
                              : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {att.scorePercent}%
                      </span>

                      <Link
                        href={`/quiz/${att.quizId}?attempt=${att.id}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-blue-200 hover:text-[#2B59FF]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Review Answers</span>
                      </Link>

                      <Link
                        href={`/quiz/${att.quizId}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2B59FF]"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>Retake</span>
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: SAVED QUIZZES */}
      {activeTab === "saved" && (
        <section className="mt-6 qc-enter">
          {savedQuizzes.length === 0 ? (
            <div className="rounded-3xl p-10 text-center qc-card">
              <Bookmark className="mx-auto h-9 w-9 text-slate-400" />
              <h2 className="mt-3 text-lg font-bold text-slate-900">
                No saved quizzes yet
              </h2>
              <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">
                Tap the bookmark icon on any quiz card while browsing to save it
                for later study.
              </p>
              <Link
                href="/"
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2147D6]"
              >
                <span>Browse Library</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {savedQuizzes.map((quiz) => (
                <QuizCard
                  key={quiz.id}
                  quiz={quiz}
                  bestScore={bestScoreByQuiz.get(quiz.id) ?? null}
                />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
