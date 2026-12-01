export type SubjectCategory =
  | "Science"
  | "Mathematics"
  | "History"
  | "Literature"
  | "Computing"
  | "Geography"
  | "Arts & Culture"
  | "General Knowledge";

export type DifficultyLevel = "Starter" | "Intermediate" | "Challenge";

export interface QuizOption {
  id: string;
  position: number;
  optionText: string;
}

export interface QuizQuestion {
  id: string;
  position: number;
  prompt: string;
  options: QuizOption[];
  // Only populated for the quiz creator when editing, or after submission via results
  correctOptionId?: string;
  correctIndex?: number;
  explanation?: string;
}

export interface QuizCreator {
  id: string;
  name: string;
  role: string;
  avatarColor: string;
  avatarUrl?: string | null;
}

export interface Quiz {
  id: string;
  title: string;
  description: string;
  subject: SubjectCategory;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  creator: QuizCreator;
  questions: QuizQuestion[];
  createdAt: string;
  attemptsCount: number;
  averageScore: number;
  status: "published" | "draft";
  featured?: boolean;
}

export interface AttemptResultItem {
  questionId: string;
  questionPosition: number;
  prompt: string;
  selectedOptionId: string | null;
  correctOptionId: string;
  isCorrect: boolean;
  explanation?: string | null;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  quizTitle: string;
  subject: SubjectCategory;
  userId: string;
  status: "in_progress" | "submitted";
  scorePercent: number;
  correctCount: number;
  totalQuestions: number;
  timeSpentSeconds: number;
  startedAt: string;
  completedAt: string;
  results?: AttemptResultItem[];
}

export interface LeaderboardEntry {
  rank: number;
  participantName: string;
  avatarColor: string;
  avatarUrl?: string | null;
  scorePercent: number;
  correctCount: number;
  totalQuestions: number;
  timeSpentSeconds: number;
  submittedAt: string;
}

export interface QuizAnalyticsRow {
  attemptId: string;
  participantId: string;
  participantName: string;
  participantEmail: string;
  correctCount: number;
  totalQuestions: number;
  scorePercent: number;
  timeSpentSeconds: number;
  submittedAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  bio: string;
  avatarColor: string;
  avatarUrl?: string | null;
  interests?: string[];
  joinedAt: string;
}
