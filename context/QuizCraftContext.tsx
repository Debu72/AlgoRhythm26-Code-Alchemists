"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import {
  deleteQuizFromSupabase,
  fetchQuizzesFromSupabase,
  fetchSavedQuizIdsFromSupabase,
  fetchUserAttemptsFromSupabase,
  QuizSaveInput,
  saveQuizToSupabase,
  toggleQuizStatusInSupabase,
  toggleSavedQuizInSupabase,
} from "@/lib/quiz-service";
import { AVATAR_COLORS } from "@/lib/subjects";
import { Quiz, QuizAttempt, UserProfile } from "@/lib/types";

const AVATAR_BUCKET =
  process.env.NEXT_PUBLIC_SUPABASE_AVATAR_BUCKET || "avatars";

export const DEMO_EMAIL = "johndoe@example.com";
export const DEMO_PASSWORD = "12345678";

function interestsStorageKey(userId: string) {
  return `quizcraft_interests_${userId}`;
}

function interestsDismissedKey(userId: string) {
  return `quizcraft_interests_dismissed_${userId}`;
}

function readLocalInterests(userId: string): string[] {
  try {
    const raw = window.localStorage.getItem(interestsStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalInterests(userId: string, topics: string[]) {
  try {
    window.localStorage.setItem(
      interestsStorageKey(userId),
      JSON.stringify(topics)
    );
  } catch {
    // Ignore storage errors
  }
}

function computeStudyStreak(attempts: QuizAttempt[]): {
  streakDays: number;
  completedTodayCount: number;
} {
  if (attempts.length === 0) {
    return { streakDays: 0, completedTodayCount: 0 };
  }

  const dayStrings = new Set<string>();
  const todayStr = new Date().toISOString().slice(0, 10);
  let completedTodayCount = 0;

  for (const att of attempts) {
    const day = (att.completedAt || att.startedAt).slice(0, 10);
    dayStrings.add(day);
    if (day === todayStr) completedTodayCount += 1;
  }

  let streakDays = 0;
  const cursor = new Date();
  // If not completed today yet, allow streak anchored on yesterday so user doesn't lose streak mid-day
  if (!dayStrings.has(todayStr)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (true) {
    const key = cursor.toISOString().slice(0, 10);
    if (!dayStrings.has(key)) break;
    streakDays += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return { streakDays, completedTodayCount };
}

interface SignUpInput {
  name: string;
  email: string;
  password: string;
  role: string;
  bio: string;
  avatarColor?: string;
}

interface AuthResult {
  ok: boolean;
  message?: string;
  needsEmailConfirmation?: boolean;
}

interface QuizCraftContextValue {
  quizzes: Quiz[];
  currentUser: UserProfile | null;
  attempts: QuizAttempt[];
  savedQuizIds: string[];
  studyStreak: { streakDays: number; completedTodayCount: number };
  isReady: boolean;
  dbNotice: string | null;
  authModalOpen: boolean;
  authModalReason: string | null;
  interestsModalOpen: boolean;
  openAuthModal: (reason?: string) => void;
  closeAuthModal: () => void;
  openInterestsModal: () => void;
  closeInterestsModal: () => void;
  saveUserInterests: (topics: string[]) => Promise<void>;
  signInWithPassword: (email: string, password: string) => Promise<AuthResult>;
  signUpWithPassword: (input: SignUpInput) => Promise<AuthResult>;
  signInWithDemoAccount: () => Promise<AuthResult>;
  signOut: () => Promise<void>;
  updateProfile: (
    updates: Partial<
      Pick<
        UserProfile,
        "name" | "role" | "bio" | "avatarColor" | "avatarUrl" | "interests"
      >
    >
  ) => Promise<{ ok: boolean; message?: string }>;
  uploadAvatar: (
    file: File
  ) => Promise<{ url: string | null; message?: string }>;
  refreshQuizzes: () => Promise<void>;
  refreshUserData: (userId?: string) => Promise<void>;
  saveQuiz: (
    input: QuizSaveInput,
    existingQuizId?: string
  ) => Promise<{ quizId: string | null; error?: string }>;
  deleteQuiz: (quizId: string) => Promise<{ error?: string }>;
  toggleQuizStatus: (quizId: string) => Promise<{ error?: string }>;
  toggleSaveQuiz: (quizId: string) => Promise<void>;
}

const QuizCraftContext = createContext<QuizCraftContextValue | undefined>(
  undefined
);

async function ensureProfileForAuthUser(authUser: User): Promise<UserProfile> {
  let profileData: {
    id: string;
    name: string;
    email: string;
    role: string;
    bio?: string | null;
    avatar_color?: string | null;
    avatar_url?: string | null;
    interests?: string[] | null;
    created_at?: string | null;
  } | null = null;

  const { data: existing, error } = await supabase
    .from("profiles")
    .select(
      "id, name, email, role, bio, avatar_color, avatar_url, interests, created_at"
    )
    .eq("id", authUser.id)
    .maybeSingle();

  if (error) {
    const retry = await supabase
      .from("profiles")
      .select("id, name, email, role, bio, avatar_color, created_at")
      .eq("id", authUser.id)
      .maybeSingle();
    profileData = retry.data;
  } else {
    profileData = existing;
  }

  const localInterests = readLocalInterests(authUser.id);

  if (profileData) {
    const mergedInterests =
      Array.isArray(profileData.interests) && profileData.interests.length > 0
        ? profileData.interests
        : localInterests;

    return {
      id: profileData.id,
      name: profileData.name,
      email: profileData.email,
      role: profileData.role,
      bio: profileData.bio ?? "",
      avatarColor: profileData.avatar_color ?? "bg-blue-600",
      avatarUrl: profileData.avatar_url ?? null,
      interests: mergedInterests,
      joinedAt: (profileData.created_at ?? new Date().toISOString()).slice(
        0,
        10
      ),
    };
  }

  const fallbackName =
    (authUser.user_metadata?.name as string | undefined) ||
    authUser.email?.split("@")[0] ||
    "Learner";
  const fallbackRole =
    (authUser.user_metadata?.role as string | undefined) || "Student";

  const { data: inserted } = await supabase
    .from("profiles")
    .upsert({
      id: authUser.id,
      name: fallbackName,
      email: authUser.email ?? "",
      role: fallbackRole,
      bio: "Exploring community quizzes and sharing study sets.",
      avatar_color: "bg-blue-600",
    })
    .select("id, name, email, role, bio, avatar_color, created_at")
    .single();

  return {
    id: inserted?.id ?? authUser.id,
    name: inserted?.name ?? fallbackName,
    email: inserted?.email ?? authUser.email ?? "",
    role: inserted?.role ?? fallbackRole,
    bio: inserted?.bio ?? "",
    avatarColor: inserted?.avatar_color ?? "bg-blue-600",
    avatarUrl: null,
    interests: localInterests,
    joinedAt: (inserted?.created_at ?? new Date().toISOString()).slice(0, 10),
  };
}

export function QuizCraftProvider({ children }: { children: React.ReactNode }) {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [savedQuizIds, setSavedQuizIds] = useState<string[]>([]);
  const [isReady, setIsReady] = useState(false);
  const [dbNotice, setDbNotice] = useState<string | null>(null);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalReason, setAuthModalReason] = useState<string | null>(null);
  const [interestsModalOpen, setInterestsModalOpen] = useState(false);

  const refreshQuizzes = useCallback(async () => {
    const res = await fetchQuizzesFromSupabase();
    if (res.error) {
      setDbNotice(res.error);
    } else {
      setDbNotice(null);
      setQuizzes(res.quizzes);
    }
  }, []);

  const refreshUserData = useCallback(
    async (userIdOverride?: string) => {
      const targetId = userIdOverride ?? currentUser?.id;
      if (!targetId) {
        setAttempts([]);
        setSavedQuizIds([]);
        return;
      }
      const [userAttempts, savedIds] = await Promise.all([
        fetchUserAttemptsFromSupabase(targetId),
        fetchSavedQuizIdsFromSupabase(targetId),
      ]);
      setAttempts(userAttempts);
      setSavedQuizIds(savedIds);
    },
    [currentUser?.id]
  );

  const maybePromptInterests = useCallback((profile: UserProfile) => {
    if ((profile.interests ?? []).length > 0) return;
    try {
      const dismissed = window.localStorage.getItem(
        interestsDismissedKey(profile.id)
      );
      if (!dismissed) {
        setInterestsModalOpen(true);
      }
    } catch {
      // Ignore
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function bootstrap() {
      const [{ data: sessionData }, quizzesRes] = await Promise.all([
        supabase.auth.getSession(),
        fetchQuizzesFromSupabase(),
      ]);

      if (!active) return;

      if (quizzesRes.error) {
        setDbNotice(quizzesRes.error);
      } else {
        setQuizzes(quizzesRes.quizzes);
      }

      const authUser = sessionData.session?.user ?? null;
      if (authUser) {
        const profile = await ensureProfileForAuthUser(authUser);
        if (!active) return;
        setCurrentUser(profile);
        maybePromptInterests(profile);
        const [userAttempts, savedIds] = await Promise.all([
          fetchUserAttemptsFromSupabase(profile.id),
          fetchSavedQuizIdsFromSupabase(profile.id),
        ]);
        if (!active) return;
        setAttempts(userAttempts);
        setSavedQuizIds(savedIds);
      }

      setIsReady(true);
    }

    bootstrap();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!active) return;
      const authUser = session?.user ?? null;
      if (authUser) {
        const profile = await ensureProfileForAuthUser(authUser);
        if (!active) return;
        setCurrentUser(profile);
        maybePromptInterests(profile);
        const [userAttempts, savedIds] = await Promise.all([
          fetchUserAttemptsFromSupabase(profile.id),
          fetchSavedQuizIdsFromSupabase(profile.id),
        ]);
        if (!active) return;
        setAttempts(userAttempts);
        setSavedQuizIds(savedIds);
        await refreshQuizzes();
      } else {
        setCurrentUser(null);
        setAttempts([]);
        setSavedQuizIds([]);
        setInterestsModalOpen(false);
        await refreshQuizzes();
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [refreshQuizzes, maybePromptInterests]);

  const openAuthModal = useCallback((reason?: string) => {
    setAuthModalReason(reason ?? null);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalReason(null);
  }, []);

  const openInterestsModal = useCallback(() => {
    setInterestsModalOpen(true);
  }, []);

  const closeInterestsModal = useCallback(() => {
    if (currentUser) {
      try {
        window.localStorage.setItem(
          interestsDismissedKey(currentUser.id),
          "1"
        );
      } catch {
        // Ignore
      }
    }
    setInterestsModalOpen(false);
  }, [currentUser]);

  const saveUserInterests = useCallback(
    async (topics: string[]) => {
      if (!currentUser) return;
      writeLocalInterests(currentUser.id, topics);
      try {
        window.localStorage.setItem(
          interestsDismissedKey(currentUser.id),
          "1"
        );
      } catch {
        // Ignore
      }
      setCurrentUser((prev) => (prev ? { ...prev, interests: topics } : null));

      // Also persist to Supabase profiles.interests if column exists
      await supabase
        .from("profiles")
        .update({ interests: topics })
        .eq("id", currentUser.id);
    },
    [currentUser]
  );

  const signInWithPassword = useCallback(
    async (email: string, password: string): Promise<AuthResult> => {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        return { ok: false, message: error.message };
      }

      setAuthModalOpen(false);
      setAuthModalReason(null);
      return { ok: true };
    },
    []
  );

  const signUpWithPassword = useCallback(
    async (input: SignUpInput): Promise<AuthResult> => {
      const chosenColor =
        input.avatarColor ||
        AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)];

      const { data, error } = await supabase.auth.signUp({
        email: input.email.trim().toLowerCase(),
        password: input.password,
        options: {
          data: {
            name: input.name.trim(),
            role: input.role.trim() || "Student",
          },
        },
      });

      if (error) {
        return { ok: false, message: error.message };
      }

      if (data.user && data.session) {
        await supabase.from("profiles").upsert({
          id: data.user.id,
          name: input.name.trim(),
          email: input.email.trim().toLowerCase(),
          role: input.role.trim() || "Student",
          bio:
            input.bio.trim() ||
            "Exploring community quizzes and sharing study sets.",
          avatar_color: chosenColor,
        });
        setAuthModalOpen(false);
        setAuthModalReason(null);
        return { ok: true };
      }

      return {
        ok: true,
        needsEmailConfirmation: true,
        message:
          "Account created! Check your inbox for the confirmation link, then sign in.",
      };
    },
    []
  );

  const signInWithDemoAccount = useCallback(async (): Promise<AuthResult> => {
    const { error } = await supabase.auth.signInWithPassword({
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
    });
    if (error) {
      return { ok: false, message: error.message };
    }
    setAuthModalOpen(false);
    setAuthModalReason(null);
    return { ok: true };
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setCurrentUser(null);
    setAttempts([]);
    setSavedQuizIds([]);
    setInterestsModalOpen(false);
  }, []);

  const updateProfile = useCallback(
    async (
      updates: Partial<
        Pick<
          UserProfile,
          "name" | "role" | "bio" | "avatarColor" | "avatarUrl" | "interests"
        >
      >
    ): Promise<{ ok: boolean; message?: string }> => {
      if (!currentUser) {
        return { ok: false, message: "Please sign in first." };
      }

      const payload: Record<string, string | string[] | null> = {
        name: updates.name ?? currentUser.name,
        role: updates.role ?? currentUser.role,
        bio: updates.bio ?? currentUser.bio,
        avatar_color: updates.avatarColor ?? currentUser.avatarColor,
      };
      if (updates.avatarUrl !== undefined) {
        payload.avatar_url = updates.avatarUrl;
      }
      if (updates.interests !== undefined) {
        payload.interests = updates.interests;
        writeLocalInterests(currentUser.id, updates.interests);
      }

      const { error } = await supabase
        .from("profiles")
        .update(payload)
        .eq("id", currentUser.id);

      if (error) {
        return { ok: false, message: error.message };
      }

      setCurrentUser((prev) => (prev ? { ...prev, ...updates } : null));
      await refreshQuizzes();
      return { ok: true };
    },
    [currentUser, refreshQuizzes]
  );

  const uploadAvatar = useCallback(
    async (file: File): Promise<{ url: string | null; message?: string }> => {
      if (!currentUser) {
        return { url: null, message: "Please sign in first." };
      }

      const ext = file.name.split(".").pop()?.toLowerCase() || "png";
      const filePath = `${currentUser.id}/avatar-${Date.now()}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from(AVATAR_BUCKET)
        .upload(filePath, file, { upsert: true });

      if (uploadErr) {
        return { url: null, message: uploadErr.message };
      }

      const { data: urlData } = supabase.storage
        .from(AVATAR_BUCKET)
        .getPublicUrl(filePath);

      const publicUrl = urlData.publicUrl;
      const updateRes = await updateProfile({ avatarUrl: publicUrl });
      if (!updateRes.ok) {
        return { url: null, message: updateRes.message };
      }

      return { url: publicUrl };
    },
    [currentUser, updateProfile]
  );

  const saveQuiz = useCallback(
    async (
      input: QuizSaveInput,
      existingQuizId?: string
    ): Promise<{ quizId: string | null; error?: string }> => {
      if (!currentUser) {
        return { quizId: null, error: "Please sign in first." };
      }

      const res = await saveQuizToSupabase(
        input,
        currentUser.id,
        existingQuizId
      );
      if (res.quizId) {
        await refreshQuizzes();
      }
      return res;
    },
    [currentUser, refreshQuizzes]
  );

  const deleteQuiz = useCallback(
    async (quizId: string): Promise<{ error?: string }> => {
      const { error } = await deleteQuizFromSupabase(quizId);
      if (error) return { error: error.message };
      await refreshQuizzes();
      return {};
    },
    [refreshQuizzes]
  );

  const toggleQuizStatus = useCallback(
    async (quizId: string): Promise<{ error?: string }> => {
      const found = quizzes.find((q) => q.id === quizId);
      if (!found) return { error: "Quiz not found." };
      const nextStatus = found.status === "published" ? "draft" : "published";
      const { error } = await toggleQuizStatusInSupabase(quizId, nextStatus);
      if (error) return { error: error.message };
      await refreshQuizzes();
      return {};
    },
    [quizzes, refreshQuizzes]
  );

  const toggleSaveQuiz = useCallback(
    async (quizId: string) => {
      if (!currentUser) {
        openAuthModal("Sign in to bookmark quizzes to your study list.");
        return;
      }

      const isCurrentlySaved = savedQuizIds.includes(quizId);
      setSavedQuizIds((prev) =>
        isCurrentlySaved
          ? prev.filter((id) => id !== quizId)
          : [...prev, quizId]
      );

      const { error } = await toggleSavedQuizInSupabase(
        currentUser.id,
        quizId,
        !isCurrentlySaved
      );
      if (error) {
        setSavedQuizIds((prev) =>
          isCurrentlySaved
            ? [...prev, quizId]
            : prev.filter((id) => id !== quizId)
        );
      }
    },
    [currentUser, savedQuizIds, openAuthModal]
  );

  const studyStreak = useMemo(
    () => computeStudyStreak(attempts),
    [attempts]
  );

  return (
    <QuizCraftContext.Provider
      value={{
        quizzes,
        currentUser,
        attempts,
        savedQuizIds,
        studyStreak,
        isReady,
        dbNotice,
        authModalOpen,
        authModalReason,
        interestsModalOpen,
        openAuthModal,
        closeAuthModal,
        openInterestsModal,
        closeInterestsModal,
        saveUserInterests,
        signInWithPassword,
        signUpWithPassword,
        signInWithDemoAccount,
        signOut,
        updateProfile,
        uploadAvatar,
        refreshQuizzes,
        refreshUserData,
        saveQuiz,
        deleteQuiz,
        toggleQuizStatus,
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
