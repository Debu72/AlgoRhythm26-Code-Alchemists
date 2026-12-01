import { Suspense } from "react";
import { HomeExplorer } from "@/components/HomeExplorer";

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12">
          <div className="rounded-3xl p-8 text-center qc-card">
            <p className="text-sm font-medium text-slate-500">
              Opening QuizCraft Study Hub...
            </p>
          </div>
        </div>
      }
    >
      <HomeExplorer />
    </Suspense>
  );
}
