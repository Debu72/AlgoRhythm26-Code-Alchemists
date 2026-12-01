"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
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

export const DEMO_EMAIL = "johndoe@example.com";
export const DEMO_SUPABASE_EMAIL = "johndoe.quizcraft@gmail.com";
export const DEMO_PASSWORD = "12345678";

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
  isReady: boolean;
  dbNotice: string | null;
  authModalOpen: boolean;
  authModalReason: string | null;
  openAuthModal: (reason?: string) => void;
  closeAuthModal: () => void;
  signInWithPassword: (email: string, password: string) => Promise<AuthResult>;
  signUpWithPassword: (input: SignUpInput) => Promise<AuthResult>;
  signInWithDemoAccount: () => Promise<AuthResult>;
  signOut: () => Promise<void>;
  updateProfile: (
    updates: Partial<Pick<UserProfile, "name" | "role" | "bio" | "avatarColor">>
  ) => Promise<{ ok: boolean; message?: string }>;
  refreshQuizzes: () => Promise<void>;
  refreshUserData: (userId?: string) => Promise<void>;
  saveQuiz: (
    input: QuizSaveInput,
    existingQuizId?: string
  ) => Promise<{ quizId: string | null; error?: string }>;
  deleteQuiz: (quizId: string) => Promise<{ error?: string }>;
  toggleQuizStatus: (quizId: string) => Promise<{ error?: string }>;
  toggleSaveQuiz: (quizId: string) => Promise<void>;
  seedStarterQuizzes: () => Promise<{ ok: boolean; error?: string }>;
}

const QuizCraftContext = createContext<QuizCraftContextValue | undefined>(
  undefined
);

async function ensureProfileForAuthUser(authUser: User): Promise<UserProfile> {
  const { data: existing } = await supabase
    .from("profiles")
    .select("id, name, email, role, bio, avatar_color, created_at")
    .eq("id", authUser.id)
    .maybeSingle();

  if (existing) {
    return {
      id: existing.id,
      name: existing.name,
      email: existing.email,
      role: existing.role,
      bio: existing.bio ?? "",
      avatarColor: existing.avatar_color ?? "bg-blue-600",
      joinedAt: (existing.created_at ?? new Date().toISOString()).slice(0, 10),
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

  const refreshQuizzes = useCallback(async () => {
    const res = await fetchQuizzesFromSupabase();
    if (res.error) {
      setDbNotice(res.error);
    } else {
      setDbNotice(null);
      setQuizzes(res.quizzes);
    }
  }, []);

  const refreshUserData = useCallback(async (userIdOverride?: string) => {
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
  }, [currentUser?.id]);

  // Initial load + auth listener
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
        await refreshQuizzes();
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [refreshQuizzes]);

  const openAuthModal = useCallback((reason?: string) => {
    setAuthModalReason(reason ?? null);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
    setAuthModalReason(null);
  }, []);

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
        await supabase
          .from("profiles")
          .upsert({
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
    // 1. Try signing in directly with johndoe@example.com (works if created via Supabase Dashboard)
    const primaryTry = await supabase.auth.signInWithPassword({
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
    });

    if (!primaryTry.error) {
      setAuthModalOpen(false);
      setAuthModalReason(null);
      return { ok: true };
    }

    // 2. Fallback to valid-domain demo account (Supabase blocks @example.com on client signUp)
    const fallbackSignIn = await supabase.auth.signInWithPassword({
      email: DEMO_SUPABASE_EMAIL,
      password: DEMO_PASSWORD,
    });

    if (!fallbackSignIn.error) {
      setAuthModalOpen(false);
      setAuthModalReason(null);
      return { ok: true };
    }

    // 3. Auto-create the valid-domain demo account if it doesn't exist yet
    const signUpRes = await supabase.auth.signUp({
      email: DEMO_SUPABASE_EMAIL,
      password: DEMO_PASSWORD,
      options: {
        data: {
          name: "John Doe",
          role: "Student",
        },
      },
    });

    if (signUpRes.error) {
      const msg = signUpRes.error.message.toLowerCase();
      if (msg.includes("rate limit")) {
        return {
          ok: false,
          message:
            "Supabase email rate limit reached. In Supabase Dashboard → Authentication → Users, click 'Add user' to create johndoe@example.com (password: 12345678) with Auto Confirm enabled, or disable 'Confirm email' under Authentication → Providers → Email.",
        };
      }
      return { ok: false, message: signUpRes.error.message };
    }

    if (signUpRes.data.user && signUpRes.data.session) {
      await supabase.from("profiles").upsert({
        id: signUpRes.data.user.id,
        name: "John Doe",
        email: DEMO_EMAIL,
        role: "Student",
        bio: "Demo student exploring QuizCraft community quizzes.",
        avatar_color: "bg-blue-600",
      });
      setAuthModalOpen(false);
      setAuthModalReason(null);
      return { ok: true };
    }

    return {
      ok: false,
      needsEmailConfirmation: true,
      message:
        "Email confirmation is enabled in your Supabase Auth settings. Turn OFF 'Confirm email' under Authentication → Providers → Email, or add johndoe@example.com directly in Authentication → Users.",
    };
  }, []);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setCurrentUser(null);
    setAttempts([]);
    setSavedQuizIds([]);
  }, []);

  const updateProfile = useCallback(
    async (
      updates: Partial<
        Pick<UserProfile, "name" | "role" | "bio" | "avatarColor">
      >
    ): Promise<{ ok: boolean; message?: string }> => {
      if (!currentUser) {
        return { ok: false, message: "Please sign in first." };
      }

      const { error } = await supabase
        .from("profiles")
        .update({
          name: updates.name ?? currentUser.name,
          role: updates.role ?? currentUser.role,
          bio: updates.bio ?? currentUser.bio,
          avatar_color: updates.avatarColor ?? currentUser.avatarColor,
        })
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
        // Revert if save failed
        setSavedQuizIds((prev) =>
          isCurrentlySaved
            ? [...prev, quizId]
            : prev.filter((id) => id !== quizId)
        );
      }
    },
    [currentUser, savedQuizIds, openAuthModal]
  );

  const seedStarterQuizzes = useCallback(async (): Promise<{
    ok: boolean;
    error?: string;
  }> => {
    if (!currentUser) {
      return { ok: false, error: "Please sign in first." };
    }

    const starters: QuizSaveInput[] = [
      {
        title: "Inside the Living Cell",
        description:
          "A friendly tour through cell parts, energy makers, and how plants and animals keep life running.",
        subject: "Science",
        difficulty: "Starter",
        estimatedMinutes: 4,
        status: "published",
        questions: [
          {
            prompt:
              "Which part of the cell turns food molecules into usable energy and is often called the cell's powerhouse?",
            options: ["Nucleus", "Mitochondria", "Ribosome", "Golgi body"],
            correctIndex: 1,
            explanation:
              "Mitochondria convert nutrients into usable cellular energy (ATP).",
          },
          {
            prompt:
              "What extra outer layer gives plant cells their firm, boxy shape compared to animal cells?",
            options: [
              "Cell wall",
              "Cytoplasm",
              "Nuclear membrane",
              "Vacuole lining",
            ],
            correctIndex: 0,
            explanation:
              "Plant cells have a sturdy cell wall made of cellulose outside the cell membrane.",
          },
          {
            prompt:
              "Where inside a plant cell does photosynthesis capture sunlight to make sugar?",
            options: ["Lysosome", "Chloroplast", "Centriole", "Ribosome"],
            correctIndex: 1,
            explanation:
              "Chloroplasts contain chlorophyll, which absorbs light energy to build glucose.",
          },
        ],
      },
      {
        title: "Everyday Geometry & Angles",
        description:
          "Sharpen your intuition on triangles, circles, and smart shortcuts without needing a calculator.",
        subject: "Mathematics",
        difficulty: "Starter",
        estimatedMinutes: 5,
        status: "published",
        questions: [
          {
            prompt:
              "If two angles inside a triangle measure 45° and 65°, what is the third angle?",
            options: ["60°", "70°", "75°", "80°"],
            correctIndex: 1,
            explanation:
              "Interior angles of a flat triangle add up to 180°. 180 − (45 + 65) = 70°.",
          },
          {
            prompt:
              "What do we call a straight line segment passing through the center of a circle from edge to edge?",
            options: ["Radius", "Chord", "Diameter", "Tangent"],
            correctIndex: 2,
            explanation:
              "The diameter passes through the center and equals twice the radius.",
          },
          {
            prompt:
              "How many degrees are in a full turn all the way around a point?",
            options: ["180°", "270°", "360°", "400°"],
            correctIndex: 2,
            explanation: "A complete circle rotation equals 360°.",
          },
        ],
      },
      {
        title: "Crossroads of the Silk Road",
        description:
          "Trade routes, inventions, and ideas that connected Asia, the Middle East, and Europe.",
        subject: "History",
        difficulty: "Intermediate",
        estimatedMinutes: 4,
        status: "published",
        questions: [
          {
            prompt:
              "Which valuable craft secret traveled west from China along the Silk Road and transformed bookmaking?",
            options: [
              "Papermaking",
              "Bronze casting",
              "Glassblowing",
              "Olive pressing",
            ],
            correctIndex: 0,
            explanation:
              "Papermaking spread from China through Central Asia and made books far more accessible.",
          },
          {
            prompt:
              "Which Central Asian oasis city became famous for its turquoise-domed learning centers and bazaars?",
            options: ["Samarkand", "Carthage", "Athens", "Kyoto"],
            correctIndex: 0,
            explanation:
              "Samarkand sat at the crossroads of Silk Road trade between China, Persia, and India.",
          },
          {
            prompt:
              "Which domesticated animal was prized for carrying heavy loads across the Taklamakan Desert?",
            options: [
              "Bactrian two-humped camel",
              "Mountain llama",
              "Draft horse",
              "Water buffalo",
            ],
            correctIndex: 0,
            explanation:
              "Bactrian camels withstand scorching heat and freezing desert winters.",
          },
        ],
      },
    ];

    for (const item of starters) {
      const res = await saveQuizToSupabase(item, currentUser.id);
      if (res.error) {
        return { ok: false, error: res.error };
      }
    }

    await refreshQuizzes();
    return { ok: true };
  }, [currentUser, refreshQuizzes]);

  return (
    <QuizCraftContext.Provider
      value={{
        quizzes,
        currentUser,
        attempts,
        savedQuizIds,
        isReady,
        dbNotice,
        authModalOpen,
        authModalReason,
        openAuthModal,
        closeAuthModal,
        signInWithPassword,
        signUpWithPassword,
        signInWithDemoAccount,
        signOut,
        updateProfile,
        refreshQuizzes,
        refreshUserData,
        saveQuiz,
        deleteQuiz,
        toggleQuizStatus,
        toggleSaveQuiz,
        seedStarterQuizzes,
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
