"use client";

import { useStore } from "@/store/useStore";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";

export default function VersionHistory({ articleId }: { articleId: string }) {
  const { articles, saveVersion, restoreVersion } = useStore();
  const article = articles.find((a) => a.id === articleId);
  if (!article) return null;

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-gray-700">Lịch sử ({article.versions.length}/5)</h3>
        <button
          onClick={() => saveVersion(articleId)}
          className="text-xs bg-green-600 text-white px-2.5 py-1 rounded hover:bg-green-700"
        >
          Lưu phiên bản
        </button>
      </div>

      {article.versions.length === 0 ? (
        <p className="text-xs text-gray-400">Bấm "Lưu phiên bản" để lưu bản hiện tại trước khi AI chỉnh sửa.</p>
      ) : (
        <div className="space-y-2">
          {article.versions.map((v) => (
            <div key={v.id} className="border rounded-lg p-3 text-xs bg-gray-50">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-700">{v.label || "Phiên bản đã lưu"}</p>
                  <p className="text-gray-400 mt-0.5">
                    {formatDistanceToNow(v.savedAt, { addSuffix: true, locale: vi })}
                  </p>
                </div>
                <button
                  onClick={() => restoreVersion(articleId, v.id)}
                  className="text-blue-600 hover:underline ml-3 shrink-0"
                >
                  Khôi phục
                </button>
              </div>
              <p className="text-gray-500 mt-1.5 line-clamp-2">{v.content.slice(0, 120)}...</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
