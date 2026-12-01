import { Suspense } from "react";
import { QuizAttemptView } from "@/components/QuizAttemptView";

export default function QuizAttemptPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-3xl px-4 py-12">
          <div className="rounded-3xl p-8 text-center qc-card">
            <p className="text-sm font-medium text-slate-500">
              Loading quiz room...
            </p>
          </div>
        </div>
      }
    >
      <QuizAttemptView />
    </Suspense>
  );
}
