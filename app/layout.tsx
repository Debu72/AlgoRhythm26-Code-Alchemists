import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { QuizCraftProvider } from "@/context/QuizCraftContext";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { AuthModal } from "@/components/AuthModal";
import { BrandMark } from "@/components/BrandMark";
import { InterestsModal } from "@/components/InterestsModal";
import { PointerGlow } from "@/components/PointerGlow";

export const metadata: Metadata = {
  title: "QuizCraft — Community Quizzes & Instant Evaluation",
  description:
    "Create, share, and attempt multiple-choice quizzes with instant answers and friendly explanations.",
};

function NavbarFallback() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/75 qc-glass-nav">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <BrandMark />
      </div>
    </header>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full antialiased" suppressHydrationWarning>
      <body className="relative min-h-full flex flex-col">
        <PointerGlow />
        <QuizCraftProvider>
          <Suspense fallback={<NavbarFallback />}>
            <Navbar />
          </Suspense>
          <main className="relative z-10 flex-1 pb-24 md:pb-0">{children}</main>
          <Footer />
          <AuthModal />
          <InterestsModal />
        </QuizCraftProvider>
      </body>
    </html>
  );
}
