import { supabase } from "./supabase";
import {
  AttemptResultItem,
  DifficultyLevel,
  LeaderboardEntry,
  Quiz,
  QuizAnalyticsRow,
  QuizAttempt,
  QuizQuestion,
  SubjectCategory,
} from "./types";

export interface QuizSaveQuestionInput {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface QuizSaveInput {
  title: string;
  description: string;
  subject: SubjectCategory;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  status: "published" | "draft";
  questions: QuizSaveQuestionInput[];
}

interface RawOptionRow {
  id: string;
  position: number;
  option_text: string;
}

interface RawQuestionRow {
  id: string;
  position: number;
  prompt: string;
  question_options?: RawOptionRow[];
}

interface RawProfileRow {
  id: string;
  name: string;
  role: string;
  avatar_color: string;
  avatar_url?: string | null;
}

interface RawQuizRow {
  id: string;
  creator_id: string;
  title: string;
  description: string;
  subject: string;
  difficulty: DifficultyLevel;
  estimated_minutes: number;
  status: "published" | "draft";
  featured: boolean;
  created_at: string;
  profiles?: RawProfileRow | RawProfileRow[] | null;
  questions?: RawQuestionRow[];
}

function normalizeCreator(
  creatorId: string,
  profiles: RawQuizRow["profiles"]
) {
  const profile = Array.isArray(profiles) ? profiles[0] : profiles;
  return {
    id: creatorId,
    name: profile?.name || "Community Member",
    role: profile?.role || "Learner",
    avatarColor: profile?.avatar_color || "bg-blue-600",
    avatarUrl: profile?.avatar_url ?? null,
  };
}

function mapQuizRow(
  row: RawQuizRow,
  statsMap?: Map<string, { attemptsCount: number; averageScore: number }>
): Quiz {
  const stats = statsMap?.get(row.id);
  const questions: QuizQuestion[] = (row.questions ?? [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((q) => ({
      id: q.id,
      position: q.position,
      prompt: q.prompt,
      options: (q.question_options ?? [])
        .slice()
        .sort((a, b) => a.position - b.position)
        .map((opt) => ({
          id: opt.id,
          position: opt.position,
          optionText: opt.option_text,
        })),
    }));

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    subject: (row.subject as SubjectCategory) || "General Knowledge",
    difficulty: row.difficulty || "Starter",
    estimatedMinutes: row.estimated_minutes || 5,
    creator: normalizeCreator(row.creator_id, row.profiles),
    questions,
    createdAt: row.created_at.slice(0, 10),
    attemptsCount: stats?.attemptsCount ?? 0,
    averageScore: stats?.averageScore ?? 0,
    status: row.status,
    featured: row.featured,
  };
}

export async function fetchQuizzesFromSupabase(): Promise<{
  quizzes: Quiz[];
  error?: string;
}> {
  const [{ data, error }, statsRes] = await Promise.all([
    supabase
      .from("quizzes")
      .select(
        `
        id,
        creator_id,
        title,
        description,
        subject,
        difficulty,
        estimated_minutes,
        status,
        featured,
        created_at,
        profiles:creator_id ( id, name, role, avatar_color, avatar_url ),
        questions (
          id,
          position,
          prompt,
          question_options ( id, position, option_text )
        )
      `
      )
      .order("created_at", { ascending: false }),
    supabase.rpc("get_published_quiz_stats"),
  ]);

  if (error) {
    // Graceful fallback if avatar_url migration hasn't been run yet
    if (error.message.includes("avatar_url")) {
      const retry = await supabase
        .from("quizzes")
        .select(
          `
          id,
          creator_id,
          title,
          description,
          subject,
          difficulty,
          estimated_minutes,
          status,
          featured,
          created_at,
          profiles:creator_id ( id, name, role, avatar_color ),
          questions (
            id,
            position,
            prompt,
            question_options ( id, position, option_text )
          )
        `
        )
        .order("created_at", { ascending: false });
      if (retry.error) return { quizzes: [], error: retry.error.message };
      const statsMap = new Map<
        string,
        { attemptsCount: number; averageScore: number }
      >();
      if (Array.isArray(statsRes.data)) {
        for (const row of statsRes.data as Array<{
          quiz_id: string;
          attempts_count: number;
          average_score: number;
        }>) {
          statsMap.set(row.quiz_id, {
            attemptsCount: Number(row.attempts_count) || 0,
            averageScore: Number(row.average_score) || 0,
          });
        }
      }
      return {
        quizzes: ((retry.data ?? []) as RawQuizRow[]).map((row) =>
          mapQuizRow(row, statsMap)
        ),
      };
    }
    return { quizzes: [], error: error.message };
  }

  const statsMap = new Map<
    string,
    { attemptsCount: number; averageScore: number }
  >();
  if (Array.isArray(statsRes.data)) {
    for (const row of statsRes.data as Array<{
      quiz_id: string;
      attempts_count: number;
      average_score: number;
    }>) {
      statsMap.set(row.quiz_id, {
        attemptsCount: Number(row.attempts_count) || 0,
        averageScore: Number(row.average_score) || 0,
      });
    }
  }

  const mapped = ((data ?? []) as RawQuizRow[]).map((row) =>
    mapQuizRow(row, statsMap)
  );
  return { quizzes: mapped };
}

export async function fetchQuizForCreatorEdit(
  quizId: string
): Promise<{ quiz: Quiz | null; error?: string }> {
  const { data, error } = await supabase
    .from("quizzes")
    .select(
      `
      id,
      creator_id,
      title,
      description,
      subject,
      difficulty,
      estimated_minutes,
      status,
      featured,
      created_at,
      profiles:creator_id ( id, name, role, avatar_color ),
      questions (
        id,
        position,
        prompt,
        question_options ( id, position, option_text ),
        question_keys ( correct_option_id, explanation )
      )
    `
    )
    .eq("id", quizId)
    .single();

  if (error || !data) {
    return { quiz: null, error: error?.message ?? "Quiz not found" };
  }

  const raw = data as unknown as Omit<RawQuizRow, "questions"> & {
    questions?: Array<
      RawQuestionRow & {
        question_keys?:
          | { correct_option_id: string; explanation: string | null }
          | Array<{ correct_option_id: string; explanation: string | null }>
          | null;
      }
    >;
  };

  const mapped = mapQuizRow(raw);
  mapped.questions = (raw.questions ?? [])
    .slice()
    .sort((a, b) => a.position - b.position)
    .map((q) => {
      const sortedOpts = (q.question_options ?? [])
        .slice()
        .sort((a, b) => a.position - b.position)
        .map((opt) => ({
          id: opt.id,
          position: opt.position,
          optionText: opt.option_text,
        }));

      const keyObj = Array.isArray(q.question_keys)
        ? q.question_keys[0]
        : q.question_keys;

      const correctIndex = keyObj
        ? Math.max(
            0,
            sortedOpts.findIndex((o) => o.id === keyObj.correct_option_id)
          )
        : 0;

      return {
        id: q.id,
        position: q.position,
        prompt: q.prompt,
        options: sortedOpts,
        correctOptionId: keyObj?.correct_option_id,
        correctIndex,
        explanation: keyObj?.explanation ?? undefined,
      };
    });

  return { quiz: mapped };
}

export async function saveQuizToSupabase(
  input: QuizSaveInput,
  creatorId: string,
  existingQuizId?: string
): Promise<{ quizId: string | null; error?: string }> {
  let quizId = existingQuizId ?? null;

  if (quizId) {
    const { error: updateErr } = await supabase
      .from("quizzes")
      .update({
        title: input.title,
        description: input.description,
        subject: input.subject,
        difficulty: input.difficulty,
        estimated_minutes: input.estimatedMinutes,
        status: input.status,
      })
      .eq("id", quizId)
      .eq("creator_id", creatorId);

    if (updateErr) {
      return { quizId: null, error: updateErr.message };
    }

    // Replace existing questions cleanly so positions & answer keys stay consistent
    const { error: deleteQErr } = await supabase
      .from("questions")
      .delete()
      .eq("quiz_id", quizId);

    if (deleteQErr) {
      return { quizId: null, error: deleteQErr.message };
    }
  } else {
    const { data: createdQuiz, error: insertQuizErr } = await supabase
      .from("quizzes")
      .insert({
        creator_id: creatorId,
        title: input.title,
        description: input.description,
        subject: input.subject,
        difficulty: input.difficulty,
        estimated_minutes: input.estimatedMinutes,
        status: input.status,
      })
      .select("id")
      .single();

    if (insertQuizErr || !createdQuiz) {
      return {
        quizId: null,
        error: insertQuizErr?.message ?? "Unable to save quiz.",
      };
    }

    quizId = createdQuiz.id;
  }

  for (let i = 0; i < input.questions.length; i++) {
    const qInput = input.questions[i];
    const { data: createdQ, error: qErr } = await supabase
      .from("questions")
      .insert({
        quiz_id: quizId,
        position: i + 1,
        prompt: qInput.prompt,
      })
      .select("id")
      .single();

    if (qErr || !createdQ) {
      return {
        quizId: null,
        error: qErr?.message ?? "Unable to save question.",
      };
    }

    const optionRows = qInput.options.map((text, optIdx) => ({
      question_id: createdQ.id,
      position: optIdx + 1,
      option_text: text,
    }));

    const { data: createdOptions, error: optErr } = await supabase
      .from("question_options")
      .insert(optionRows)
      .select("id, position");

    if (optErr || !createdOptions || createdOptions.length === 0) {
      return {
        quizId: null,
        error: optErr?.message ?? "Unable to save answer options.",
      };
    }

    const sortedCreated = [...createdOptions].sort(
      (a, b) => a.position - b.position
    );
    const chosenCorrect =
      sortedCreated[qInput.correctIndex] ?? sortedCreated[0];

    const { error: keyErr } = await supabase.from("question_keys").insert({
      question_id: createdQ.id,
      correct_option_id: chosenCorrect.id,
      explanation: qInput.explanation?.trim() || null,
    });

    if (keyErr) {
      return { quizId: null, error: keyErr.message };
    }
  }

  return { quizId };
}

export async function deleteQuizFromSupabase(quizId: string) {
  return supabase.from("quizzes").delete().eq("id", quizId);
}

export async function toggleQuizStatusInSupabase(
  quizId: string,
  nextStatus: "published" | "draft"
) {
  return supabase
    .from("quizzes")
    .update({ status: nextStatus })
    .eq("id", quizId);
}

export async function fetchUserAttemptsFromSupabase(
  userId: string
): Promise<QuizAttempt[]> {
  const { data, error } = await supabase
    .from("attempts")
    .select(
      `
      id,
      quiz_id,
      user_id,
      status,
      correct_count,
      total_questions,
      score_percent,
      time_spent_seconds,
      started_at,
      submitted_at,
      quizzes:quiz_id ( title, subject )
    `
    )
    .eq("user_id", userId)
    .eq("status", "submitted")
    .order("submitted_at", { ascending: false });

  if (error || !data) return [];

  return (
    data as Array<{
      id: string;
      quiz_id: string;
      user_id: string;
      status: "in_progress" | "submitted";
      correct_count: number;
      total_questions: number;
      score_percent: number;
      time_spent_seconds: number | null;
      started_at: string;
      submitted_at: string | null;
      quizzes:
        | { title: string; subject: string }
        | Array<{ title: string; subject: string }>
        | null;
    }>
  ).map((row) => {
    const qMeta = Array.isArray(row.quizzes) ? row.quizzes[0] : row.quizzes;
    return {
      id: row.id,
      quizId: row.quiz_id,
      quizTitle: qMeta?.title ?? "Quiz",
      subject: (qMeta?.subject as SubjectCategory) ?? "General Knowledge",
      userId: row.user_id,
      status: row.status,
      scorePercent: Math.round(Number(row.score_percent) || 0),
      correctCount: row.correct_count,
      totalQuestions: row.total_questions,
      timeSpentSeconds: row.time_spent_seconds ?? 0,
      startedAt: row.started_at,
      completedAt: row.submitted_at ?? row.started_at,
    };
  });
}

export async function startQuizAttemptRpc(
  quizId: string
): Promise<{ attemptId: string | null; error?: string }> {
  const { data, error } = await supabase.rpc("start_quiz_attempt", {
    p_quiz_id: quizId,
  });
  if (error) return { attemptId: null, error: error.message };
  return { attemptId: data as string };
}

export async function submitQuizAttemptRpc(
  attemptId: string,
  answers: Array<{ question_id: string; selected_option_id: string | null }>
): Promise<{
  summary: {
    attemptId: string;
    quizId: string;
    correctCount: number;
    totalQuestions: number;
    scorePercent: number;
    timeSpentSeconds: number;
    submittedAt: string;
  } | null;
  error?: string;
}> {
  const { data, error } = await supabase.rpc("submit_quiz_attempt", {
    p_attempt_id: attemptId,
    p_answers: answers,
  });

  if (error) {
    return { summary: null, error: error.message };
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    return { summary: null, error: "Could not read evaluation summary." };
  }

  return {
    summary: {
      attemptId: row.attempt_id,
      quizId: row.quiz_id,
      correctCount: row.correct_count,
      totalQuestions: row.total_questions,
      scorePercent: Math.round(Number(row.score_percent) || 0),
      timeSpentSeconds: row.time_spent_seconds,
      submittedAt: row.submitted_at,
    },
  };
}

export async function fetchAttemptResultsRpc(
  attemptId: string
): Promise<{ results: AttemptResultItem[]; error?: string }> {
  const { data, error } = await supabase.rpc("get_attempt_results", {
    p_attempt_id: attemptId,
  });

  if (error) {
    return { results: [], error: error.message };
  }

  const items: AttemptResultItem[] = (
    (data ?? []) as Array<{
      question_id: string;
      question_position: number;
      prompt: string;
      selected_option_id: string | null;
      correct_option_id: string;
      is_correct: boolean;
      explanation: string | null;
    }>
  ).map((r) => ({
    questionId: r.question_id,
    questionPosition: r.question_position,
    prompt: r.prompt,
    selectedOptionId: r.selected_option_id,
    correctOptionId: r.correct_option_id,
    isCorrect: r.is_correct,
    explanation: r.explanation,
  }));

  return { results: items };
}

export async function fetchQuizLeaderboardRpc(
  quizId: string
): Promise<LeaderboardEntry[]> {
  const { data, error } = await supabase.rpc("get_quiz_leaderboard", {
    p_quiz_id: quizId,
    p_limit: 20,
  });

  if (error || !data) return [];

  return (
    data as Array<{
      rank: number;
      participant_name: string;
      avatar_color: string;
      avatar_url?: string | null;
      score_percent: number;
      correct_count: number;
      total_questions: number;
      time_spent_seconds: number;
      submitted_at: string;
    }>
  ).map((row) => ({
    rank: Number(row.rank),
    participantName: row.participant_name,
    avatarColor: row.avatar_color || "bg-blue-600",
    avatarUrl: row.avatar_url ?? null,
    scorePercent: Math.round(Number(row.score_percent) || 0),
    correctCount: row.correct_count,
    totalQuestions: row.total_questions,
    timeSpentSeconds: row.time_spent_seconds ?? 0,
    submittedAt: row.submitted_at,
  }));
}

export async function fetchQuizAnalyticsRpc(quizId: string): Promise<{
  rows: QuizAnalyticsRow[];
  error?: string;
}> {
  const { data, error } = await supabase.rpc("get_quiz_analytics", {
    p_quiz_id: quizId,
  });

  if (error) {
    return { rows: [], error: error.message };
  }

  const rows: QuizAnalyticsRow[] = (
    (data ?? []) as Array<{
      attempt_id: string;
      participant_id: string;
      participant_name: string;
      participant_email: string;
      correct_count: number;
      total_questions: number;
      score_percent: number;
      time_spent_seconds: number;
      submitted_at: string;
    }>
  ).map((row) => ({
    attemptId: row.attempt_id,
    participantId: row.participant_id,
    participantName: row.participant_name,
    participantEmail: row.participant_email,
    correctCount: row.correct_count,
    totalQuestions: row.total_questions,
    scorePercent: Math.round(Number(row.score_percent) || 0),
    timeSpentSeconds: row.time_spent_seconds ?? 0,
    submittedAt: row.submitted_at,
  }));

  return { rows };
}

export async function fetchSavedQuizIdsFromSupabase(
  userId: string
): Promise<string[]> {
  const { data, error } = await supabase
    .from("saved_quizzes")
    .select("quiz_id")
    .eq("user_id", userId);

  if (error || !data) return [];
  return (data as Array<{ quiz_id: string }>).map((r) => r.quiz_id);
}

export async function toggleSavedQuizInSupabase(
  userId: string,
  quizId: string,
  shouldSave: boolean
) {
  if (shouldSave) {
    return supabase
      .from("saved_quizzes")
      .insert({ user_id: userId, quiz_id: quizId });
  }
  return supabase
    .from("saved_quizzes")
    .delete()
    .eq("user_id", userId)
    .eq("quiz_id", quizId);
}
