"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  KeyRound,
  Lightbulb,
  Loader2,
  Lock,
  Mail,
  Sparkles,
  Trophy,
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

    const res = await signInWithPassword(email, password);
    setBusy(false);

    if (!res.ok) {
      setErrorMsg(res.message ?? "Invalid email or password.");
      return;
    }
    router.push("/account");
  };

  const handleDemoSignIn = async () => {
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

  const handleFillDemo = () => {
    setMode("signin");
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setErrorMsg(null);
    setInfoMsg(null);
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

  if (currentUser) {
    return (
      <div className="mx-auto max-w-lg px-4 py-14 sm:px-6 qc-enter">
        <div className="rounded-[28px] p-8 text-center qc-card qc-glow-soft">
          <div className="mx-auto mb-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Signed In</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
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
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="grid items-stretch gap-7 lg:grid-cols-12">
        {/* Left: Editorial Welcome + Floating Study Showcase */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-[28px] p-7 qc-card lg:col-span-5">
          {/* Subtle warm desk-lamp & indigo radial backdrop */}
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
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Craft thoughtful multiple-choice quizzes, practice calmly at your
              own pace, and learn from instant answer notes.
            </p>
          </div>

          {/* Floating Glass Artifacts */}
          <div className="relative my-7 space-y-3.5 py-2">
            {/* Floating Card 1 */}
            <div className="qc-float-1 ml-0 mr-6 rounded-2xl p-3.5 qc-glass-pill">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Inside the Living Cell
                    </p>
                    <p className="text-[11px] text-slate-500">
                      5 of 5 answered • Science
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700">
                  100%
                </span>
              </div>
            </div>

            {/* Floating Card 2 */}
            <div className="qc-float-2 ml-6 mr-0 rounded-2xl p-3.5 qc-glass-pill">
              <div className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <Lightbulb className="h-3.5 w-3.5" />
                </span>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                    Instant Study Note
                  </p>
                  <p className="mt-0.5 text-xs leading-snug text-slate-700">
                    Mitochondria turn food molecules into cellular energy.
                  </p>
                </div>
              </div>
            </div>

            {/* Floating Card 3 */}
            <div className="qc-float-3 ml-2 mr-8 rounded-2xl p-3 qc-glass-pill">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-blue-50 text-[#2B59FF]">
                    <Trophy className="h-3.5 w-3.5" />
                  </span>
                  <span className="text-xs font-bold text-slate-900">
                    #1 Maya Lin
                  </span>
                </div>
                <span className="text-[11px] font-semibold text-slate-500">
                  96% • 01m 14s
                </span>
              </div>
            </div>
          </div>

          <p className="relative text-xs text-slate-500">
            Join classmates, peer tutors, and lifelong learners sharing quizzes
            every day.
          </p>
        </div>

        {/* Right: Auth Form Card */}
        <div className="rounded-[28px] p-6 sm:p-8 qc-card qc-glow-soft lg:col-span-7">
          <div className="mb-6 grid grid-cols-2 rounded-2xl p-1.5 qc-glass-pill">
            <button
              type="button"
              onClick={() => {
                setMode("signin");
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={`rounded-xl py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                mode === "signin"
                  ? "bg-[#2B59FF] text-white shadow-[0_6px_16px_-6px_rgba(43,89,255,0.6),inset_0_1px_0_rgba(255,255,255,0.25)]"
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
                  ? "bg-[#2B59FF] text-white shadow-[0_6px_16px_-6px_rgba(43,89,255,0.6),inset_0_1px_0_rgba(255,255,255,0.25)]"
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
                    placeholder="you@school.edu"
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

              {/* Sleek glass demo account strip */}
              <div className="mt-4 rounded-2xl p-4 qc-glass-pill">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <KeyRound className="h-3.5 w-3.5 text-[#2B59FF]" />
                    <span>Quick Demo Account</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleFillDemo}
                      className="rounded-full border border-slate-200 bg-white/70 px-3 py-1 text-[11px] font-semibold text-slate-700 hover:border-blue-300 cursor-pointer"
                    >
                      Fill
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleDemoSignIn}
                      className="inline-flex items-center gap-1 rounded-full bg-[#2B59FF] px-3.5 py-1 text-[11px] font-semibold text-white hover:bg-[#2147D6] cursor-pointer"
                    >
                      <span>Sign In as John Doe</span>
                      <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  {DEMO_EMAIL} • Password: {DEMO_PASSWORD}
                </p>
              </div>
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
