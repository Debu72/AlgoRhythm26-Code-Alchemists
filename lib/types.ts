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

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation?: string;
}

export interface QuizCreator {
  id: string;
  name: string;
  role: string;
  avatarColor: string;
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

export interface AttemptAnswer {
  questionId: string;
  selectedIndex: number | null;
  isCorrect: boolean;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  quizTitle: string;
  subject: SubjectCategory;
  userId: string;
  scorePercent: number;
  correctCount: number;
  totalQuestions: number;
  timeSpentSeconds: number;
  completedAt: string;
  answers: AttemptAnswer[];
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
  bio: string;
  avatarColor: string;
  joinedAt: string;
}
