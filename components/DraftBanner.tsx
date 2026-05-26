"use client";

import { useEffect, useState } from "react";
import { useStore } from "@/store/useStore";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";

export default function DraftBanner({
  articleId,
  onRestore,
}: {
  articleId: string;
  onRestore: (content: string) => void;
}) {
  const { loadDraft, clearDraft } = useStore();
  const [draft, setDraft] = useState<{ content: string; savedAt: number } | null>(null);

  useEffect(() => {
    const d = loadDraft(articleId);
    if (d) setDraft(d);
  }, [articleId, loadDraft]);

  if (!draft) return null;

  return (
    <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3 flex items-center justify-between text-sm">
      <div>
        <p className="font-medium text-amber-800">Tìm thấy bản nháp chưa lưu</p>
        <p className="text-amber-600 text-xs mt-0.5">
          Lưu lần cuối {formatDistanceToNow(draft.savedAt, { addSuffix: true, locale: vi })}
        </p>
      </div>
      <div className="flex gap-2 ml-4 shrink-0">
        <button
          onClick={() => {
            onRestore(draft.content);
            clearDraft(articleId);
            setDraft(null);
          }}
          className="bg-amber-600 text-white px-3 py-1.5 rounded-lg text-xs hover:bg-amber-700"
        >
          Khôi phục
        </button>
        <button
          onClick={() => {
            clearDraft(articleId);
            setDraft(null);
          }}
          className="border border-amber-300 px-3 py-1.5 rounded-lg text-xs text-amber-700 hover:bg-amber-100"
        >
          Bỏ qua
        </button>
      </div>
    </div>
  );
}
