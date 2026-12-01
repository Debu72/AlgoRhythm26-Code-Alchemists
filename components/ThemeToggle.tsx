"use client";

import React, { useEffect, useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

const THEME_KEY = "quizcraft_theme";
const listeners = new Set<() => void>();

function readTheme(): boolean {
  if (typeof window === "undefined") return true;
  const saved = window.localStorage.getItem(THEME_KEY);
  return saved ? saved === "dark" : true;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function ThemeToggle() {
  const isDark = useSyncExternalStore(subscribe, readTheme, () => true);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  const toggleTheme = () => {
    const next = !isDark;
    window.localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    document.documentElement.classList.toggle("dark", next);
    listeners.forEach((l) => l());
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200/80 bg-white/80 text-slate-600 shadow-xs transition-all hover:border-blue-300 hover:text-[#2B59FF] dark:border-slate-700/80 dark:bg-slate-800/80 dark:text-amber-300 dark:hover:border-blue-400/50 cursor-pointer"
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
