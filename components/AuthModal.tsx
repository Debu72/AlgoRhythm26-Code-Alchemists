"use client";

import React, { useState } from "react";
import Link from "next/link";
import { X, Sparkles, Check, ArrowRight, KeyRound, Loader2 } from "lucide-react";
import {
  DEMO_EMAIL,
  DEMO_PASSWORD,
  useQuizCraft,
} from "@/context/QuizCraftContext";
import { AVATAR_COLORS } from "@/lib/subjects";

export function AuthModal() {
  const {
    authModalOpen,
    authModalReason,
    closeAuthModal,
    signInWithPassword,
    signUpWithPassword,
    signInWithDemoAccount,
  } = useQuizCraft();

  const [tab, setTab] = useState<"signin" | "register">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Student");
  const [bio, setBio] = useState("");
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[0]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!authModalOpen) return null;

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || password.length < 6) {
      setErrorMsg("Enter your name, email, and a password (at least 6 characters).");
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);

    const res = await signUpWithPassword({
      name,
      email,
      password,
      role,
      bio,
      avatarColor,
    });
    setBusy(false);

    if (!res.ok) {
      setErrorMsg(res.message ?? "Could not create account.");
      return;
    }

    if (res.needsEmailConfirmation) {
      setInfoMsg(res.message ?? "Check your email to confirm your account.");
      return;
    }

    setName("");
    setEmail("");
    setPassword("");
    setBio("");
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg("Please enter your email and password.");
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);

    const res = await signInWithPassword(email, password);
    setBusy(false);

    if (!res.ok) {
      setErrorMsg(res.message ?? "Invalid email or password.");
      return;
    }
    setEmail("");
    setPassword("");
  };

  const handleDemoLogin = async () => {
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    const res = await signInWithDemoAccount();
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.message ?? "Could not sign in with demo account.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative max-h-[92vh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200/90 bg-white/95 p-6 shadow-[0_24px_60px_-15px_rgba(23,32,51,0.28)] backdrop-blur-md qc-enter">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 right-0 h-36 w-56 rounded-full bg-blue-100/70 blur-2xl"
        />

        <button
          type="button"
          onClick={closeAuthModal}
          aria-label="Close sign in window"
          className="absolute right-4 top-4 rounded-full p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="relative mb-5">
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50/80 px-3 py-1 text-xs font-semibold text-[#2B59FF]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>QuizCraft Community</span>
          </div>
          <h2
            id="auth-modal-title"
            className="text-xl font-bold tracking-tight text-slate-900"
          >
            {tab === "signin"
              ? "Sign in to QuizCraft"
              : "Create your QuizCraft account"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {authModalReason ??
              "Attempt quizzes, save your scores, and publish quizzes for classmates."}
          </p>
        </div>

        <div className="mb-4 grid grid-cols-2 rounded-2xl bg-slate-100/90 p-1">
          <button
            type="button"
            onClick={() => {
              setTab("signin");
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`rounded-xl py-2 text-sm font-semibold transition-all cursor-pointer ${
              tab === "signin"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("register");
              setErrorMsg(null);
              setInfoMsg(null);
            }}
            className={`rounded-xl py-2 text-sm font-semibold transition-all cursor-pointer ${
              tab === "register"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Sign Up
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
            {infoMsg}
          </div>
        )}

        {tab === "signin" ? (
          <form onSubmit={handleSignIn} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@school.edu"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/15"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/15"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2B59FF] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(43,89,255,0.5)] transition-all hover:bg-[#2147D6] disabled:opacity-60 cursor-pointer"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>

            <div className="rounded-2xl border border-blue-200/80 bg-blue-50/60 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                  <KeyRound className="h-3.5 w-3.5 text-[#2B59FF]" />
                  <span>Demo Account</span>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleDemoLogin}
                  className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#2B59FF] shadow-xs hover:bg-blue-100/70 cursor-pointer"
                >
                  Use Demo Account
                </button>
              </div>
              <p className="mt-1.5 text-xs text-slate-600">
                Email: <span className="font-semibold text-slate-800">{DEMO_EMAIL}</span>
                {" • "}
                Password: <span className="font-semibold text-slate-800">{DEMO_PASSWORD}</span>
              </p>
            </div>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Riya Sharma"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/15"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="riya@school.edu"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/15"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 outline-none focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/15"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  I am a...
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-[#2B59FF]"
                >
                  <option>Student</option>
                  <option>High School Student</option>
                  <option>College Student</option>
                  <option>Teacher / Mentor</option>
                  <option>Lifelong Learner</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Badge Color
                </label>
                <div className="flex h-[38px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3">
                  {AVATAR_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setAvatarColor(color)}
                      aria-label={`Select color ${color}`}
                      className={`flex h-5 w-5 items-center justify-center rounded-full ${color} text-white transition-transform hover:scale-110 cursor-pointer`}
                    >
                      {avatarColor === color && <Check className="h-3 w-3" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={busy}
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-[#2B59FF] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(43,89,255,0.5)] transition-all hover:bg-[#2147D6] disabled:opacity-60 cursor-pointer"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        )}

        <p className="mt-4 text-center text-xs text-slate-400">
          Prefer full-page sign in?{" "}
          <Link
            href="/login"
            onClick={closeAuthModal}
            className="font-semibold text-[#2B59FF] hover:underline"
          >
            Open Login Page
          </Link>
        </p>
      </div>
    </div>
  );
}
