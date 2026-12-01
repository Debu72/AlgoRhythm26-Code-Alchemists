import { NextResponse } from "next/server";
import { generateGeminiJson } from "@/lib/gemini";

interface QuizCandidate {
  id: string;
  title: string;
  subject: string;
  difficulty: string;
  description: string;
  estimatedMinutes: number;
}

interface RecommendRequest {
  interests: string[];
  attemptedSubjects?: string[];
  quizzes: QuizCandidate[];
}

interface GeminiRecommendPayload {
  recommendations: Array<{
    quizId: string;
    reason: string;
  }>;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as RecommendRequest;
    const interests = Array.isArray(body.interests) ? body.interests : [];
    const quizzes = Array.isArray(body.quizzes) ? body.quizzes : [];

    if (quizzes.length === 0) {
      return NextResponse.json({ recommendations: [] });
    }

    const prompt = `You are helping a student discover relevant community quizzes on QuizCraft.
Student's chosen interests: ${interests.length > 0 ? interests.join(", ") : "General curiosity"}
Subjects they recently practiced: ${(body.attemptedSubjects ?? []).join(", ") || "None yet"}

Available community quizzes (JSON):
${JSON.stringify(quizzes.slice(0, 25))}

Pick up to 4 quizzes that best fit the student's interests and encourage daily learning.
Return strictly valid JSON in this exact shape:
{
  "recommendations": [
    {
      "quizId": "exact quiz id from list",
      "reason": "Short warm 8-14 word student-friendly reason without technical jargon"
    }
  ]
}`;

    const aiRes = await generateGeminiJson<GeminiRecommendPayload>(prompt, 0.4);

    if (aiRes.data?.recommendations?.length) {
      const validIds = new Set(quizzes.map((q) => q.id));
      const filtered = aiRes.data.recommendations.filter((r) =>
        validIds.has(r.quizId)
      );
      if (filtered.length > 0) {
        return NextResponse.json({
          recommendations: filtered.slice(0, 4),
          source: "ai",
        });
      }
    }

    // Graceful deterministic fallback if AI is unavailable
    const lowered = interests.map((i) => i.toLowerCase());
    const scored = quizzes
      .map((q) => {
        const hay = `${q.subject} ${q.title} ${q.description}`.toLowerCase();
        const match = lowered.some((i) => hay.includes(i));
        return { quiz: q, score: match ? 2 : 1 };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);

    return NextResponse.json({
      recommendations: scored.map(({ quiz }) => ({
        quizId: quiz.id,
        reason: `Great ${quiz.estimatedMinutes}-minute ${quiz.subject.toLowerCase()} practice for today.`,
      })),
      source: "fallback",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to prepare recommendations right now." },
      { status: 400 }
    );
  }
}
