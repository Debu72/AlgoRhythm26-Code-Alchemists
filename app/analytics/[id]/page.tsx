import { Suspense } from "react";
import { QuizAnalyticsView } from "@/components/QuizAnalyticsView";

export default function QuizAnalyticsPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-5xl px-4 py-12">
          <div className="rounded-3xl p-8 text-center qc-card">
            <p className="text-sm font-medium text-slate-500">
              Loading quiz analytics...
            </p>
          </div>
        </div>
      }
    >
      <QuizAnalyticsView />
    </Suspense>
  );
}
