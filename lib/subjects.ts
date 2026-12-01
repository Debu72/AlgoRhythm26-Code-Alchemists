import { SubjectCategory, DifficultyLevel } from "./types";

export interface SubjectMeta {
  label: SubjectCategory;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  accentDot: string;
  softGlow: string;
}

export const SUBJECT_LIST: SubjectCategory[] = [
  "Science",
  "Mathematics",
  "History",
  "Literature",
  "Computing",
  "Geography",
  "Arts & Culture",
  "General Knowledge",
];

export const SUBJECT_STYLES: Record<SubjectCategory, SubjectMeta> = {
  Science: {
    label: "Science",
    badgeBg: "bg-emerald-50/90",
    badgeText: "text-emerald-700",
    badgeBorder: "border-emerald-200/80",
    accentDot: "bg-emerald-500",
    softGlow: "from-emerald-100/70 via-teal-50/40 to-transparent",
  },
  Mathematics: {
    label: "Mathematics",
    badgeBg: "bg-blue-50/90",
    badgeText: "text-blue-700",
    badgeBorder: "border-blue-200/80",
    accentDot: "bg-blue-500",
    softGlow: "from-blue-100/70 via-indigo-50/40 to-transparent",
  },
  History: {
    label: "History",
    badgeBg: "bg-amber-50/90",
    badgeText: "text-amber-800",
    badgeBorder: "border-amber-200/80",
    accentDot: "bg-amber-500",
    softGlow: "from-amber-100/70 via-orange-50/40 to-transparent",
  },
  Literature: {
    label: "Literature",
    badgeBg: "bg-rose-50/90",
    badgeText: "text-rose-700",
    badgeBorder: "border-rose-200/80",
    accentDot: "bg-rose-500",
    softGlow: "from-rose-100/70 via-pink-50/40 to-transparent",
  },
  Computing: {
    label: "Computing",
    badgeBg: "bg-indigo-50/90",
    badgeText: "text-indigo-700",
    badgeBorder: "border-indigo-200/80",
    accentDot: "bg-indigo-500",
    softGlow: "from-indigo-100/70 via-sky-50/40 to-transparent",
  },
  Geography: {
    label: "Geography",
    badgeBg: "bg-teal-50/90",
    badgeText: "text-teal-700",
    badgeBorder: "border-teal-200/80",
    accentDot: "bg-teal-500",
    softGlow: "from-teal-100/70 via-cyan-50/40 to-transparent",
  },
  "Arts & Culture": {
    label: "Arts & Culture",
    badgeBg: "bg-orange-50/90",
    badgeText: "text-orange-700",
    badgeBorder: "border-orange-200/80",
    accentDot: "bg-orange-500",
    softGlow: "from-orange-100/70 via-amber-50/40 to-transparent",
  },
  "General Knowledge": {
    label: "General Knowledge",
    badgeBg: "bg-sky-50/90",
    badgeText: "text-sky-700",
    badgeBorder: "border-sky-200/80",
    accentDot: "bg-sky-500",
    softGlow: "from-sky-100/70 via-blue-50/40 to-transparent",
  },
};

export const DIFFICULTY_STYLES: Record<
  DifficultyLevel,
  { bg: string; text: string; border: string }
> = {
  Starter: {
    bg: "bg-slate-100/80",
    text: "text-slate-700",
    border: "border-slate-200/80",
  },
  Intermediate: {
    bg: "bg-indigo-50/80",
    text: "text-indigo-700",
    border: "border-indigo-200/70",
  },
  Challenge: {
    bg: "bg-amber-50/90",
    text: "text-amber-800",
    border: "border-amber-200/80",
  },
};

export const AVATAR_COLORS = [
  "bg-blue-600",
  "bg-emerald-600",
  "bg-amber-600",
  "bg-rose-600",
  "bg-indigo-600",
  "bg-teal-600",
];
