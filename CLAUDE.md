@AGENTS.md

# Content Studio — AI Assistant Guide

## Project Overview

Content Studio is a Vietnamese-language AI content generation SPA for tech content creators (laptop repair, PC, camera/AI installation). It uses a Groq LLM backend to generate SEO articles, Facebook posts, and video scripts based on product specs and user-defined topics.

**Language**: All UI text, prompts, and generated content are in Vietnamese. Keep this consistent.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.2.6 (App Router) |
| Language | TypeScript 5 (strict mode) |
| UI | React 19, Tailwind CSS 4, TipTap 3 |
| State | Zustand 5 with localStorage persistence |
| LLM | Groq SDK (llama-3.3-70b-versatile) |
| Date utils | date-fns 4 with Vietnamese locale |
| Markdown | marked 18 |
| Firebase | Initialized but **not used** — ignore for now |

> Before writing any Next.js-specific code, read the relevant guide in `node_modules/next/dist/docs/` — this version has breaking changes vs. what is in training data.

---

## Repository Structure

```
content-studio/
├── app/
│   ├── api/
│   │   ├── analyze/route.ts      # POST: generate article outline
│   │   ├── generate/route.ts     # POST: stream content generation
│   │   └── test-gemini/route.ts  # GET: validate GROQ_API_KEY
│   ├── globals.css               # Tailwind + TipTap editor styles
│   ├── layout.tsx                # Root layout (lang="vi", metadata)
│   └── page.tsx                  # Main SPA page
├── components/
│   ├── ArticleEditor.tsx         # TipTap editor + autosave + versions
│   ├── DraftBanner.tsx           # Draft recovery banner
│   ├── FBPreview.tsx             # Facebook post preview/edit
│   ├── ProductManager.tsx        # Product CRUD UI
│   └── VersionHistory.tsx        # Version history sidebar (max 5)
├── lib/
│   ├── firebase.ts               # Firebase init (unused — do not integrate)
│   ├── gemini.ts                 # Groq client + retry logic
│   └── prompts.ts                # Prompt builders per content mode
├── store/
│   └── useStore.ts               # Zustand store (products, articles, versions)
├── types/
│   └── index.ts                  # All shared TypeScript types
├── public/                       # Static SVG assets
├── next.config.ts                # Minimal config
├── tsconfig.json                 # Path alias @/* → root
└── eslint.config.mjs             # ESLint 9 flat config
```

---

## Development Commands

```bash
npm run dev      # Start dev server at http://localhost:3000
npm run build    # Production build
npm start        # Serve production build
npm run lint     # ESLint (flat config, ESLint 9)
```

No test runner is configured. There are no test files.

---

## Environment Variables

Create `.env.local` at the project root:

```env
# Required — all LLM calls fail without this
GROQ_API_KEY=gsk_...

# Optional — Firebase is initialized but unused
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=
```

Only `GROQ_API_KEY` is actively required. The `/api/test-gemini` route validates it.

---

## Architecture

### Data Flow

```
page.tsx (main UI)
  → ProductManager   (manage product specs)
  → ArticleEditor    (TipTap rich text, autosave, versions)
      → FBPreview    (Facebook post preview panel)
      → VersionHistory (sidebar, max 5 per article)
  → DraftBanner      (localStorage draft recovery)

API Routes (server-side only):
  /api/analyze   → Groq: topic + products → outline string
  /api/generate  → Groq streaming: outline + mode + options → streamed text
```

### State Management (Zustand)

`store/useStore.ts` manages all global state:

- **`products`** — array of `Product` objects, persisted to localStorage
- **`articles`** — array of `Article` objects, persisted to localStorage
- **`activeArticleId`** — string | null, not persisted
- **`versions`** — record of `ArticleVersion[]` per article, max 5 kept (oldest dropped)

Draft recovery uses a separate localStorage key per article: `draft_{articleId}`.

### LLM Client (`lib/gemini.ts`)

Despite the filename, this uses Groq (not Gemini). The file exports:

- `generateText(prompt, systemInstruction?)` — full response
- `generateStream(prompt, systemInstruction, onChunk)` — streaming with callback

Both use `withRetry` which retries up to 3 times on 429/rate-limit errors with delays of 3s → 6s → 12s.

**Model**: `llama-3.3-70b-versatile` (hardcoded, change in `lib/gemini.ts` `MODEL` constant).

### Prompt Builders (`lib/prompts.ts`)

Three content modes, each with a dedicated prompt builder:

| Mode | Function | Output format |
|---|---|---|
| `seo` | `buildSeoPrompt()` | Markdown with H1/H2/H3, meta description 150-160 chars, CTA |
| `facebook` | `buildFacebookPrompt()` | Plain text only, emoji bullets, no markdown |
| `video-script` | `buildVideoScriptPrompt()` | Script with timestamps, sections, CTA |

System instruction positions the AI as a Vietnamese tech repair expert.

---

## TypeScript Types (`types/index.ts`)

```typescript
type ArticleMode = "seo" | "facebook" | "video-script"

interface Product {
  id: string
  name: string
  category: string
  specs: Record<string, string>    // key-value pairs
  notes: string
  createdAt: string
  updatedAt: string
}

interface Article {
  id: string
  title: string
  topic: string
  mode: ArticleMode
  outline: string
  content: string
  versions: ArticleVersion[]       // max 5, oldest dropped automatically
  productIds: string[]
  options: GenerateOptions
  createdAt: string
  updatedAt: string
}

interface GenerateOptions {
  length: "short" | "medium" | "long"
  audience: string
  keywords: string[]
  hashtags: string[]               // facebook mode
  fbType: "sale" | "review" | "tips"  // facebook mode
  videoDuration: number            // video-script mode (minutes)
  extraInstructions: string
}
```

---

## Key Conventions

### Component Conventions

- All components in `components/` are React Client Components — they have `"use client"` at the top.
- Page and layout files in `app/` are Server Components by default; add `"use client"` only when needed.
- Styling: Tailwind utility classes only — no CSS modules, no inline style objects.
- No component-level state for data that belongs in the Zustand store.

### API Route Conventions

- API routes live in `app/api/<name>/route.ts`.
- Use `NextRequest`/`NextResponse` from `next/server`.
- All LLM calls go through `lib/gemini.ts` — do not instantiate Groq directly in route handlers.
- Streaming responses use `ReadableStream` with a `TextEncoder`.
- Return 400 for missing/invalid input, 429 with retry-after for rate limits, 500 for unexpected errors.
- Error messages to the client should be in Vietnamese.

### TypeScript Conventions

- Strict mode is on — no `any`, no implicit `any`, no `!` non-null assertions without justification.
- Import types with `import type { ... }`.
- Use the `@/*` path alias (maps to project root) instead of relative `../../` imports.

### Styling

- Tailwind CSS 4 — check `node_modules/next/dist/docs/` for any breaking changes in this version.
- Typography plugin (`@tailwindcss/typography`) is installed — use `prose` classes for rendered article content.
- TipTap editor placeholder styles are defined in `app/globals.css`.

### No Testing Infrastructure

There are no tests. When adding features, verify behavior manually via the dev server.

---

## Important Constraints

1. **Vietnamese only**: All user-facing strings, AI prompts, and generated content must be in Vietnamese.
2. **No backend persistence**: There is no database. All data lives in the browser (Zustand + localStorage). Do not introduce a backend storage layer without explicit instruction.
3. **Firebase is dormant**: `lib/firebase.ts` initializes Firebase but nothing uses it. Do not wire it up without explicit instruction.
4. **Max 5 versions per article**: The store enforces this — do not change the limit without being asked.
5. **Autosave interval**: ArticleEditor autosaves every 30 seconds — do not reduce this to avoid excessive writes.
6. **Single LLM provider**: All AI calls use Groq via `lib/gemini.ts`. Do not add direct calls to other providers.
