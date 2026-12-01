import { Suspense } from "react";
import { CreateQuizStudio } from "@/components/CreateQuizStudio";

export default function CreateQuizPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl px-4 py-12">
          <div className="rounded-3xl p-8 text-center qc-card">
            <p className="text-sm font-medium text-slate-500">
              Opening Quiz Studio...
            </p>
          </div>
        </div>
      }
    >
      <CreateQuizStudio />
    </Suspense>
  );
}
