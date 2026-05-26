"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import CharacterCount from "@tiptap/extension-character-count";
import { marked } from "marked";
import { useStore } from "@/store/useStore";
import DraftBanner from "./DraftBanner";
import VersionHistory from "./VersionHistory";
import FBPreview from "./FBPreview";
import type { Article, ArticleMode, GenerateOptions, Product } from "@/types";

function mdToHtml(md: string): string {
  const result = marked.parse(md, { async: false });
  return typeof result === "string" ? result : md;
}

const AUTOSAVE_DELAY = 30000; // 30 giây

type Props = { article: Article; products: Product[] };

export default function ArticleEditor({ article, products }: Props) {
  const { updateArticleContent, saveVersion } = useStore();
  const [status, setStatus] = useState<"idle" | "generating" | "error">("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [showHistory, setShowHistory] = useState(false);
  const [regenerateSection, setRegenerateSection] = useState("");
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder: "Nội dung bài viết sẽ xuất hiện ở đây..." }),
      CharacterCount,
    ],
    content: article.content,
    editorProps: {
      attributes: { class: "prose prose-sm max-w-none focus:outline-none min-h-[400px] p-4" },
    },
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      scheduleAutosave(html);
    },
  });

  // Fix #2: autosave local draft mỗi 30s khi có thay đổi
  const scheduleAutosave = useCallback(
    (content: string) => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
      autosaveTimer.current = setTimeout(() => {
        updateArticleContent(article.id, content);
      }, AUTOSAVE_DELAY);
    },
    [article.id, updateArticleContent]
  );

  useEffect(() => {
    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    };
  }, []);

  // Đồng bộ khi article thay đổi từ bên ngoài (vd: restore version)
  useEffect(() => {
    if (!editor) return;
    const html = article.content.startsWith("<") ? article.content : mdToHtml(article.content);
    if (html !== editor.getHTML()) {
      editor.commands.setContent(html);
    }
  }, [article.content, editor]);

  async function handleGenerate() {
    if (!article.outline.trim()) {
      setErrorMsg("Cần có outline trước khi tạo bài.");
      return;
    }

    // Fix #4: lưu version trước khi AI ghi đè
    if (article.content.trim().length > 50) {
      saveVersion(article.id, "Trước khi tạo lại");
    }

    setStatus("generating");
    setErrorMsg("");

    const body = {
      topic: article.topic,
      mode: article.mode,
      outline: regenerateSection || article.outline,
      products: products.filter((p) => article.productIds.includes(p.id)),
      options: article.options,
    };

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.body) throw new Error("Không nhận được dữ liệu");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullText = "";

      editor?.commands.setContent("<p><em>Đang viết bài...</em></p>");

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        fullText += chunk;
      }

      if (article.mode === "facebook") {
        // FB: lưu plain text, không convert markdown
        updateArticleContent(article.id, fullText);
      } else {
        // SEO / Video: convert markdown → HTML
        const html = mdToHtml(fullText);
        editor?.commands.setContent(html);
        editor?.commands.focus("start");
        updateArticleContent(article.id, html);
      }
      setStatus("idle");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Lỗi không xác định";
      setErrorMsg(msg.includes("429") ? "Gemini đang bận, hệ thống sẽ tự thử lại. Vui lòng đợi..." : msg);
      setStatus("error");
    }
  }

  function handleSaveNow() {
    if (!editor) return;
    const content = editor.getHTML();
    updateArticleContent(article.id, content);
    saveVersion(article.id);
  }

  const wordCount = editor?.storage.characterCount.words() ?? 0;

  return (
    <div className="flex gap-4 h-full">
      {/* Editor chính */}
      <div className="flex-1 flex flex-col gap-3">
        <DraftBanner
          articleId={article.id}
          onRestore={(content) => editor?.commands.setContent(content)}
        />

        {/* Toolbar */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded capitalize">
            {article.mode === "seo" ? "Bài SEO" : article.mode === "facebook" ? "Facebook / Zalo" : "Kịch bản Video"}
          </span>
          <span className="text-xs text-gray-400">{wordCount} từ</span>
          <div className="flex-1" />

          <input
            className="text-xs border rounded px-2 py-1 w-48"
            placeholder="Chỉ tạo lại 1 phần..."
            value={regenerateSection}
            onChange={(e) => setRegenerateSection(e.target.value)}
          />
          <button
            onClick={handleGenerate}
            disabled={status === "generating"}
            className="text-sm bg-blue-600 text-white px-4 py-1.5 rounded-lg hover:bg-blue-700 disabled:opacity-60"
          >
            {status === "generating" ? "Đang tạo..." : "Tạo bài"}
          </button>
          <button
            onClick={handleSaveNow}
            className="text-sm border px-4 py-1.5 rounded-lg hover:bg-gray-50"
          >
            Lưu
          </button>
        </div>

        {errorMsg && (
          <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
            {errorMsg}
          </div>
        )}

        {/* Editor: FB dùng FBPreview, còn lại dùng TipTap */}
        {article.mode === "facebook" ? (
          <div className="flex-1 overflow-hidden">
            <FBPreview
              content={article.content}
              onChange={(val) => updateArticleContent(article.id, val)}
            />
          </div>
        ) : (
          <>
            <div className="flex-1 border rounded-xl bg-white overflow-auto">
              <EditorContent editor={editor} />
            </div>
            <button
              onClick={() => {
                const text = editor?.getText() ?? "";
                navigator.clipboard.writeText(text);
              }}
              className="text-xs text-gray-500 hover:text-gray-700 self-end"
            >
              Copy văn bản thuần
            </button>
          </>
        )}
      </div>

      {/* Sidebar: version history */}
      <div className="w-64 shrink-0">
        <button
          onClick={() => setShowHistory(!showHistory)}
          className="text-sm font-medium text-gray-600 hover:text-gray-900 mb-3 flex items-center gap-1"
        >
          {showHistory ? "▾" : "▸"} Lịch sử chỉnh sửa
        </button>
        {showHistory && <VersionHistory articleId={article.id} />}
      </div>
    </div>
  );
}
