import { NextRequest } from "next/server";
import { generateStream } from "@/lib/gemini";
import { buildSeoPrompt, buildFacebookPrompt, buildVideoScriptPrompt } from "@/lib/prompts";
import type { GenerateRequest } from "@/types";

const SYSTEM = `Bạn là chuyên gia viết nội dung tiếng Việt về sửa chữa laptop, PC và lắp đặt camera AI.
Viết tự nhiên, dễ hiểu. Khi đề cập thông số kỹ thuật, CHỈ dùng thông số đã được cung cấp.`;

export async function POST(req: NextRequest) {
  const body: GenerateRequest = await req.json();

  const promptMap = {
    seo: buildSeoPrompt,
    facebook: buildFacebookPrompt,
    "video-script": buildVideoScriptPrompt,
  };

  const buildPrompt = promptMap[body.mode];
  if (!buildPrompt) {
    return new Response(JSON.stringify({ error: "Mode không hợp lệ" }), { status: 400 });
  }

  const prompt = buildPrompt(body);

  // Stream response — client nhận từng chunk ngay lập tức
  const stream = new ReadableStream({
    async start(controller) {
      try {
        await generateStream(prompt, SYSTEM, (chunk) => {
          controller.enqueue(new TextEncoder().encode(chunk));
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : "Lỗi server";
        controller.enqueue(new TextEncoder().encode(`\n\n[LỖI: ${msg}]`));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
