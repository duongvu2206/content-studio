"use client";

import { useState } from "react";

type Props = {
  content: string;
  onChange: (val: string) => void;
};

export default function FBPreview({ content, onChange }: Props) {
  const [mode, setMode] = useState<"preview" | "edit">("preview");
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  // Render: xuống dòng → <br>, emoji giữ nguyên
  function renderPreview(text: string) {
    return text.split("\n").map((line, i) => (
      <span key={i}>
        {line}
        <br />
      </span>
    ));
  }

  return (
    <div className="flex flex-col gap-3 h-full">
      {/* Tab bar */}
      <div className="flex items-center gap-2">
        <div className="flex border rounded-lg overflow-hidden text-sm">
          <button
            onClick={() => setMode("preview")}
            className={`px-3 py-1.5 ${mode === "preview" ? "bg-blue-600 text-white" : "hover:bg-gray-50"}`}
          >
            Xem trước
          </button>
          <button
            onClick={() => setMode("edit")}
            className={`px-3 py-1.5 border-l ${mode === "edit" ? "bg-blue-600 text-white" : "hover:bg-gray-50"}`}
          >
            Chỉnh sửa
          </button>
        </div>
        <div className="flex-1" />
        <button
          onClick={handleCopy}
          className={`text-sm px-3 py-1.5 rounded-lg border transition-colors ${
            copied ? "bg-green-600 text-white border-green-600" : "hover:bg-gray-50"
          }`}
        >
          {copied ? "Đã copy ✓" : "Copy để đăng FB"}
        </button>
      </div>

      {mode === "preview" ? (
        /* Giả lập giao diện FB post */
        <div className="flex-1 overflow-auto">
          <div className="max-w-[500px] mx-auto">
            {/* FB post card */}
            <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
              {/* Header giả lập */}
              <div className="flex items-center gap-3 p-4 border-b border-gray-100">
                <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-sm shrink-0">
                  P
                </div>
                <div>
                  <p className="font-semibold text-sm text-gray-900">Trang của bạn</p>
                  <p className="text-xs text-gray-500">Vừa xong · 🌐</p>
                </div>
                <div className="ml-auto">
                  <div className="w-6 h-6 text-gray-400">···</div>
                </div>
              </div>

              {/* Nội dung bài */}
              <div className="px-4 py-3">
                {content ? (
                  <p className="text-sm text-gray-900 leading-relaxed whitespace-pre-wrap font-sans">
                    {renderPreview(content)}
                  </p>
                ) : (
                  <p className="text-sm text-gray-400 italic">Nội dung bài viết sẽ hiện ở đây...</p>
                )}
              </div>

              {/* Footer giả lập */}
              <div className="px-4 pb-3 pt-1 border-t border-gray-100 mt-2">
                <div className="flex gap-4 text-xs text-gray-500">
                  <button className="flex items-center gap-1 hover:text-blue-600">👍 Thích</button>
                  <button className="flex items-center gap-1 hover:text-blue-600">💬 Bình luận</button>
                  <button className="flex items-center gap-1 hover:text-blue-600">↗ Chia sẻ</button>
                </div>
              </div>
            </div>

            <p className="text-xs text-gray-400 text-center mt-3">
              Preview — bố cục thực tế có thể khác tuỳ thiết bị
            </p>
          </div>
        </div>
      ) : (
        /* Chỉnh sửa plain text */
        <textarea
          className="flex-1 border rounded-xl p-4 text-sm font-sans leading-relaxed resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
          value={content}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Nội dung bài Facebook..."
          spellCheck={false}
        />
      )}
    </div>
  );
}
