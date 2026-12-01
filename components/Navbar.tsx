"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import {
  Compass,
  Flame,
  LogIn,
  PenLine,
  Sparkles,
  UserCircle2,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { ThemeToggle } from "./ThemeToggle";
import { UserAvatar } from "./UserAvatar";
import { useQuizCraft } from "@/context/QuizCraftContext";

export function Navbar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const feedParam = searchParams.get("feed");
  const { currentUser, studyStreak } = useQuizCraft();

  const navItems = [
    { href: "/", label: "Explore", icon: Compass, key: "explore" },
    { href: "/?feed=for-you", label: "For You", icon: Sparkles, key: "for-you" },
    { href: "/create", label: "Create", icon: PenLine, key: "create" },
    { href: "/account", label: "Dashboard", icon: UserCircle2, key: "account" },
  ];

  const isActive = (key: string) => {
    if (key === "for-you") {
      return pathname === "/" && feedParam === "for-you";
    }
    if (key === "explore") {
      return (
        (pathname === "/" && feedParam !== "for-you") ||
        pathname.startsWith("/quiz")
      );
    }
    if (key === "create") return pathname.startsWith("/create");
    if (key === "account") {
      return pathname.startsWith("/account") || pathname.startsWith("/analytics");
    }
    return false;
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/75 qc-glass-nav">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link
            href="/"
            className="rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2B59FF]/40"
          >
            <BrandMark />
          </Link>

          {/* Desktop navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-1 rounded-full p-1 qc-glass-pill md:flex"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.key);
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition-all duration-200 ${
                    active
                      ? "bg-[#2B59FF] text-white shadow-[0_6px_18px_-6px_rgba(43,89,255,0.65),inset_0_1px_0_rgba(255,255,255,0.28)]"
                      : "text-slate-600 hover:bg-white/60 hover:text-slate-900 dark:hover:bg-white/10"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right account / streak / theme */}
          <div className="flex items-center gap-2">
            {currentUser && studyStreak.streakDays > 0 && (
              <Link
                href="/account"
                title={`${studyStreak.streakDays}-day study streak`}
                className="inline-flex items-center gap-1 rounded-full border border-amber-200/80 bg-amber-50/85 px-2.5 py-1 text-xs font-bold text-amber-700"
              >
                <Flame className="h-3.5 w-3.5 text-amber-500" />
                <span>{studyStreak.streakDays}d</span>
              </Link>
            )}

            <ThemeToggle />

            {currentUser ? (
              <Link
                href="/account"
                className="group inline-flex items-center gap-2 rounded-full border border-slate-200/90 bg-white/85 py-1 pl-1.5 pr-3 shadow-xs transition-all hover:border-blue-200 hover:shadow-[0_6px_18px_-8px_rgba(43,89,255,0.28)]"
              >
                <UserAvatar
                  name={currentUser.name}
                  avatarColor={currentUser.avatarColor}
                  avatarUrl={currentUser.avatarUrl}
                  sizeClass="h-7 w-7"
                  textClass="text-xs"
                />
                <span className="hidden max-w-[110px] truncate text-sm font-semibold text-slate-800 sm:inline">
                  {currentUser.name}
                </span>
              </Link>
            ) : (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#2B59FF] px-3.5 py-2 text-xs font-semibold text-white shadow-[0_8px_20px_-8px_rgba(43,89,255,0.55)] transition-all hover:bg-[#2147D6] sm:px-4 sm:text-sm"
              >
                <LogIn className="h-4 w-4" />
                <span>Sign In</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile YouTube / Reddit-style Floating Bottom Navigation Bar */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-3 bottom-3 z-40 grid grid-cols-4 gap-1 rounded-2xl p-1.5 qc-glass-pill md:hidden"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.key);
          return (
            <Link
              key={item.key}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-2 text-[11px] font-semibold transition-all ${
                active
                  ? "bg-[#2B59FF] text-white shadow-[0_6px_16px_-6px_rgba(43,89,255,0.6),inset_0_1px_0_rgba(255,255,255,0.25)]"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
