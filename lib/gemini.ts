import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const MODEL = "llama-3.3-70b-versatile";

const RETRY_DELAYS = [3000, 6000, 12000];

async function withRetry<T>(fn: () => Promise<T>, attempt = 0): Promise<T> {
  try {
    return await fn();
  } catch (err: unknown) {
    const isRateLimit =
      err instanceof Error &&
      (err.message.includes("429") || err.message.toLowerCase().includes("rate limit"));
    if (isRateLimit && attempt < RETRY_DELAYS.length) {
      await new Promise((r) => setTimeout(r, RETRY_DELAYS[attempt]));
      return withRetry(fn, attempt + 1);
    }
    throw err;
  }
}

export async function generateText(prompt: string, systemInstruction?: string): Promise<string> {
  return withRetry(async () => {
    const res = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        ...(systemInstruction ? [{ role: "system" as const, content: systemInstruction }] : []),
        { role: "user" as const, content: prompt },
      ],
    });
    return res.choices[0]?.message?.content ?? "";
  });
}

export async function generateStream(
  prompt: string,
  systemInstruction: string,
  onChunk: (chunk: string) => void
): Promise<void> {
  await withRetry(async () => {
    const stream = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system" as const, content: systemInstruction },
        { role: "user" as const, content: prompt },
      ],
      stream: true,
    });
    for await (const chunk of stream) {
      const text = chunk.choices[0]?.delta?.content ?? "";
      if (text) onChunk(text);
    }
  });
}
