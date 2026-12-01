import Link from "next/link";
import { BrandMark } from "./BrandMark";

export function Footer() {
  return (
    <footer className="mt-auto hidden border-t border-slate-200/70 bg-white/60 pb-24 backdrop-blur-sm md:block">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-7 text-sm text-slate-500 sm:flex-row sm:px-6">
        <div className="flex items-center gap-3">
          <BrandMark size={28} />
          <span className="hidden text-slate-300 sm:inline">|</span>
          <p className="text-xs sm:text-sm">
            A calm space for students and educators to share quizzes and grow together.
          </p>
        </div>
        <div className="flex items-center gap-5 text-xs font-medium text-slate-600">
          <Link href="/" className="hover:text-[#2B59FF] transition-colors">
            Explore Library
          </Link>
          <Link href="/create" className="hover:text-[#2B59FF] transition-colors">
            Create a Quiz
          </Link>
          <Link href="/account" className="hover:text-[#2B59FF] transition-colors">
            My Account
          </Link>
        </div>
      </div>
    </footer>
  );
}
