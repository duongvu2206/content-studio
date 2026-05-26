"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Article, ArticleVersion, Product } from "@/types";

const MAX_VERSIONS = 5;
const DRAFT_KEY_PREFIX = "draft_";

// --- helpers ---
function saveDraftLocally(articleId: string, content: string) {
  try {
    localStorage.setItem(`${DRAFT_KEY_PREFIX}${articleId}`, JSON.stringify({ content, savedAt: Date.now() }));
  } catch {}
}

function loadDraftLocally(articleId: string): { content: string; savedAt: number } | null {
  try {
    const raw = localStorage.getItem(`${DRAFT_KEY_PREFIX}${articleId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function clearDraftLocally(articleId: string) {
  try {
    localStorage.removeItem(`${DRAFT_KEY_PREFIX}${articleId}`);
  } catch {}
}

function addVersion(versions: ArticleVersion[], content: string, label?: string): ArticleVersion[] {
  const newVersion: ArticleVersion = {
    id: crypto.randomUUID(),
    content,
    savedAt: Date.now(),
    label,
  };
  const updated = [newVersion, ...versions];
  return updated.slice(0, MAX_VERSIONS); // giữ tối đa 5 phiên bản
}

// --- store ---
type StoreState = {
  products: Product[];
  articles: Article[];
  activeArticleId: string | null;

  // Products
  addProduct: (product: Omit<Product, "id" | "createdAt" | "updatedAt">) => Product;
  updateProduct: (id: string, data: Partial<Product>) => void;
  deleteProduct: (id: string) => void;

  // Articles
  createArticle: (data: Omit<Article, "id" | "versions" | "createdAt" | "updatedAt">) => Article;
  updateArticleMeta: (id: string, data: Pick<Article, "title" | "topic" | "mode" | "outline" | "productIds" | "options">) => void;
  updateArticleContent: (id: string, content: string) => void;
  saveVersion: (id: string, label?: string) => void;
  restoreVersion: (articleId: string, versionId: string) => void;
  deleteArticle: (id: string) => void;
  setActiveArticle: (id: string | null) => void;

  // Draft (Fix #2)
  saveDraft: (articleId: string, content: string) => void;
  loadDraft: (articleId: string) => { content: string; savedAt: number } | null;
  clearDraft: (articleId: string) => void;
};

export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      products: [],
      articles: [],
      activeArticleId: null,

      addProduct: (data) => {
        const product: Product = {
          ...data,
          id: crypto.randomUUID(),
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        set((s) => ({ products: [...s.products, product] }));
        return product;
      },

      updateProduct: (id, data) =>
        set((s) => ({
          products: s.products.map((p) =>
            p.id === id ? { ...p, ...data, updatedAt: Date.now() } : p
          ),
        })),

      deleteProduct: (id) =>
        set((s) => ({ products: s.products.filter((p) => p.id !== id) })),

      createArticle: (data) => {
        const article: Article = {
          ...data,
          id: crypto.randomUUID(),
          versions: [],
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        set((s) => ({ articles: [...s.articles, article], activeArticleId: article.id }));
        return article;
      },

      updateArticleMeta: (id, data) =>
        set((s) => ({
          articles: s.articles.map((a) =>
            a.id === id ? { ...a, ...data, updatedAt: Date.now() } : a
          ),
        })),

      updateArticleContent: (id, content) => {
        set((s) => ({
          articles: s.articles.map((a) =>
            a.id === id ? { ...a, content, updatedAt: Date.now() } : a
          ),
        }));
        // Fix #2: đồng thời lưu draft local phòng mất mạng
        saveDraftLocally(id, content);
      },

      saveVersion: (id, label) => {
        const article = get().articles.find((a) => a.id === id);
        if (!article) return;
        const versions = addVersion(article.versions, article.content, label);
        set((s) => ({
          articles: s.articles.map((a) =>
            a.id === id ? { ...a, versions, updatedAt: Date.now() } : a
          ),
        }));
        // Bài đã được lưu version → xóa draft local
        clearDraftLocally(id);
      },

      restoreVersion: (articleId, versionId) => {
        const article = get().articles.find((a) => a.id === articleId);
        if (!article) return;
        const version = article.versions.find((v) => v.id === versionId);
        if (!version) return;
        // Lưu bản hiện tại vào version trước khi restore
        const versions = addVersion(article.versions, article.content, "Trước khi khôi phục");
        set((s) => ({
          articles: s.articles.map((a) =>
            a.id === articleId
              ? { ...a, content: version.content, versions, updatedAt: Date.now() }
              : a
          ),
        }));
      },

      deleteArticle: (id) =>
        set((s) => ({
          articles: s.articles.filter((a) => a.id !== id),
          activeArticleId: s.activeArticleId === id ? null : s.activeArticleId,
        })),

      setActiveArticle: (id) => set({ activeArticleId: id }),

      // Fix #2: draft helpers
      saveDraft: saveDraftLocally,
      loadDraft: loadDraftLocally,
      clearDraft: clearDraftLocally,
    }),
    {
      name: "content-studio-store",
      // Chỉ persist products và articles, không persist UI state
      partialize: (state) => ({
        products: state.products,
        articles: state.articles,
      }),
    }
  )
);
