"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  Lightbulb,
  Loader2,
  Lock,
  PenLine,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useQuizCraft } from "@/context/QuizCraftContext";
import {
  fetchQuizForCreatorEdit,
  QuizSaveQuestionInput,
} from "@/lib/quiz-service";
import { SUBJECT_LIST, SUBJECT_STYLES } from "@/lib/subjects";
import { DifficultyLevel, Quiz, SubjectCategory } from "@/lib/types";

const OPTION_LETTERS = ["A", "B", "C", "D"];

interface DraftQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

function makeEmptyQuestion(seed = 1): DraftQuestion {
  return {
    id: `q-new-${Date.now()}-${seed}-${Math.random().toString(36).slice(2, 6)}`,
    prompt: "",
    options: ["", "", "", ""],
    correctIndex: 0,
    explanation: "",
  };
}

export function CreateQuizStudio() {
  const searchParams = useSearchParams();
  const editQuizId = searchParams.get("edit");
  const { currentUser, isReady } = useQuizCraft();

  const [loadedEditQuiz, setLoadedEditQuiz] = useState<Quiz | null>(null);
  const [loadingEdit, setLoadingEdit] = useState(Boolean(editQuizId));
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!editQuizId) {
      return;
    }

    fetchQuizForCreatorEdit(editQuizId).then((res) => {
      if (!active) return;
      if (res.error || !res.quiz) {
        setLoadError(res.error ?? "Could not load quiz for editing.");
      } else {
        setLoadedEditQuiz(res.quiz);
      }
      setLoadingEdit(false);
    });

    return () => {
      active = false;
    };
  }, [editQuizId]);

  if (editQuizId && (loadingEdit || !isReady)) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="rounded-3xl p-8 text-center qc-card">
          <Loader2 className="mx-auto h-6 w-6 animate-spin text-[#2B59FF]" />
          <p className="mt-2 text-sm font-medium text-slate-500">
            Loading quiz editor...
          </p>
        </div>
      </div>
    );
  }

  if (editQuizId && loadError) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <div className="rounded-3xl p-8 qc-card">
          <p className="text-base font-bold text-slate-900">
            Unable to open quiz for editing
          </p>
          <p className="mt-1 text-sm text-slate-500">{loadError}</p>
          <Link
            href="/account"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    );
  }

  if (
    editQuizId &&
    loadedEditQuiz &&
    currentUser &&
    loadedEditQuiz.creator.id !== currentUser.id
  ) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center">
        <div className="rounded-3xl p-8 qc-card">
          <Lock className="mx-auto h-9 w-9 text-amber-500" />
          <h1 className="mt-3 text-lg font-bold text-slate-900">
            Only the quiz creator can edit this quiz
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            You can browse and attempt this quiz, or create your own from scratch.
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white"
          >
            Explore Quizzes
          </Link>
        </div>
      </div>
    );
  }

  return (
    <StudioForm
      key={loadedEditQuiz ? `edit-${loadedEditQuiz.id}` : "create-new"}
      existingQuiz={editQuizId ? loadedEditQuiz ?? undefined : undefined}
    />
  );
}

function StudioForm({ existingQuiz }: { existingQuiz?: Quiz }) {
  const { currentUser, openAuthModal, saveQuiz } = useQuizCraft();

  const [title, setTitle] = useState(existingQuiz?.title ?? "");
  const [description, setDescription] = useState(
    existingQuiz?.description ?? ""
  );
  const [subject, setSubject] = useState<SubjectCategory>(
    existingQuiz?.subject ?? "Science"
  );
  const [difficulty, setDifficulty] = useState<DifficultyLevel>(
    existingQuiz?.difficulty ?? "Starter"
  );
  const [estimatedMinutes, setEstimatedMinutes] = useState(
    existingQuiz?.estimatedMinutes ?? 4
  );
  const [questions, setQuestions] = useState<DraftQuestion[]>(() =>
    existingQuiz
      ? existingQuiz.questions.map((q) => ({
          id: q.id,
          prompt: q.prompt,
          options: q.options.map((o) => o.optionText),
          correctIndex: q.correctIndex ?? 0,
          explanation: q.explanation ?? "",
        }))
      : [makeEmptyQuestion(1), makeEmptyQuestion(2)]
  );

  const [previewMode, setPreviewMode] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [suggestingForId, setSuggestingForId] = useState<string | null>(null);
  const [savedQuizId, setSavedQuizId] = useState<string | null>(null);
  const [savedTitle, setSavedTitle] = useState("");
  const [savedAsDraft, setSavedAsDraft] = useState(false);

  const handleSuggestOptions = async (qIndex: number) => {
    const q = questions[qIndex];
    if (!q || q.prompt.trim().length < 6) {
      setErrorMsg(
        `Write Question ${qIndex + 1} first so we can suggest matching answer choices.`
      );
      return;
    }
    setErrorMsg(null);
    setSuggestingForId(q.id);
    try {
      const res = await fetch("/api/ai/suggest-options", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: q.prompt.trim(),
          subject,
          difficulty,
        }),
      });
      const json = (await res.json()) as {
        options?: string[];
        correctIndex?: number;
        explanation?: string;
        error?: string;
      };
      if (!res.ok || !json.options) {
        setErrorMsg(
          json.error ?? "Could not suggest options right now. Feel free to fill them in manually!"
        );
        return;
      }
      updateQuestion(qIndex, {
        options: json.options,
        correctIndex: json.correctIndex ?? 0,
        explanation: q.explanation.trim()
          ? q.explanation
          : json.explanation ?? "",
      });
    } catch {
      setErrorMsg("Unable to generate option ideas right now.");
    } finally {
      setSuggestingForId(null);
    }
  };

  const updateQuestion = (index: number, patch: Partial<DraftQuestion>) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === index ? { ...q, ...patch } : q))
    );
  };

  const updateOption = (qIndex: number, optIndex: number, value: string) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex) return q;
        const nextOptions = [...q.options];
        nextOptions[optIndex] = value;
        return { ...q, options: nextOptions };
      })
    );
  };

  const addOption = (qIndex: number) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex || q.options.length >= 4) return q;
        return { ...q, options: [...q.options, ""] };
      })
    );
  };

  const removeOption = (qIndex: number, optIndex: number) => {
    setQuestions((prev) =>
      prev.map((q, i) => {
        if (i !== qIndex || q.options.length <= 2) return q;
        const nextOptions = q.options.filter((_, oi) => oi !== optIndex);
        let nextCorrect = q.correctIndex;
        if (optIndex === q.correctIndex) {
          nextCorrect = 0;
        } else if (optIndex < q.correctIndex) {
          nextCorrect = q.correctIndex - 1;
        }
        return { ...q, options: nextOptions, correctIndex: nextCorrect };
      })
    );
  };

  const addQuestion = () => {
    setQuestions((prev) => [...prev, makeEmptyQuestion(prev.length + 1)]);
    setEstimatedMinutes((prev) =>
      Math.max(prev, Math.ceil((questions.length + 1) * 0.8))
    );
  };

  const duplicateQuestion = (index: number) => {
    const source = questions[index];
    if (!source) return;
    const copy: DraftQuestion = {
      ...source,
      id: `q-copy-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      options: [...source.options],
    };
    setQuestions((prev) => [
      ...prev.slice(0, index + 1),
      copy,
      ...prev.slice(index + 1),
    ]);
  };

  const removeQuestion = (index: number) => {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  const moveQuestion = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= questions.length) return;
    setQuestions((prev) => {
      const next = [...prev];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const validateQuiz = (): string | null => {
    if (!title.trim()) {
      return "Give your quiz a clear title so learners know what it covers.";
    }
    if (!description.trim()) {
      return "Add a short 1-sentence description telling students what they'll practice.";
    }
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.prompt.trim()) {
        return `Question ${i + 1} needs a prompt before publishing.`;
      }
      const emptyOpt = q.options.findIndex((o) => !o.trim());
      if (emptyOpt !== -1) {
        return `Question ${i + 1} has an empty answer choice (${OPTION_LETTERS[emptyOpt]}). Fill it in or remove that choice.`;
      }
    }
    return null;
  };

  const handleSaveOrPublish = async (status: "published" | "draft") => {
    if (!currentUser) {
      openAuthModal(
        "Sign in or create a quick account to publish your quiz under your name."
      );
      return;
    }

    const validationError =
      status === "published"
        ? validateQuiz()
        : !title.trim()
          ? "Give your draft a title before saving."
          : null;

    if (validationError) {
      setErrorMsg(validationError);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setErrorMsg(null);
    setSaving(true);

    const cleanedQuestions: QuizSaveQuestionInput[] = questions.map((q) => ({
      prompt: q.prompt.trim() || "Untitled question",
      options: q.options.map((o) => o.trim() || "Choice"),
      correctIndex: q.correctIndex,
      explanation: q.explanation.trim() || undefined,
    }));

    const res = await saveQuiz(
      {
        title: title.trim(),
        description: description.trim() || "Community practice quiz.",
        subject,
        difficulty,
        estimatedMinutes,
        status,
        questions: cleanedQuestions,
      },
      existingQuiz?.id
    );

    setSaving(false);

    if (res.error || !res.quizId) {
      setErrorMsg(res.error ?? "Could not save your quiz. Please try again.");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    setSavedAsDraft(status === "draft");
    setSavedTitle(title.trim());
    setSavedQuizId(res.quizId);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const resetStudio = () => {
    setTitle("");
    setDescription("");
    setSubject("Science");
    setDifficulty("Starter");
    setEstimatedMinutes(4);
    setQuestions([makeEmptyQuestion(1), makeEmptyQuestion(2)]);
    setSavedQuizId(null);
    setSavedTitle("");
    setSavedAsDraft(false);
    setErrorMsg(null);
    setPreviewMode(false);
  };

  if (savedQuizId) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 qc-enter">
        <div className="relative overflow-hidden rounded-[28px] p-7 text-center sm:p-9 qc-card qc-glow-soft">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 left-1/2 h-40 w-64 -translate-x-1/2 rounded-full bg-emerald-100/80 blur-2xl"
          />

          <div className="relative">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-8 w-8" />
            </div>

            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900">
              {savedAsDraft
                ? "Saved to your drafts!"
                : "Your quiz is live in the community!"}
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600">
              {savedAsDraft
                ? `"${savedTitle}" is tucked safely in your Dashboard. You can keep editing and publish whenever you're ready.`
                : `"${savedTitle}" is now ready for learners to explore, attempt, and get instant explanations.`}
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
              {!savedAsDraft && (
                <Link
                  href={`/quiz/${savedQuizId}`}
                  className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-8px_rgba(43,89,255,0.55)] hover:bg-[#2147D6]"
                >
                  <span>Open &amp; Try Quiz</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}

              <Link
                href="/account"
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <span>View in Dashboard</span>
              </Link>

              <button
                type="button"
                onClick={resetStudio}
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-semibold text-[#2B59FF] hover:bg-blue-50 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>Create Another</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const subjectStyle = SUBJECT_STYLES[subject];

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-8 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50/80 px-3 py-1 text-xs font-semibold text-[#2B59FF]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Quiz Studio</span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {existingQuiz ? "Edit your quiz" : "Craft a new community quiz"}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Write clear multiple-choice questions, pick each right answer, and
            share helpful study notes.
          </p>
        </div>

        <div className="inline-flex self-start rounded-full p-1 qc-glass-pill">
          <button
            type="button"
            onClick={() => setPreviewMode(false)}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              !previewMode
                ? "bg-slate-900 text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <PenLine className="h-3.5 w-3.5" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewMode(true)}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
              previewMode
                ? "bg-[#2B59FF] text-white"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Student Preview</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="mb-5 rounded-2xl border border-rose-200 bg-rose-50/95 px-4 py-3 text-sm font-medium text-rose-700">
          {errorMsg}
        </div>
      )}

      {!previewMode ? (
        <div className="space-y-6">
          <section className="rounded-[26px] p-5 sm:p-7 qc-card">
            <h2 className="text-base font-bold text-slate-900">
              1. Quiz Overview
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Help learners spot your quiz in the Community Library.
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Quiz Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Fractions & Everyday Ratios"
                  className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 outline-none transition-all focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/12"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Short Description
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="What will students learn or practice in this quiz?"
                  className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none transition-all focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/12"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Subject
                  </label>
                  <select
                    value={subject}
                    onChange={(e) =>
                      setSubject(e.target.value as SubjectCategory)
                    }
                    className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/12"
                  >
                    {SUBJECT_LIST.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Level
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) =>
                      setDifficulty(e.target.value as DifficultyLevel)
                    }
                    className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/12"
                  >
                    <option value="Starter">Starter</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Challenge">Challenge</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Estimated Time (minutes)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    value={estimatedMinutes}
                    onChange={(e) =>
                      setEstimatedMinutes(
                        Math.max(1, Math.min(60, Number(e.target.value) || 1))
                      )
                    }
                    className="w-full rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/12"
                  />
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  2. Multiple-Choice Questions ({questions.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Click the circle next to any choice to mark it as the right
                  answer.
                </p>
              </div>
            </div>

            {questions.map((question, qIndex) => (
              <div
                key={question.id}
                className="rounded-[26px] p-5 sm:p-6 qc-card qc-enter"
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
                    Question {qIndex + 1}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={qIndex === 0}
                      onClick={() => moveQuestion(qIndex, -1)}
                      title="Move up"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={qIndex === questions.length - 1}
                      onClick={() => moveQuestion(qIndex, 1)}
                      title="Move down"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicateQuestion(qIndex)}
                      title="Duplicate question"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                    >
                      <Copy className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={questions.length <= 1}
                      onClick={() => removeQuestion(qIndex)}
                      title="Remove question"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-35 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={question.prompt}
                  onChange={(e) =>
                    updateQuestion(qIndex, { prompt: e.target.value })
                  }
                  placeholder="Write your question clearly..."
                  className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-900 outline-none transition-all focus:border-[#2B59FF] focus:ring-3 focus:ring-[#2B59FF]/12"
                />

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-500">
                    Answer choices
                  </span>
                  <button
                    type="button"
                    disabled={suggestingForId === question.id}
                    onClick={() => handleSuggestOptions(qIndex)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-blue-200/80 bg-blue-50/70 px-3 py-1 text-[11px] font-semibold text-[#2B59FF] transition-all hover:bg-blue-100/75 disabled:opacity-60 cursor-pointer"
                  >
                    {suggestingForId === question.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Sparkles className="h-3 w-3" />
                    )}
                    <span>
                      {suggestingForId === question.id
                        ? "Suggesting..."
                        : "Suggest options"}
                    </span>
                  </button>
                </div>

                <div className="mt-2.5 space-y-2.5">
                  {question.options.map((optValue, optIndex) => {
                    const isCorrect = question.correctIndex === optIndex;
                    return (
                      <div
                        key={`${question.id}-edit-opt-${optIndex}`}
                        className={`flex items-center gap-2.5 rounded-2xl border p-2 transition-all ${
                          isCorrect
                            ? "border-emerald-300 bg-emerald-50/70"
                            : "border-slate-200/90 bg-white"
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            updateQuestion(qIndex, { correctIndex: optIndex })
                          }
                          aria-label={`Mark option ${OPTION_LETTERS[optIndex]} as correct answer`}
                          title="Mark as correct answer"
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            isCorrect
                              ? "bg-emerald-600 text-white shadow-xs"
                              : "bg-slate-100 text-slate-600 hover:bg-emerald-100 hover:text-emerald-700"
                          }`}
                        >
                          {isCorrect ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            OPTION_LETTERS[optIndex]
                          )}
                        </button>

                        <input
                          type="text"
                          value={optValue}
                          onChange={(e) =>
                            updateOption(qIndex, optIndex, e.target.value)
                          }
                          placeholder={`Choice ${OPTION_LETTERS[optIndex]}`}
                          className="min-w-0 flex-1 bg-transparent px-1 py-1 text-sm text-slate-900 outline-none"
                        />

                        {isCorrect && (
                          <span className="hidden rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 sm:inline">
                            Correct answer
                          </span>
                        )}

                        {question.options.length > 2 && (
                          <button
                            type="button"
                            onClick={() => removeOption(qIndex, optIndex)}
                            aria-label="Remove choice"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}

                  {question.options.length < 4 && (
                    <button
                      type="button"
                      onClick={() => addOption(qIndex)}
                      className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold text-[#2B59FF] hover:bg-blue-50 cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add choice</span>
                    </button>
                  )}
                </div>

                <div className="mt-4">
                  <label className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                    <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
                    <span>
                      Helpful Study Note{" "}
                      <span className="font-normal text-slate-400">
                        (optional — shown after submission)
                      </span>
                    </span>
                  </label>
                  <input
                    type="text"
                    value={question.explanation}
                    onChange={(e) =>
                      updateQuestion(qIndex, { explanation: e.target.value })
                    }
                    placeholder="Briefly explain why the right answer works..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs text-slate-800 outline-none transition-all focus:border-[#2B59FF] focus:bg-white"
                  />
                </div>
              </div>
            ))}

            <button
              type="button"
              onClick={addQuestion}
              className="flex w-full items-center justify-center gap-2 rounded-3xl border border-dashed border-blue-300 bg-blue-50/40 py-4 text-sm font-semibold text-[#2B59FF] transition-all hover:border-blue-400 hover:bg-blue-50/80 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Add Another Question</span>
            </button>
          </section>

          <div className="sticky bottom-20 z-20 flex flex-wrap items-center justify-between gap-3 rounded-3xl px-5 py-4 qc-glass-pill md:bottom-4">
            <div className="text-xs text-slate-500">
              {currentUser ? (
                <span>
                  Publishing as{" "}
                  <strong className="text-slate-800">{currentUser.name}</strong>
                </span>
              ) : (
                <span>Sign in when ready to publish your quiz.</span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveOrPublish("draft")}
                className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 cursor-pointer"
              >
                Save as Draft
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSaveOrPublish("published")}
                className="inline-flex items-center gap-2 rounded-full bg-[#2B59FF] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_10px_22px_-8px_rgba(43,89,255,0.55)] transition-all hover:bg-[#2147D6] disabled:opacity-60 cursor-pointer"
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span>{existingQuiz ? "Save Changes" : "Publish Quiz"}</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5 qc-enter">
          <div className="rounded-3xl p-6 qc-card">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${subjectStyle.badgeBg} ${subjectStyle.badgeText} ${subjectStyle.badgeBorder}`}
            >
              {subject} • {difficulty}
            </span>
            <h2 className="mt-3 text-2xl font-extrabold text-slate-900">
              {title.trim() || "Untitled Quiz"}
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              {description.trim() ||
                "Your quiz description will appear here for learners."}
            </p>
            <p className="mt-3 text-xs font-semibold text-slate-500">
              {questions.length}{" "}
              {questions.length === 1 ? "question" : "questions"} • ~
              {estimatedMinutes} min
            </p>
          </div>

          {questions.map((q, idx) => (
            <div key={q.id} className="rounded-3xl p-6 qc-card">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                Question {idx + 1}
              </p>
              <p className="mt-2 text-base font-bold text-slate-900">
                {q.prompt.trim() || "Your question prompt will appear here."}
              </p>
              <div className="mt-4 space-y-2">
                {q.options.map((opt, optIdx) => (
                  <div
                    key={`${q.id}-prev-${optIdx}`}
                    className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-sm ${
                      optIdx === q.correctIndex
                        ? "border-emerald-300 bg-emerald-50/75 font-semibold text-emerald-950"
                        : "border-slate-200 bg-white text-slate-700"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-700">
                        {OPTION_LETTERS[optIdx]}
                      </span>
                      <span>
                        {opt.trim() || `Choice ${OPTION_LETTERS[optIdx]}`}
                      </span>
                    </div>
                    {optIdx === q.correctIndex && (
                      <span className="text-xs font-semibold text-emerald-700">
                        Marked Correct
                      </span>
                    )}
                  </div>
                ))}
              </div>
              {q.explanation.trim() && (
                <div className="mt-3 flex items-start gap-2 rounded-2xl bg-blue-50/70 p-3 text-xs text-slate-700">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <span>{q.explanation}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
