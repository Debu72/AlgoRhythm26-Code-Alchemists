import { NextResponse } from "next/server";
import { generateGeminiJson } from "@/lib/gemini";

interface SuggestOptionsRequest {
  prompt: string;
  subject?: string;
  difficulty?: string;
}

interface GeminiOptionsPayload {
  options: string[];
  correctIndex: number;
  explanation: string;
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as SuggestOptionsRequest;
    const questionPrompt = (body.prompt ?? "").trim();

    if (questionPrompt.length < 6) {
      return NextResponse.json(
        { error: "Write a slightly longer question first." },
        { status: 400 }
      );
    }

    const prompt = `You are assisting an educator or student writing a multiple-choice quiz question.
Subject: ${body.subject || "General Knowledge"}
Level: ${body.difficulty || "Starter"}
Question: "${questionPrompt}"

Generate 4 clear, plausible multiple-choice options where exactly 1 is factually correct and 3 are believable distractors (shuffled—do NOT always make index 0 correct). Also write 1 short friendly study explanation (max 22 words).
Return strictly valid JSON in this exact shape:
{
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "correctIndex": 0,
  "explanation": "Short friendly explanation."
}`;

    const aiRes = await generateGeminiJson<GeminiOptionsPayload>(prompt, 0.7);

    if (
      !aiRes.data ||
      !Array.isArray(aiRes.data.options) ||
      aiRes.data.options.length < 2
    ) {
      return NextResponse.json(
        { error: "Could not suggest options right now. Try writing them manually!" },
        { status: 502 }
      );
    }

    const options = aiRes.data.options.slice(0, 4).map((o) => String(o).trim());
    while (options.length < 4) {
      options.push(`Choice ${options.length + 1}`);
    }

    const rawIdx = Number(aiRes.data.correctIndex);
    const correctIndex =
      Number.isInteger(rawIdx) && rawIdx >= 0 && rawIdx < options.length
        ? rawIdx
        : 0;

    return NextResponse.json({
      options,
      correctIndex,
      explanation: String(aiRes.data.explanation ?? "").trim(),
    });
  } catch {
    return NextResponse.json(
      { error: "Could not generate option ideas right now." },
      { status: 400 }
    );
  }
}
