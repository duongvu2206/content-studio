import { NextResponse } from "next/server";
import { generateText } from "@/lib/gemini";

export async function GET() {
  const key = process.env.GROQ_API_KEY;
  if (!key) return NextResponse.json({ error: "Thiếu GROQ_API_KEY trong .env.local" });

  try {
    const reply = await generateText("Trả lời đúng 1 từ: xin chào");
    return NextResponse.json({ ok: true, reply, keyPrefix: key.slice(0, 10) });
  } catch (err: unknown) {
    return NextResponse.json({
      ok: false,
      error: err instanceof Error ? err.message : String(err),
      keyPrefix: key.slice(0, 10),
    });
  }
}
