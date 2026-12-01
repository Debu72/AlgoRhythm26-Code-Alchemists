"use client";

import React, { useState } from "react";
import { X, Sparkles, Check, ArrowRight } from "lucide-react";
import { useQuizCraft } from "@/context/QuizCraftContext";
import { AVATAR_COLORS } from "@/lib/subjects";
import { getInitials } from "./Navbar";

export function AuthModal() {
  const {
    authModalOpen,
    authModalReason,
    closeAuthModal,
    registerAccount,
    signInAccount,
    switchAccount,
    registeredUsers,
  } = useQuizCraft();

  const [tab, setTab] = useState<"register" | "signin">("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("High School Student");
  const [bio, setBio] = useState("");
  const [avatarColor, setAvatarColor] = useState(AVATAR_COLORS[0]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setErrorMsg("Please enter your name and email address to get started.");
      return;
    }
    setErrorMsg(null);
    registerAccount({ name, email, role, bio, avatarColor });
    setName("");
    setEmail("");
    setBio("");
  };

  const handleSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMsg("Please enter your account email address.");
      return;
    }
    const res = signInAccount(email);
    if (!res.ok) {
      setErrorMsg(res.message ?? "Account not found.");
      return;
    }
    setErrorMsg(null);
    setEmail("");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-slate-200/90 bg-white/95 p-6 shadow-[0_24px_60px_-15px_rgba(23,32,51,0.28)] backdrop-blur-md qc-enter">
        {/* Soft ambient top wash */}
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
            {tab === "register"
              ? "Join the study community"
              : "Welcome back to QuizCraft"}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {authModalReason ??
              "Save your quiz scores, track progress, and publish quizzes for classmates."}
          </p>
        </div>

        {/* Mode switch pills */}
        <div className="mb-5 grid grid-cols-2 rounded-2xl bg-slate-100/90 p-1">
          <button
            type="button"
            onClick={() => {
              setTab("register");
              setErrorMsg(null);
            }}
            className={`rounded-xl py-2 text-sm font-semibold transition-all cursor-pointer ${
              tab === "register"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("signin");
              setErrorMsg(null);
            }}
            className={`rounded-xl py-2 text-sm font-semibold transition-all cursor-pointer ${
              tab === "signin"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Sign In
          </button>
        </div>

        {errorMsg && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {errorMsg}
          </div>
        )}

        {tab === "register" ? (
          <form onSubmit={handleRegister} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Full Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Riya Sharma"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/15"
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
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/15"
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
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/15"
                >
                  <option>High School Student</option>
                  <option>College Student</option>
                  <option>Teacher / Mentor</option>
                  <option>Study Group Host</option>
                  <option>Lifelong Learner</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Badge Color
                </label>
                <div className="flex h-[42px] items-center gap-2 rounded-xl border border-slate-200 bg-white px-3">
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
                Favorite Subjects <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                type="text"
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="e.g., Astronomy, Biology & Geometry"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/15"
              />
            </div>

            <button
              type="submit"
              className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-[#2B59FF] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(43,89,255,0.5)] transition-all hover:bg-[#2147D6] cursor-pointer"
            >
              <span>Create My Account</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your registered email"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/15"
              />
            </div>

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2B59FF] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(43,89,255,0.5)] transition-all hover:bg-[#2147D6] cursor-pointer"
            >
              <span>Sign In</span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="pt-2">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Or continue as a community member
              </p>
              <div className="space-y-2">
                {registeredUsers.slice(0, 3).map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => switchAccount(member.id)}
                    className="flex w-full items-center justify-between rounded-2xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-left transition-all hover:border-blue-200 hover:bg-blue-50/50 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white ${member.avatarColor}`}
                      >
                        {getInitials(member.name)}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          {member.name}
                        </p>
                        <p className="text-xs text-slate-500">{member.role}</p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-[#2B59FF]">
                      Select
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
