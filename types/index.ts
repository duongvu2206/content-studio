export type ArticleMode = "seo" | "facebook" | "video-script";

export type Product = {
  id: string;
  name: string;
  category: string;
  specs: Record<string, string>; // { "CPU": "i7-14700K", "RAM": "16GB", ... }
  notes?: string;
  createdAt: number;
  updatedAt: number;
};

export type ArticleVersion = {
  id: string;
  content: string;
  savedAt: number;
  label?: string;
};

export type Article = {
  id: string;
  title: string;
  topic: string;
  mode: ArticleMode;
  outline: string;
  content: string;
  versions: ArticleVersion[]; // tối đa 5 phiên bản
  productIds: string[];
  options: GenerateOptions;
  createdAt: number;
  updatedAt: number;
};

export type FbType = "education" | "casestudy" | "warning" | "softsell";

export type GenerateOptions = {
  length: "short" | "medium" | "long";
  audience?: string;
  keywords?: string[]; // SEO
  cta?: string;
  hashtags?: boolean; // FB
  fbType?: FbType;   // FB: loại bài
  videoDuration?: number; // Video script, giây
  extraInstructions?: string;
};

export type GenerateRequest = {
  topic: string;
  mode: ArticleMode;
  outline: string;
  products: Product[];
  options: GenerateOptions;
};
