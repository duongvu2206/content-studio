import { NextRequest, NextResponse } from "next/server";
import { generateText } from "@/lib/gemini";
import { buildOutlinePrompt } from "@/lib/prompts";
import type { Product } from "@/types";

export async function POST(req: NextRequest) {
  try {
    const { topic, products }: { topic: string; products: Product[] } = await req.json();

    if (!topic?.trim()) {
      return NextResponse.json({ error: "Thiếu topic" }, { status: 400 });
    }

    const prompt = buildOutlinePrompt(topic, products);
    const outline = await generateText(prompt);

    return NextResponse.json({ outline });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Lỗi không xác định";
    const status = message.includes("429") ? 429 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
