"use client";

import { useState } from "react";
import { useStore } from "@/store/useStore";
import ProductManager from "@/components/ProductManager";
import ArticleEditor from "@/components/ArticleEditor";
import type { ArticleMode, GenerateOptions } from "@/types";

const MODES: { value: ArticleMode; label: string }[] = [
  { value: "seo", label: "Bài SEO" },
  { value: "facebook", label: "Facebook / Zalo" },
  { value: "video-script", label: "Kịch bản Video" },
];

export default function Home() {
  const { products, articles, createArticle, updateArticleMeta, deleteArticle, activeArticleId, setActiveArticle } = useStore();
  const [tab, setTab] = useState<"write" | "products">("write");

  // Form tạo/chỉnh bài
  const [showNewForm, setShowNewForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null); // null = tạo mới
  const [newTopic, setNewTopic] = useState("");
  const [newMode, setNewMode] = useState<ArticleMode>("seo");
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [outline, setOutline] = useState("");
  const [loadingOutline, setLoadingOutline] = useState(false);
  const [options, setOptions] = useState<GenerateOptions>({
    length: "medium",
    keywords: [],
    hashtags: false,
  });
  const [keywordInput, setKeywordInput] = useState("");

  function openEditForm(articleId: string) {
    const a = articles.find((x) => x.id === articleId);
    if (!a) return;
    setEditingId(articleId);
    setNewTopic(a.topic);
    setNewMode(a.mode);
    setSelectedProductIds(a.productIds);
    setOutline(a.outline);
    setOptions(a.options);
    setShowNewForm(true);
  }

  function openNewForm() {
    setEditingId(null);
    setNewTopic("");
    setNewMode("seo");
    setSelectedProductIds([]);
    setOutline("");
    setOptions({ length: "medium", keywords: [], hashtags: false });
    setShowNewForm(true);
  }

  const activeArticle = articles.find((a) => a.id === activeArticleId);

  async function handleGenerateOutline() {
    if (!newTopic.trim()) return;
    setLoadingOutline(true);
    setOutline("");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: newTopic,
          products: products.filter((p) => selectedProductIds.includes(p.id)),
        }),
      });
      const data = await res.json();
      if (data.error) {
        setOutline(`[Lỗi: ${data.error}]`);
      } else {
        setOutline(data.outline ?? "");
      }
    } catch {
      setOutline("[Lỗi kết nối — kiểm tra lại API key trong .env.local]");
    } finally {
      setLoadingOutline(false);
    }
  }

  function handleSaveForm() {
    if (!newTopic.trim() || !outline.trim()) return;
    if (editingId) {
      updateArticleMeta(editingId, {
        title: newTopic,
        topic: newTopic,
        mode: newMode,
        outline,
        productIds: selectedProductIds,
        options,
      });
    } else {
      createArticle({
        title: newTopic,
        topic: newTopic,
        mode: newMode,
        outline,
        content: "",
        productIds: selectedProductIds,
        options,
      });
    }
    setShowNewForm(false);
    setEditingId(null);
  }

  return (
    <div className="flex h-screen bg-gray-50 font-sans text-gray-900">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r flex flex-col shrink-0">
        <div className="p-4 border-b">
          <h1 className="font-bold text-base">Content Studio</h1>
          <p className="text-xs text-gray-500 mt-0.5">SEO · Facebook · Video</p>
        </div>

        <nav className="flex border-b">
          {(["write", "products"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-2 text-sm ${tab === t ? "border-b-2 border-blue-600 font-medium" : "text-gray-500"}`}
            >
              {t === "write" ? "Bài viết" : "Sản phẩm"}
            </button>
          ))}
        </nav>

        {tab === "write" && (
          <div className="flex-1 overflow-y-auto p-3 space-y-1">
            <button
              onClick={() => openNewForm()}
              className="w-full text-left px-3 py-2 text-sm text-blue-600 rounded-lg hover:bg-blue-50"
            >
              + Bài viết mới
            </button>
            {articles.map((a) => (
              <div
                key={a.id}
                className={`group flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer text-sm ${
                  a.id === activeArticleId ? "bg-blue-50 text-blue-700 font-medium" : "hover:bg-gray-100"
                }`}
                onClick={() => setActiveArticle(a.id)}
              >
                <span className="truncate flex-1">{a.title || "Bài không tên"}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteArticle(a.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 text-red-400 ml-1 hover:text-red-600"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === "products" && (
          <div className="flex-1 overflow-y-auto p-3">
            <p className="text-xs text-gray-400 mb-3">
              Sản phẩm ở đây sẽ được AI dùng đúng thông số khi viết bài.
            </p>
            <ProductManager />
          </div>
        )}
      </aside>

      {/* Main */}
      <main className="flex-1 overflow-hidden flex flex-col">
        {showNewForm ? (
          <div className="flex-1 overflow-y-auto p-6 max-w-2xl mx-auto w-full">
            <h2 className="text-lg font-semibold mb-5">{editingId ? "Chỉnh yêu cầu bài viết" : "Tạo bài viết mới"}</h2>

            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium">Chủ đề *</label>
                <input
                  className="w-full border rounded-lg px-3 py-2 mt-1 text-sm"
                  placeholder="VD: Cách vệ sinh laptop đúng cách tại nhà"
                  value={newTopic}
                  onChange={(e) => setNewTopic(e.target.value)}
                />
              </div>

              <div>
                <label className="text-sm font-medium">Loại bài</label>
                <div className="flex gap-2 mt-1">
                  {MODES.map((m) => (
                    <button
                      key={m.value}
                      onClick={() => setNewMode(m.value)}
                      className={`px-3 py-1.5 rounded-lg text-sm border ${
                        newMode === m.value ? "bg-blue-600 text-white border-blue-600" : "hover:bg-gray-50"
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
              </div>

              {products.length > 0 && (
                <div>
                  <label className="text-sm font-medium">Sản phẩm liên quan (AI sẽ dùng thông số này)</label>
                  <div className="mt-1 space-y-1">
                    {products.map((p) => (
                      <label key={p.id} className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="checkbox"
                          checked={selectedProductIds.includes(p.id)}
                          onChange={(e) =>
                            setSelectedProductIds((ids) =>
                              e.target.checked ? [...ids, p.id] : ids.filter((id) => id !== p.id)
                            )
                          }
                        />
                        <span>{p.name}</span>
                        <span className="text-xs text-gray-400">({p.category})</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium">Độ dài</label>
                  <select
                    className="w-full border rounded-lg px-3 py-2 mt-1 text-sm"
                    value={options.length}
                    onChange={(e) => setOptions((o) => ({ ...o, length: e.target.value as GenerateOptions["length"] }))}
                  >
                    <option value="short">Ngắn</option>
                    <option value="medium">Vừa</option>
                    <option value="long">Dài</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm font-medium">Đối tượng đọc</label>
                  <input
                    className="w-full border rounded-lg px-3 py-2 mt-1 text-sm"
                    placeholder="VD: người dùng văn phòng"
                    value={options.audience ?? ""}
                    onChange={(e) => setOptions((o) => ({ ...o, audience: e.target.value }))}
                  />
                </div>
              </div>

              {newMode === "seo" && (
                <div>
                  <label className="text-sm font-medium">Từ khóa SEO</label>
                  <div className="flex gap-2 mt-1">
                    <input
                      className="flex-1 border rounded-lg px-3 py-2 text-sm"
                      placeholder="Nhập từ khóa, nhấn Enter để thêm"
                      value={keywordInput}
                      onChange={(e) => setKeywordInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && keywordInput.trim()) {
                          setOptions((o) => ({ ...o, keywords: [...(o.keywords ?? []), keywordInput.trim()] }));
                          setKeywordInput("");
                        }
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {(options.keywords ?? []).map((k) => (
                      <span
                        key={k}
                        className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full cursor-pointer"
                        onClick={() => setOptions((o) => ({ ...o, keywords: o.keywords?.filter((x) => x !== k) }))}
                      >
                        {k} ×
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {newMode === "facebook" && (
                <div className="space-y-3">
                  <div>
                    <label className="text-sm font-medium">Loại bài Facebook</label>
                    <div className="grid grid-cols-2 gap-2 mt-1">
                      {([
                        { value: "education", label: "🎓 Giáo dục", desc: "Chia sẻ kiến thức, xây uy tín" },
                        { value: "casestudy", label: "📖 Kể chuyện thực tế", desc: "Case study, câu chuyện khách hàng" },
                        { value: "warning", label: "⚠️ Cảnh báo", desc: "Viral, dễ share" },
                        { value: "softsell", label: "💬 Bán hàng mềm", desc: "Chốt đơn tự nhiên" },
                      ] as const).map((t) => (
                        <button
                          key={t.value}
                          onClick={() => setOptions((o) => ({ ...o, fbType: t.value }))}
                          className={`text-left px-3 py-2 rounded-lg border text-sm transition-colors ${
                            (options.fbType ?? "education") === t.value
                              ? "bg-blue-600 text-white border-blue-600"
                              : "hover:bg-gray-50 border-gray-200"
                          }`}
                        >
                          <div className="font-medium">{t.label}</div>
                          <div className={`text-xs mt-0.5 ${(options.fbType ?? "education") === t.value ? "text-blue-100" : "text-gray-400"}`}>
                            {t.desc}
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={options.hashtags ?? false}
                      onChange={(e) => setOptions((o) => ({ ...o, hashtags: e.target.checked }))}
                    />
                    Thêm hashtag cuối bài
                  </label>
                </div>
              )}

              {newMode === "video-script" && (
                <div>
                  <label className="text-sm font-medium">Thời lượng video (giây)</label>
                  <input
                    type="number"
                    className="w-full border rounded-lg px-3 py-2 mt-1 text-sm"
                    value={options.videoDuration ?? 60}
                    onChange={(e) => setOptions((o) => ({ ...o, videoDuration: Number(e.target.value) }))}
                  />
                </div>
              )}

              <div>
                <label className="text-sm font-medium">Yêu cầu thêm</label>
                <textarea
                  className="w-full border rounded-lg px-3 py-2 mt-1 text-sm"
                  rows={2}
                  placeholder="VD: tránh dùng từ 'tuyệt vời', thêm ví dụ thực tế..."
                  value={options.extraInstructions ?? ""}
                  onChange={(e) => setOptions((o) => ({ ...o, extraInstructions: e.target.value }))}
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium">Dàn ý *</label>
                  <button
                    onClick={handleGenerateOutline}
                    disabled={!newTopic.trim() || loadingOutline}
                    className="text-xs text-blue-600 hover:underline disabled:opacity-50"
                  >
                    {loadingOutline ? "⏳ Đang tạo (~10s)..." : "AI tạo dàn ý"}
                  </button>
                </div>
                <textarea
                  className="w-full border rounded-lg px-3 py-2 mt-1 text-sm font-mono"
                  rows={8}
                  placeholder="AI sẽ tạo dàn ý, bạn có thể chỉnh sửa trước khi viết..."
                  value={outline}
                  onChange={(e) => setOutline(e.target.value)}
                />
              </div>

              <div className="flex gap-2 justify-end pt-2">
                <button
                  onClick={() => {
                    setShowNewForm(false);
                    setEditingId(null);
                  }}
                  className="px-4 py-2 border rounded-lg text-sm hover:bg-gray-50"
                >
                  Hủy
                </button>
                <button
                  onClick={handleSaveForm}
                  disabled={!newTopic.trim() || !outline.trim()}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 disabled:opacity-60"
                >
                  {editingId ? "Lưu thay đổi" : "Tạo bài & mở editor"}
                </button>
              </div>
            </div>
          </div>
        ) : activeArticle ? (
          <div className="flex-1 overflow-hidden flex flex-col p-4 gap-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium truncate flex-1 text-gray-700">{activeArticle.title}</span>
              <button
                onClick={() => openEditForm(activeArticle.id)}
                className="text-xs px-3 py-1.5 border rounded-lg hover:bg-gray-50 shrink-0"
              >
                Chỉnh yêu cầu
              </button>
            </div>
            <div className="flex-1 overflow-hidden">
              <ArticleEditor article={activeArticle} products={products} />
            </div>
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400">
            <div className="text-center">
              <p className="text-lg mb-2">Chọn bài viết hoặc tạo mới</p>
              <button
                onClick={() => openNewForm()}
                className="text-sm text-blue-600 hover:underline"
              >
                + Bài viết mới
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
