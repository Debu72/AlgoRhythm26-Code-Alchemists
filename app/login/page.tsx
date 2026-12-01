"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  User,
} from "lucide-react";
import {
  DEMO_EMAIL,
  DEMO_PASSWORD,
  useQuizCraft,
} from "@/context/QuizCraftContext";
import { AVATAR_COLORS } from "@/lib/subjects";

export default function LoginPage() {
  const router = useRouter();
  const {
    currentUser,
    signInWithPassword,
    signUpWithPassword,
    signInWithDemoAccount,
  } = useQuizCraft();

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Student");
  const [bio, setBio] = useState("");
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[0]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setErrorMsg("Please enter both your email address and password.");
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);

    // If user typed demo credentials directly, use smart demo flow too
    if (
      email.trim().toLowerCase() === DEMO_EMAIL &&
      password === DEMO_PASSWORD
    ) {
      const demoRes = await signInWithDemoAccount();
      setBusy(false);
      if (!demoRes.ok) {
        setErrorMsg(demoRes.message ?? "Could not sign in.");
        return;
      }
      router.push("/account");
      return;
    }

    const res = await signInWithPassword(email, password);
    setBusy(false);

    if (!res.ok) {
      setErrorMsg(res.message ?? "Invalid email or password.");
      return;
    }
    router.push("/account");
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || password.length < 6) {
      setErrorMsg(
        "Please fill in your name, email, and a password of at least 6 characters."
      );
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
      setErrorMsg(res.message ?? "Unable to create your account.");
      return;
    }
    if (res.needsEmailConfirmation) {
      setInfoMsg(res.message ?? "Check your inbox to confirm your email.");
      return;
    }
    router.push("/account");
  };

  const handleFillDemo = () => {
    setMode("signin");
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setErrorMsg(null);
    setInfoMsg(null);
  };

  const handleQuickDemoSignIn = async () => {
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);
    const res = await signInWithDemoAccount();
    setBusy(false);
    if (!res.ok) {
      setErrorMsg(res.message ?? "Could not sign in with demo account.");
      return;
    }
    router.push("/account");
  };

  if (currentUser) {
    return (
      <div className="mx-auto max-w-lg px-4 py-14 sm:px-6 qc-enter">
        <div className="rounded-[28px] p-8 text-center qc-card qc-glow-soft">
          <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Signed In</span>
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Welcome, {currentUser.name}!
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            You are signed in as {currentUser.email}.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/account"
              className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2147D6]"
            >
              <span>Go to Dashboard</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/"
              className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Browse Quizzes
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="grid items-stretch gap-6 lg:grid-cols-12">
        {/* Left Educational Welcome & Demo Card */}
        <div className="flex flex-col justify-between rounded-[28px] p-7 qc-card lg:col-span-5">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50/80 px-3 py-1 text-xs font-semibold text-[#2B59FF]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>QuizCraft Study Hall</span>
            </div>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Learn, create, and grow together.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
              Sign in or create an account to build your own multiple-choice
              quizzes, track your scores, and climb quiz leaderboards.
            </p>
          </div>

          {/* Demo Account Highlight Box */}
          <div className="mt-8 rounded-2xl border border-blue-200/80 bg-gradient-to-br from-blue-50/85 via-white to-amber-50/50 p-4">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#2B59FF]">
              <KeyRound className="h-4 w-4" />
              <span>Demo Student Account</span>
            </div>
            <div className="mt-2.5 space-y-1 text-xs text-slate-700">
              <p>
                Email:{" "}
                <code className="rounded bg-white px-1.5 py-0.5 font-semibold text-slate-900">
                  {DEMO_EMAIL}
                </code>
              </p>
              <p>
                Password:{" "}
                <code className="rounded bg-white px-1.5 py-0.5 font-semibold text-slate-900">
                  {DEMO_PASSWORD}
                </code>
              </p>
            </div>
            <div className="mt-3.5 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={handleQuickDemoSignIn}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#2B59FF] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs hover:bg-[#2147D6] cursor-pointer"
              >
                <span>Instant Demo Sign In</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleFillDemo}
                className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Fill Credentials
              </button>
            </div>
          </div>
        </div>

        {/* Right Auth Form Card */}
        <div className="rounded-[28px] p-6 sm:p-8 qc-card qc-glow-soft lg:col-span-7">
          <div className="mb-6 grid grid-cols-2 rounded-2xl bg-slate-100/90 p-1">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`rounded-xl py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                mode === "signin"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("signup");
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`rounded-xl py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                mode === "signup"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Create Account
            </button>
          </div>

          {errorMsg && (
            <div className="mb-4 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="mb-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
              {infoMsg}
            </div>
          )}

          {mode === "signin" ? (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="johndoe@example.com"
                    className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/12"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/12"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#2B59FF] px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(43,89,255,0.55)] transition-all hover:bg-[#2147D6] disabled:opacity-60 cursor-pointer"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <span>Sign In to Dashboard</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSignUp} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Full Name
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Aarav Mehta"
                    className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/12"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@school.edu"
                    className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/12"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/12"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    I am a...
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2B59FF]"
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
                  <div className="flex h-[42px] items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3">
                    {AVATAR_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        onClick={() => setAvatarColor(color)}
                        aria-label={`Select color ${color}`}
                        className={`flex h-6 w-6 items-center justify-center rounded-full ${color} text-white transition-transform hover:scale-110 cursor-pointer`}
                      >
                        {avatarColor === color && <Check className="h-3.5 w-3.5" />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Favorite Subjects{" "}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  type="text"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="e.g., Physics, World History, Coding"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-[#2B59FF]"
                />
              </div>

              <button
                type="submit"
                disabled={busy}
                className="mt-1 flex w-full items-center justify-center gap-2 rounded-full bg-[#2B59FF] px-5 py-3 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(43,89,255,0.55)] transition-all hover:bg-[#2147D6] disabled:opacity-60 cursor-pointer"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <>
                    <span>Create My Account</span>
                    <ArrowRight className="h-4 w-4" />
                  </>
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
