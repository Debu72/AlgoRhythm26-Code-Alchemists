"use client";

import React, {
  createContext,
  useContext,
  useCallback,
  useSyncExternalStore,
} from "react";
import {
  AttemptAnswer,
  Quiz,
  QuizAttempt,
  QuizQuestion,
  SubjectCategory,
  DifficultyLevel,
  UserProfile,
} from "@/lib/types";
import {
  DEMO_USERS,
  INITIAL_ATTEMPTS,
  INITIAL_QUIZZES,
} from "@/lib/seed-data";
import { AVATAR_COLORS } from "@/lib/subjects";

const STORAGE_KEYS = {
  quizzes: "quizcraft_quizzes_v1",
  users: "quizcraft_users_v1",
  currentUserId: "quizcraft_current_user_v1",
  attempts: "quizcraft_attempts_v1",
  saved: "quizcraft_saved_v1",
};

export interface CreateQuizInput {
  title: string;
  description: string;
  subject: SubjectCategory;
  difficulty: DifficultyLevel;
  estimatedMinutes: number;
  status: "published" | "draft";
  questions: QuizQuestion[];
}

interface RegisterInput {
  name: string;
  email: string;
  role: string;
  bio: string;
  avatarColor?: string;
}

interface PersistedState {
  quizzes: Quiz[];
  registeredUsers: UserProfile[];
  currentUserId: string | null;
  attempts: QuizAttempt[];
  savedQuizIds: string[];
  isReady: boolean;
}

const SERVER_SNAPSHOT: PersistedState = {
  quizzes: INITIAL_QUIZZES,
  registeredUsers: DEMO_USERS,
  currentUserId: DEMO_USERS[0].id,
  attempts: INITIAL_ATTEMPTS,
  savedQuizIds: ["quiz-everyday-logic"],
  isReady: false,
};

let clientState: PersistedState | null = null;
const listeners = new Set<() => void>();

function readInitialClientState(): PersistedState {
  if (clientState) return clientState;

  let quizzes = INITIAL_QUIZZES;
  let registeredUsers = DEMO_USERS;
  let currentUserId: string | null = DEMO_USERS[0].id;
  let attempts = INITIAL_ATTEMPTS;
  let savedQuizIds = ["quiz-everyday-logic"];

  try {
    const storedQuizzes = window.localStorage.getItem(STORAGE_KEYS.quizzes);
    if (storedQuizzes) {
      const parsed = JSON.parse(storedQuizzes) as Quiz[];
      if (Array.isArray(parsed) && parsed.length > 0) quizzes = parsed;
    }

    const storedUsers = window.localStorage.getItem(STORAGE_KEYS.users);
    if (storedUsers) {
      const parsed = JSON.parse(storedUsers) as UserProfile[];
      if (Array.isArray(parsed) && parsed.length > 0) registeredUsers = parsed;
    }

    const storedUserId = window.localStorage.getItem(STORAGE_KEYS.currentUserId);
    if (storedUserId !== null) {
      currentUserId = storedUserId === "signed_out" ? null : storedUserId;
    }

    const storedAttempts = window.localStorage.getItem(STORAGE_KEYS.attempts);
    if (storedAttempts) {
      const parsed = JSON.parse(storedAttempts) as QuizAttempt[];
      if (Array.isArray(parsed)) attempts = parsed;
    }

    const storedSaved = window.localStorage.getItem(STORAGE_KEYS.saved);
    if (storedSaved) {
      const parsed = JSON.parse(storedSaved) as string[];
      if (Array.isArray(parsed)) savedQuizIds = parsed;
    }
  } catch {
    // Fall back gracefully to initial community collection
  }

  clientState = {
    quizzes,
    registeredUsers,
    currentUserId,
    attempts,
    savedQuizIds,
    isReady: true,
  };
  return clientState;
}

function updateClientStore(updater: (prev: PersistedState) => PersistedState) {
  const prev = readInitialClientState();
  const next = updater(prev);
  clientState = next;
  try {
    window.localStorage.setItem(STORAGE_KEYS.quizzes, JSON.stringify(next.quizzes));
    window.localStorage.setItem(
      STORAGE_KEYS.users,
      JSON.stringify(next.registeredUsers)
    );
    window.localStorage.setItem(
      STORAGE_KEYS.currentUserId,
      next.currentUserId ?? "signed_out"
    );
    window.localStorage.setItem(
      STORAGE_KEYS.attempts,
      JSON.stringify(next.attempts)
    );
    window.localStorage.setItem(
      STORAGE_KEYS.saved,
      JSON.stringify(next.savedQuizIds)
    );
  } catch {
    // Ignore storage quota errors
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getClientSnapshot(): PersistedState {
  return readInitialClientState();
}

function getServerSnapshot(): PersistedState {
  return SERVER_SNAPSHOT;
}

interface QuizCraftContextValue {
  quizzes: Quiz[];
  currentUser: UserProfile | null;
  registeredUsers: UserProfile[];
  attempts: QuizAttempt[];
  savedQuizIds: string[];
  isReady: boolean;
  authModalOpen: boolean;
  authModalReason: string | null;
  openAuthModal: (reason?: string) => void;
  closeAuthModal: () => void;
  registerAccount: (input: RegisterInput) => UserProfile;
  signInAccount: (email: string) => { ok: boolean; message?: string };
  switchAccount: (userId: string) => void;
  signOut: () => void;
  updateProfile: (
    updates: Partial<Pick<UserProfile, "name" | "role" | "bio" | "avatarColor">>
  ) => void;
  saveQuiz: (input: CreateQuizInput, existingQuizId?: string) => Quiz | null;
  deleteQuiz: (quizId: string) => void;
  toggleQuizStatus: (quizId: string) => void;
  submitQuizAttempt: (
    quizId: string,
    selectedIndices: (number | null)[],
    timeSpentSeconds: number
  ) => QuizAttempt | null;
  toggleSaveQuiz: (quizId: string) => void;
}

const QuizCraftContext = createContext<QuizCraftContextValue | undefined>(
  undefined
);

export function QuizCraftProvider({ children }: { children: React.ReactNode }) {
  const store = useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  const [authModalOpen, setAuthModalOpen] = React.useState(false);
  const [authModalReason, setAuthModalReason] = React.useState<string | null>(
    null
  );

  const currentUser =
    store.registeredUsers.find((user) => user.id === store.currentUserId) ??
    null;

  const openAuthModal = useCallback((reason?: string) => {
    setAuthModalReason(reason ?? null);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalReason(null);
  }, []);

  const registerAccount = useCallback((input: RegisterInput): UserProfile => {
    const newUser: UserProfile = {
      id: `user-${Date.now()}`,
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      role: input.role.trim() || "Curious Learner",
      bio:
        input.bio.trim() ||
        "Enjoying community quizzes and sharing study sets.",
      avatarColor:
        input.avatarColor ||
        AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
      joinedAt: new Date().toISOString().slice(0, 10),
    };

    updateClientStore((prev) => ({
      ...prev,
      registeredUsers: [newUser, ...prev.registeredUsers],
      currentUserId: newUser.id,
    }));
    setAuthModalOpen(false);
    setAuthModalReason(null);
    return newUser;
  }, []);

  const signInAccount = useCallback(
    (email: string): { ok: boolean; message?: string } => {
      const normalized = email.trim().toLowerCase();
      const found = store.registeredUsers.find(
        (u) => u.email.toLowerCase() === normalized
      );
      if (!found) {
        return {
          ok: false,
          message:
            "We couldn't find an account with that email yet. Try creating a new account right beside this tab!",
        };
      }
      updateClientStore((prev) => ({
        ...prev,
        currentUserId: found.id,
      }));
      setAuthModalOpen(false);
      setAuthModalReason(null);
      return { ok: true };
    },
    [store.registeredUsers]
  );

  const switchAccount = useCallback((userId: string) => {
    updateClientStore((prev) => ({
      ...prev,
      currentUserId: userId,
    }));
    setAuthModalOpen(false);
    setAuthModalReason(null);
  }, []);

  const signOut = useCallback(() => {
    updateClientStore((prev) => ({
      ...prev,
      currentUserId: null,
    }));
  }, []);

  const updateProfile = useCallback(
    (
      updates: Partial<
        Pick<UserProfile, "name" | "role" | "bio" | "avatarColor">
      >
    ) => {
      if (!store.currentUserId) return;
      const targetId = store.currentUserId;
      updateClientStore((prev) => ({
        ...prev,
        registeredUsers: prev.registeredUsers.map((user) =>
          user.id === targetId ? { ...user, ...updates } : user
        ),
        quizzes: prev.quizzes.map((quiz) =>
          quiz.creator.id === targetId
            ? {
                ...quiz,
                creator: {
                  ...quiz.creator,
                  name: updates.name ?? quiz.creator.name,
                  role: updates.role ?? quiz.creator.role,
                  avatarColor:
                    updates.avatarColor ?? quiz.creator.avatarColor,
                },
              }
            : quiz
        ),
      }));
    },
    [store.currentUserId]
  );

  const saveQuiz = useCallback(
    (input: CreateQuizInput, existingQuizId?: string): Quiz | null => {
      if (!currentUser) return null;

      if (existingQuizId) {
        let updatedQuiz: Quiz | null = null;
        updateClientStore((prev) => ({
          ...prev,
          quizzes: prev.quizzes.map((q) => {
            if (q.id !== existingQuizId) return q;
            updatedQuiz = { ...q, ...input };
            return updatedQuiz;
          }),
        }));
        return updatedQuiz;
      }

      const newQuiz: Quiz = {
        id: `quiz-${Date.now()}`,
        title: input.title.trim(),
        description: input.description.trim(),
        subject: input.subject,
        difficulty: input.difficulty,
        estimatedMinutes: input.estimatedMinutes,
        status: input.status,
        questions: input.questions,
        creator: {
          id: currentUser.id,
          name: currentUser.name,
          role: currentUser.role,
          avatarColor: currentUser.avatarColor,
        },
        createdAt: new Date().toISOString().slice(0, 10),
        attemptsCount: 0,
        averageScore: 0,
      };

      updateClientStore((prev) => ({
        ...prev,
        quizzes: [newQuiz, ...prev.quizzes],
      }));
      return newQuiz;
    },
    [currentUser]
  );

  const deleteQuiz = useCallback((quizId: string) => {
    updateClientStore((prev) => ({
      ...prev,
      quizzes: prev.quizzes.filter((q) => q.id !== quizId),
      savedQuizIds: prev.savedQuizIds.filter((id) => id !== quizId),
    }));
  }, []);

  const toggleQuizStatus = useCallback((quizId: string) => {
    updateClientStore((prev) => ({
      ...prev,
      quizzes: prev.quizzes.map((q) =>
        q.id === quizId
          ? { ...q, status: q.status === "published" ? "draft" : "published" }
          : q
      ),
    }));
  }, []);

  const submitQuizAttempt = useCallback(
    (
      quizId: string,
      selectedIndices: (number | null)[],
      timeSpentSeconds: number
    ): QuizAttempt | null => {
      const targetQuiz = store.quizzes.find((q) => q.id === quizId);
      if (!targetQuiz) return null;

      const answers: AttemptAnswer[] = targetQuiz.questions.map(
        (question, index) => {
          const picked = selectedIndices[index] ?? null;
          return {
            questionId: question.id,
            selectedIndex: picked,
            isCorrect: picked !== null && picked === question.correctIndex,
          };
        }
      );

      const correctCount = answers.filter((a) => a.isCorrect).length;
      const totalQuestions = targetQuiz.questions.length;
      const scorePercent =
        totalQuestions > 0
          ? Math.round((correctCount / totalQuestions) * 100)
          : 0;

      const attempt: QuizAttempt = {
        id: `attempt-${Date.now()}`,
        quizId: targetQuiz.id,
        quizTitle: targetQuiz.title,
        subject: targetQuiz.subject,
        userId: currentUser?.id ?? "guest",
        scorePercent,
        correctCount,
        totalQuestions,
        timeSpentSeconds: Math.max(1, timeSpentSeconds),
        completedAt: new Date().toISOString(),
        answers,
      };

      updateClientStore((prev) => ({
        ...prev,
        attempts: [attempt, ...prev.attempts],
        quizzes: prev.quizzes.map((q) => {
          if (q.id !== quizId) return q;
          const nextAttempts = q.attemptsCount + 1;
          const nextAvg = Math.round(
            (q.averageScore * q.attemptsCount + scorePercent) / nextAttempts
          );
          return {
            ...q,
            attemptsCount: nextAttempts,
            averageScore: nextAvg,
          };
        }),
      }));

      return attempt;
    },
    [store.quizzes, currentUser]
  );

  const toggleSaveQuiz = useCallback((quizId: string) => {
    updateClientStore((prev) => ({
      ...prev,
      savedQuizIds: prev.savedQuizIds.includes(quizId)
        ? prev.savedQuizIds.filter((id) => id !== quizId)
        : [...prev.savedQuizIds, quizId],
    }));
  }, []);

  return (
    <QuizCraftContext.Provider
      value={{
        quizzes: store.quizzes,
        currentUser,
        registeredUsers: store.registeredUsers,
        attempts: store.attempts,
        savedQuizIds: store.savedQuizIds,
        isReady: store.isReady,
        authModalOpen,
        authModalReason,
        openAuthModal,
        closeAuthModal,
        registerAccount,
        signInAccount,
        switchAccount,
        signOut,
        updateProfile,
        saveQuiz,
        deleteQuiz,
        toggleQuizStatus,
        submitQuizAttempt,
        toggleSaveQuiz,
      }}
    >
      {children}
    </QuizCraftContext.Provider>
  );
}

export function useQuizCraft() {
  const ctx = useContext(QuizCraftContext);
  if (!ctx) {
    throw new Error("useQuizCraft must be used within QuizCraftProvider");
  }
  return ctx;
}
