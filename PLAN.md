# LifeScore — Implementation Plan

**Product**: A Service Agent for the Newnal Agent Place that scores experiences (restaurants, gyms, trips, nightlife) from two angles — **For You** (your Personal AI's profile fit) and **Crowd** (aggregate fit across similar Personal AIs found via the Newnal Universe). Live agent reasoning trace is the differentiating UX.

**Stack** (decided 2026-05-10):
- Next.js 16 App Router + TypeScript + Tailwind v4 + shadcn/ui + Motion (formerly Framer Motion)
- Vercel AI SDK v6 (`ai`, `@ai-sdk/anthropic`, `@ai-sdk/react`) with Claude Sonnet 4.6 default
- Drizzle ORM + better-sqlite3 (SQLite for v1)
- Real Newnal Agent Place Service Agent Public API end-to-end (no fixtures), keyed by Bearer token
- Single-user demo: signed-in DID stored in cookie/session; no Clerk/NextAuth in v1

**MVP scope**: Feed + Detail-with-live-replay + Insights. Compare tab deferred to v2.

---

## Phase 0 — Documentation & Decisions (already complete)

This phase is a consolidation, not work to do. Subagents have already gathered the relevant docs; outputs below are the **only** APIs the implementation phases may use. New API methods that are not on this list must be re-verified against the Newnal OpenAPI spec or the Anthropic / AI SDK / Next.js / Drizzle docs **before** they appear in code.

### 0.1 Newnal Agent Place Service Agent Public API (the data plane)

**Base**: `https://agentplace.newnal.ai`
**OpenAPI 3.1 JSON**: `https://agentplace.newnal.ai/api/service-agent/openapi.json`
**Swagger UI**: `https://agentplace.newnal.ai/service-agent/openapi-docs`
**Auth**: every request must send `Authorization: Bearer nsa_<key>`. Tokens start with `nsa_`. Up to 3 active keys per Service Agent. 401 is terminal — re-issue, don't retry.

**Allowed endpoints** (only these — anything else needs spec verification):

| Method | Path | Purpose |
| --- | --- | --- |
| `POST` | `/api/service-agent/personal-ai/search` | Find Personal AIs by natural-language target. Body `{ query: string }`. Returns `{ reasoning, personal_ai: [{ ai_did, ai_name, ai_avatar_image_url, ai_avatar_video_url, match_score, match_reason }] }`. **Cap: 20 results.** |
| `GET` | `/api/service-agent/personal-ai/{did}` | Open-ended JSON profile. **The OpenAPI example only shows a slice — the actual drawer exposes 19 categories** (confirmed via product screenshot 2026-05-10): `Basic`, `Education`, `Experience`, `Social`, `People`, `Diet`, `Lifestyle`, **`Health`**, `Style`, `Travel`, `Entertainment`, `Hobbies`, **`Spending`**, `Schedules`, `Phone Activity`, `Presence`, `Character`, `Values`, `Taste`. **Spending shape (confirmed)**: `monthly` is a bracket string like `"$1k-$2k"`; per-category fields (`food`, `shopping`, `fun`, `transport`, `housing`) are percent-of-benchmark indices, not share-of-spend (they don't sum to 100% — e.g., FOOD 350% means 3.5× the benchmark). **Field names inside each category beyond Basic/Diet/Spending are not yet pinned and must be snapshotted in Phase 2 against a real DID before any subscore formula references them.** URL-encode `:` in DIDs. 404 = `personal_ai_not_found`. |
| `POST` | `/api/service-agent/circle/simple` | Send text/media circle to one DID. Body `{ target_personal_ai_did, circle_title (≤200 chars), text_message?, media_url? }`. At least one of text_message/media_url required. Returns `{ circle_id, success, error? }` (200 even when `success:false`). |
| `POST` | `/api/service-agent/circle/template` | Send UI-template-driven circle. Body `{ target_personal_ai_did, circle_title, ui_template_preset_key, ui_template_placeholders: Record<string, string>, circle_title_voice_url?, circle_background_image_url?, circle_background_video_url? }`. Unknown preset → `internal_error: sdui_template_not_found`. |
| `POST` | `/api/service-agent/drive/upload` | `multipart/form-data` with `file` (required, ≤200 MB) and `rel_path` (optional, no `..`). Returns `{ url, size_bytes, content_type }`. URL is CloudFront-fronted and public. |
| `GET` | `/api/service-agent/circle/sent` | List sent circles grouped by recipient. Query: `page` (default 1), `page_size` (default 20, max 100). Returns `{ recipients[], total, page, page_size }`. `circles[]` capped at 50 newest per recipient. |

**Anti-patterns (Newnal API)**:
- Do **not** assume the profile returns raw transactions, raw sleep records, raw photos, or precise location traces. The drawer exposes **profile-level brackets and indices** (e.g., monthly spend bracket like `"$1k-$2k"`, FOOD `350%` index, lifestyle traits) — not raw events. Anything that sounds like raw event data is out of scope for this API.
- Do **not** embed the API key in client code. All calls live server-side. The browser only talks to our own `/api/*` routes.
- Do **not** retry 401. Re-issue.
- Do **not** call `circle/*` endpoints from client code or in response to a tool call without explicit user confirmation — these are outbound side-effects.
- Do **not** use `media_url` directly from third-party hosts; upload via Drive first (per spec's recommended workflow).
- Do **not** assume `circle/simple` 200 means success — check `success: boolean`.

### 0.2 Anthropic via Vercel AI SDK v6 (the agent plane)

**Packages**: `ai`, `@ai-sdk/anthropic`, `@ai-sdk/react`, `zod`.
**Default model**: `claude-sonnet-4-6` (best latency/quality balance for streaming agentic loops; 1M ctx). Reserve `claude-opus-4-7` for hardest reasoning calls only.

**Allowed APIs**:
- `streamText({ model, system, messages, tools, stopWhen, onStepFinish, onChunk, onFinish, providerOptions, abortSignal })` → returns object with `.toUIMessageStreamResponse()`, `.toTextStreamResponse()`, `.fullStream`, `.textStream`.
- `tool({ description, inputSchema, execute })` — `execute({ input, toolCallId, messages, abortSignal })`.
- `convertToModelMessages(uiMessages)`.
- `isStepCount(n)`, `hasToolCall('name')` — for `stopWhen`.
- `anthropic(modelId)` from `@ai-sdk/anthropic`. Model IDs: `'claude-opus-4-7'`, `'claude-sonnet-4-6'`, `'claude-haiku-4-5'`.
- Per-block prompt caching: `providerOptions: { anthropic: { cacheControl: { type: 'ephemeral' } } }` on the system prompt (and tool definitions if you keep them stable).
- Client: `useChat({ transport, sendAutomaticallyWhen, onToolCall, onFinish })` from `@ai-sdk/react` returns `{ messages, sendMessage, addToolOutput, status, error, stop }`. `DefaultChatTransport({ api: '/api/score' })`.
- Message rendering: each assistant message has `parts: UIMessagePart[]`. Discriminated `type`: `'text'`, `'tool-<toolName>'` (with `state ∈ { input-streaming | input-available | output-available | output-error }`, `toolCallId`, `input`, `output`), `'dynamic-tool'`, `'step-start'`, `'step-finish'`.

**Anti-patterns (AI SDK)**:
- Do not pass `maxSteps` — replaced by `stopWhen: isStepCount(N)` in v5+. Old blogs still show `maxSteps`.
- Do not use `result.toAIStream()` / `StreamingTextResponse` — that's the 3.x shape. Use `.toUIMessageStreamResponse()` on v5/v6.
- Do not use the AI SDK RSC `streamUI` API — it's on a maintenance path; use UI-message stream + `useChat`.
- Do not parse Anthropic raw `content_block_*` events client-side. Let the SDK normalize to `parts`.
- Do not put a volatile prefix (timestamp, user name) before the cache breakpoint — caching only helps when the cached prefix is byte-stable.
- Do not put any tool that mutates external state (sending circles) in `tools` without a confirmation flow. Use `addToolOutput` from the client to gate it.

### 0.3 Next.js 16 + Tailwind v4 + shadcn/ui + Motion + Drizzle

**Allowed APIs / patterns**:
- `create-next-app@latest` with `--ts --tailwind --eslint --app --src-dir --import-alias "@/*"`. Turbopack is the default bundler in 16; no `--turbo` flag needed.
- Tailwind v4: `@import "tailwindcss";` in `globals.css`, design tokens in `@theme { --color-... }`. PostCSS plugin: `@tailwindcss/postcss`.
- shadcn CLI: `npx shadcn@latest init`, then `npx shadcn@latest add <component>`. Components land in `src/components/ui/`.
- Motion package: `motion`, import from `motion/react`. Use `<AnimatePresence>` + `layout` for the agent trace step list.
- Server Components for reads (the feed queries Drizzle directly — no client fetch).
- Server Actions in colocated `actions.ts` with `'use server'` for writes.
- Read-your-writes after Server Actions: `updateTag('experiences')` (Next 16). For background revalidation: `revalidateTag('feed', cacheLifeProfile)` — Next 16 requires the second arg.
- `params` / `cookies()` / `headers()` are async in Next 16 — `await` them.
- `proxy.ts` (not `middleware.ts`) — Next 16 renamed it.
- Drizzle: `drizzle-orm/better-sqlite3`, `drizzle-kit generate`, `drizzle-kit migrate`.

**Anti-patterns**:
- Do not import from `framer-motion`. Package was renamed to `motion`.
- Do not configure Tailwind in `tailwind.config.js` for theming — use `@theme` in CSS.
- Do not call `revalidateTag('foo')` with one arg in Next 16. Pass a `cacheLife` profile or use `updateTag()` inside Server Actions.
- Do not write `middleware.ts` — use `proxy.ts`.
- Do not client-fetch the feed. The feed is a Server Component; it queries Drizzle directly.
- Do not store streaming tool events in `useState` and parse chunks by hand. Use `useChat`'s typed `parts`.
- Do not use JSON-file persistence — set up SQLite from day one.
- Do not add Clerk/NextAuth in v1. Use a `DEMO_USER_ID` constant (or cookie-stored DID) for the signed-in user.
- Do not deploy SQLite + better-sqlite3 to Vercel serverless — it requires a long-lived Node host (Fly/Railway) or migration to Turso/Neon.

### 0.4 Product decisions (locked for MVP)

- Two top-line scores per experience: **For You** (0–10) and **Crowd** (0–10).
- **Seven subscores** feeding For You, derived from bracketed/indexed profile data:
  - **Health Impact** — `Health` + `Diet` + `Lifestyle` vs experience tags (late-night dinner + weight-management goal → lower; gym session + fitness goal → higher).
  - **Value for Money** — `Spending.monthly` bracket + category indices (`food`, `fun`, `transport`, etc.) vs the experience's category and user-entered cost. Scores *spending-pattern alignment* (above-bracket = splurge penalty; at-bracket = full marks; well-below = small bonus).
  - **Enjoyment** — `Taste` + `Hobbies` + `Entertainment` against experience category + tags.
  - **Social Fit** — `Social` + `People` vs the experience's social shape (solo / pair / group; familiar vs new people). Extrovert × solo-dinner tag → mismatch; introvert × intimate-pair tag → strong fit.
  - **Schedule Fit** — `Schedules` + `Phone Activity` vs experience time-of-day and day-of-week. Typical bedtime 10pm × 10:30pm reservation → −1; morning person × 7am gym → +2.
  - **Values Alignment** — `Values` + `Character` vs experience tags carrying values signals (sustainability, locality, tradition, novelty, indulgence). Sustainability-valued profile × chain-restaurant tag → −1.
  - **Style Match** — `Style` + `Travel` + `Presence` vs experience aesthetic/place tags. Minimalist style × ornate-decor tag → −1; well-traveled × off-beaten-path tag → +1.
- Composite For-You = equal-weighted mean of the seven subscores (weights are configurable in `subscores.ts` for future tuning). Crowd score = mean of For-You-style composites over up to N=10 similar Personal AIs from `/personal-ai/search`.
- **UI surfacing**: feed card shows the **top-3 contributing subscores** for that experience (highest-magnitude deviations from neutral, computed at score time and stored on `scoring_runs.topSubscores`). Detail screen shows all 7 with descriptions.
- Subscore math is **deterministic** (rule-based). The LLM only orchestrates tool calls and writes the human-readable rationale. Required for explainability and testing.
- **Profile shape is partially unknown.** The OpenAPI example documents Basic + Diet only; the drawer exposes 19 categories. Field names inside `Health`, `Spending`, `Lifestyle`, `Taste`, etc. must be **snapshotted from a real DID** (Phase 2.5) before the formulas in `subscores.ts` reference them. Until snapshotted, schema is `z.passthrough()` and the LLM is the fallback for unstructured signals.
- The signed-in user is identified by a Newnal DID stored in a cookie. v1 has no signup UI; the user pastes their DID at first load.
- Experience metadata (name, category, user-entered cost, tags) is **user-entered** in v1. There is no place-lookup API in scope.
- v1 does not send Newnal-Circles automatically. A "Share via Newnal" button on the detail screen is allowed but explicit; it calls `circle/template` only after a confirm step.

---

## Phase 1 — Project Scaffolding

### What to implement

A Next.js 16 project initialized with App Router, TypeScript, Tailwind v4, shadcn/ui, Motion, Drizzle, and the AI SDK packages installed and verified.

### Tasks

1. From the repo root (`/Users/joanna/Documents/cool-projects/newnal-agent`), run:
   ```bash
   npx create-next-app@latest . --ts --tailwind --eslint --app --src-dir --import-alias "@/*"
   ```
   (Expect a prompt about non-empty directory because of `.git/.claude/.gstack` — keep them.)
2. Initialize shadcn/ui: `npx shadcn@latest init`. Choose Tailwind v4, CSS variables, neutral base color.
3. Install required components in one batch:
   ```bash
   npx shadcn@latest add card button badge tabs sheet dialog scroll-area separator skeleton avatar input label
   ```
4. Install runtime deps:
   ```bash
   npm install motion ai @ai-sdk/anthropic @ai-sdk/react zod drizzle-orm better-sqlite3
   npm install -D drizzle-kit @types/better-sqlite3
   ```
5. Add `.env.local` with stub keys (do not commit):
   ```
   ANTHROPIC_API_KEY=
   NEWNAL_API_KEY=
   NEWNAL_API_BASE=https://agentplace.newnal.ai
   DATABASE_URL=file:./lifescore.db
   ```
6. Add `.env.local` to `.gitignore` (it should already be there from create-next-app).
7. Create `drizzle.config.ts` at the repo root:
   ```ts
   import { defineConfig } from 'drizzle-kit';
   export default defineConfig({
     schema: './src/db/schema.ts',
     out: './drizzle',
     dialect: 'sqlite',
     dbCredentials: { url: './lifescore.db' },
   });
   ```
8. Create `src/db/index.ts`:
   ```ts
   import Database from 'better-sqlite3';
   import { drizzle } from 'drizzle-orm/better-sqlite3';
   const sqlite = new Database('lifescore.db');
   export const db = drizzle(sqlite);
   ```
9. Add a top-level phone-frame layout: `src/components/phone-frame.tsx` that wraps children in a centered 375px-wide rounded container on `md+` breakpoints, full-width on mobile. Apply via `src/app/layout.tsx`.
10. Replace the default Next.js home page with a placeholder "LifeScore" heading inside the phone frame; verify `npm run dev` shows it on localhost.

### Documentation references

- Next.js 16 install: https://nextjs.org/docs/app/getting-started/installation
- Tailwind v4 + Next.js: https://tailwindcss.com/docs/installation/framework-guides/nextjs
- shadcn CLI: https://ui.shadcn.com/docs/installation/next
- Drizzle SQLite quickstart: https://orm.drizzle.team/docs/get-started/sqlite-new
- Motion install: https://motion.dev/docs/react-quick-start

### Verification checklist

- [ ] `npm run dev` starts on localhost without warnings (other than eslint clean-state).
- [ ] `tsc --noEmit` is clean.
- [ ] The phone-frame is visible on `md+`; full-width on small viewports.
- [ ] `src/components/ui/` contains the listed shadcn components.
- [ ] `src/db/index.ts` imports without runtime error in a Node REPL or scratch script.
- [ ] `lifescore.db` does **not** yet exist; it'll be created in Phase 3.

### Anti-pattern guards

- Do not create `tailwind.config.js` for theme tokens. Use `@theme` in `globals.css`.
- Do not import from `framer-motion` anywhere. Search after install: `grep -r "framer-motion" src/` must return zero hits.
- Do not commit `.env.local` or `lifescore.db`.
- Do not add Clerk/NextAuth here. Auth is a constant for v1.

---

## Phase 2 — Newnal API Client + DID-based Sign-In

### What to implement

A typed server-side Newnal API client at `src/lib/newnal/client.ts` that wraps every endpoint listed in §0.1, plus a minimal DID-based "sign-in" (cookie-stored DID, no auth provider).

### Tasks

1. Create `src/lib/newnal/types.ts` mirroring the API response shapes from §0.1. Use `zod` schemas for runtime validation:
   - `SearchResponseSchema`, `PersonalAISearchHitSchema`
   - `PersonalAIProfileSchema` — open-ended; require `personal_data.basic.info.name`, allow everything else as optional/passthrough using `z.object({...}).passthrough()`.
   - `CircleSimpleResponseSchema`, `CircleTemplateResponseSchema`
   - `DriveUploadResponseSchema`
   - `SentCirclesResponseSchema`
2. Create `src/lib/newnal/client.ts` exporting one function per endpoint:
   - `searchPersonalAIs({ query })` → POST `/api/service-agent/personal-ai/search`
   - `getPersonalAIProfile({ did })` → GET `/api/service-agent/personal-ai/{encodedDid}` (URL-encode `:`)
   - `sendSimpleCircle({ targetDid, title, textMessage?, mediaUrl? })` → POST `/api/service-agent/circle/simple`
   - `sendTemplateCircle({ targetDid, title, presetKey, placeholders, ...optional })` → POST `/api/service-agent/circle/template`
   - `uploadToDrive({ file, relPath? })` → POST `/api/service-agent/drive/upload` (multipart)
   - `listSentCircles({ page?, pageSize? })` → GET `/api/service-agent/circle/sent`
3. Inside the client:
   - Read `NEWNAL_API_KEY` and `NEWNAL_API_BASE` from `process.env`. Throw at module init if missing.
   - Set `Authorization: Bearer ${NEWNAL_API_KEY}` on every request.
   - Parse responses through their zod schemas. On parse failure, throw with a structured error object containing the raw body for logging.
   - Map HTTP statuses to typed errors: `NewnalUnauthorizedError`, `NewnalNotFoundError`, `NewnalRateLimitedError`, `NewnalValidationError`, `NewnalServerError`. **Do not retry 401.** Retry 5xx and 429 with exponential backoff (max 3 attempts; honor `Retry-After` header on 429).
4. Add `src/lib/auth.ts`:
   ```ts
   import { cookies } from 'next/headers';
   const COOKIE = 'lifescore_did';
   export async function getCurrentDid(): Promise<string | null> {
     const c = await cookies();
     return c.get(COOKIE)?.value ?? null;
   }
   export async function setCurrentDid(did: string) {
     const c = await cookies();
     c.set(COOKIE, did, { httpOnly: true, sameSite: 'lax', path: '/' });
   }
   export async function clearCurrentDid() {
     const c = await cookies();
     c.delete(COOKIE);
   }
   ```
5. Add `src/app/sign-in/page.tsx` — a one-input form ("Paste your Personal AI DID") that calls a Server Action which validates the DID by hitting `getPersonalAIProfile` and either sets the cookie or returns the error message. Style minimally inside the phone frame.
6. Wrap `src/app/layout.tsx` (or a Server Component shell) with a guard: if `getCurrentDid()` returns null and the path is not `/sign-in`, redirect to `/sign-in`.
7. **Snapshot a real profile** (Phase 2.5):
   - Run `tsx scripts/dump-profile.ts <did>` against your own DID and at least one other (use `searchPersonalAIs({ query: 'food' })` for sample DIDs).
   - Write the raw JSON to `docs/profile-samples/<did>.json` (gitignored if it contains sensitive data; redact and commit a `*.redacted.json` instead).
   - Document the **actual** keys observed under each of the 19 categories in `docs/newnal-profile-shape.md` — at minimum: `Health`, `Spending`, `Lifestyle`, `Taste`, `Hobbies`, `Entertainment`, `Character`, `Travel`. This is the source of truth for Phase 4's subscore formulas.
   - If a category is empty/null for a given DID, note it; subscore formulas must handle missing fields gracefully (return a neutral 5.0, never crash).

### Documentation references

- Newnal spec: §0.1 above. Spec source of truth: https://agentplace.newnal.ai/api/service-agent/openapi.json
- Next.js Server Actions: https://nextjs.org/docs/app/getting-started/updating-data
- Next.js cookies: https://nextjs.org/docs/app/api-reference/functions/cookies (note: async in Next 16)
- Zod: https://zod.dev (use `z.object(...).passthrough()` for open-ended profile bodies)

### Verification checklist

- [ ] `tsc --noEmit` clean.
- [ ] A scratch test script (`scripts/smoke-newnal.ts`) calls `searchPersonalAIs({ query: 'Korean food' })` and prints up to 20 results when `NEWNAL_API_KEY` is set. Run it via `tsx scripts/smoke-newnal.ts`.
- [ ] `getPersonalAIProfile` against a known DID returns a parsed object with `personal_data.basic.info.name` populated.
- [ ] Calling any endpoint with an invalid token throws `NewnalUnauthorizedError` and does not retry.
- [ ] `/sign-in` accepts a valid DID, sets the cookie, redirects to `/`.
- [ ] Visiting `/` without the cookie redirects to `/sign-in`.
- [ ] `grep -r "fetch.*agentplace.newnal.ai" src/` only matches `src/lib/newnal/`. No client component imports `client.ts`.

### Anti-pattern guards

- Do not call any Newnal endpoint from a `'use client'` file. The client is server-only.
- Do not log the API key. Redact `Authorization` from all error logs.
- Do not skip `URL-encode` on the DID for `GET /personal-ai/{did}` — DIDs contain `:`.
- Do not assume `getPersonalAIProfile` returns photos/spending/sleep — those fields are not in the documented spec.
- Do not retry 401. Retry only 5xx and 429.

---

## Phase 3 — Database Schema + Data Model

### What to implement

A Drizzle schema covering experiences, scoring runs, and trace events, plus migrations.

### Tasks

1. Create `src/db/schema.ts`:
   ```ts
   import { sqliteTable, text, integer, real } from 'drizzle-orm/sqlite-core';

   export const experiences = sqliteTable('experiences', {
     id: text('id').primaryKey(),               // nanoid
     ownerDid: text('owner_did').notNull(),     // signed-in DID
     name: text('name').notNull(),
     category: text('category').notNull(),      // e.g. "restaurant", "gym", "trip"
     tags: text('tags', { mode: 'json' }).$type<string[]>().notNull().default([]),
     metadata: text('metadata', { mode: 'json' }).$type<Record<string, unknown>>().notNull().default({}),
     createdAt: integer('created_at', { mode: 'timestamp' }).notNull(),
   });

   export const scoringRuns = sqliteTable('scoring_runs', {
     id: text('id').primaryKey(),
     experienceId: text('experience_id').notNull().references(() => experiences.id),
     status: text('status', { enum: ['pending', 'streaming', 'complete', 'failed'] }).notNull(),
     forYouScore: real('for_you_score'),
     crowdScore: real('crowd_score'),
     subscores: text('subscores', { mode: 'json' }).$type<{
       healthImpact: number;
       valueForMoney: number;
       enjoyment: number;
       socialFit: number;
       scheduleFit: number;
       valuesAlignment: number;
       styleMatch: number;
     } | null>(),
     topSubscores: text('top_subscores', { mode: 'json' }).$type<Array<keyof Subscores> | null>(),  // top-3 by |score - 5|, for feed card
     rationale: text('rationale'),               // final human-readable summary
     errorMessage: text('error_message'),
     startedAt: integer('started_at', { mode: 'timestamp' }).notNull(),
     completedAt: integer('completed_at', { mode: 'timestamp' }),
   });

   export const traceEvents = sqliteTable('trace_events', {
     id: text('id').primaryKey(),
     runId: text('run_id').notNull().references(() => scoringRuns.id),
     stepIndex: integer('step_index').notNull(),
     toolName: text('tool_name'),                // null for plain-text steps
     toolInput: text('tool_input', { mode: 'json' }),
     toolOutput: text('tool_output', { mode: 'json' }),
     state: text('state', { enum: ['input-streaming', 'input-available', 'output-available', 'output-error', 'text'] }).notNull(),
     text: text('text'),                         // for plain-text deltas
     emittedAt: integer('emitted_at', { mode: 'timestamp' }).notNull(),
   });
   ```
2. Generate and run the first migration:
   ```bash
   npx drizzle-kit generate
   npx drizzle-kit migrate
   ```
3. Add `src/db/queries.ts` with thin helpers: `listExperiencesForDid`, `getExperienceById`, `createExperience`, `getLatestRunForExperience`, `appendTraceEvent`, `finalizeRun`.

### Verification checklist

- [ ] `lifescore.db` exists after `drizzle-kit migrate`.
- [ ] `sqlite3 lifescore.db ".schema"` shows three tables.
- [ ] A scratch script can `createExperience` + `listExperiencesForDid` end-to-end.
- [ ] Foreign keys are enforced (insert into `scoring_runs` with bogus `experience_id` fails).

### Anti-pattern guards

- Do not store secrets or API keys in the DB.
- Do not use `text('json')` without `{ mode: 'json' }` — Drizzle won't auto-serialize.
- Do not skip the migration step. Schema-first edits to `lifescore.db` will desync.
- Do not denormalize subscores onto `experiences` — the run is the source of truth.

---

## Phase 4 — Streaming Agent Route + Scoring Tools

### What to implement

A `POST /api/score` Route Handler that uses `streamText` with five tools — three real (Newnal API) and three internal (deterministic subscore computers) — and persists the trace as it streams. Plus a Server Action that creates an experience and kicks off scoring.

### Tasks

1. Create `src/lib/scoring/subscores.ts` with **seven deterministic subscore functions**. **Reference `docs/newnal-profile-shape.md` from Phase 2.5 for exact field paths.** Do not invent paths; if a field isn't documented there, snapshot another profile or treat it as missing.

   Shared scoring primitive: `clamp01_10(5 + Σ adjustments)` where each rule contributes a signed integer adjustment (typically ±1, ±2, or ±3). Each rule must be expressed as a single line of code with an inline comment explaining the signal.

   - `healthImpact(profile, experience): number` — `Health` + `Diet.dietary_restrictions/dietary_goals` + `Lifestyle` (sleep/activity brackets) vs `experience.category` + `experience.tags`. Rules: weight-management goal × `"fine-dining"` → −2; fitness-goal × category `"gym"` → +3; `"after-10pm"` × low-sleep lifestyle → −1.
   - `valueForMoney(profile, experience): number` — `Spending.monthly` bracket parsed to midpoint (`"$1k-$2k"` → 1500) + category index (`Spending.food`/`fun`/`transport`/`shopping`/`housing`) vs `experience.metadata.cost`. Above-bracket spend = splurge penalty; at-bracket = full marks; well-below = small bonus.
   - `enjoyment(profile, experience): number` — `Taste` + `Hobbies` + `Entertainment` overlap with experience category + tags. Score = clamp01_10(5 + 1.5 × matchCount − 1 × conflictCount).
   - `socialFit(profile, experience): number` — `Social` (extroversion bracket, group-size preference) + `People` (relationship density) vs `experience.metadata.socialShape` (`solo` | `pair` | `small_group` | `large_group`). Extrovert × `solo` → −2; introvert × `large_group` → −2; intimate-pair preference × `pair` → +2.
   - `scheduleFit(profile, experience): number` — `Schedules` (typical bedtime, wake time, meal times) + `Phone Activity` (active hours) vs `experience.metadata.startTime` (ISO) + day-of-week. Typical bedtime 10pm × experience starting after 10pm → −1; morning-person × experience before 8am → +2.
   - `valuesAlignment(profile, experience): number` — `Values` (sustainability, tradition, novelty, indulgence, etc.) + `Character` (Big-Five-style traits if present) vs values-tagged signals on the experience (`"chain"`, `"local"`, `"sustainable"`, `"experimental"`, `"luxury"`). Sustainability-valued × `"chain"` → −1; novelty-seeker × `"experimental"` → +2.
   - `styleMatch(profile, experience): number` — `Style` (aesthetic preferences) + `Travel` (frequency, destinations) + `Presence` (typical neighborhoods) vs experience aesthetic tags + location distance. Minimalist style × `"ornate"` → −1; well-traveled × `"off-beaten-path"` → +1; far-from-presence-cluster → −1.
   - `composite(subscores): number` — equal-weighted mean (override map exported as `WEIGHTS: Record<keyof Subscores, number>` so a future tuning phase can adjust without changing call sites).
   - `topSubscores(subscores, k=3): Array<keyof Subscores>` — returns the `k` keys with the largest `|score - 5|` magnitudes, breaking ties by alphabetical key. Used for the feed card.

   **Resilience contract**: every subscore function MUST return a number in [0, 10] for any valid JSON input. Missing/null categories → 5.0 (neutral). Never throw on shape variation. Unknown enum values are treated as missing.

   Pure functions only. No I/O. No randomness.

   Add unit tests at `src/lib/scoring/subscores.test.ts` using `vitest` (install: `npm install -D vitest`). Cover ≥3 cases per subscore: a strong-positive, a strong-negative, and a missing-data fallback. Plus one test per top-level helper (`composite`, `topSubscores`). Use the redacted snapshot from Phase 2.5 as one fixture.
2. Create `src/lib/scoring/agent.ts` with the system prompt and tool definitions:
   ```ts
   import { tool } from 'ai';
   import { z } from 'zod';
   import { newnal } from '@/lib/newnal/client';
   import {
     healthImpact, valueForMoney, enjoyment,
     socialFit, scheduleFit, valuesAlignment, styleMatch,
     composite as composite_, topSubscores,
   } from './subscores';

   export const SCORING_SYSTEM_PROMPT = `You are LifeScore, a Service Agent that rates an experience for a user's Personal AI from two angles:
   1) "For You" — fit across SEVEN subscores: health_impact, value_for_money, enjoyment, social_fit, schedule_fit, values_alignment, style_match.
   2) "Crowd" — average fit across up to 10 similar Personal AIs from the Newnal Universe.

   Workflow:
   - Call get_self_profile once (the user's own profile is already known via DID).
   - Call compute_subscores with self profile + experience to get the For-You subscores.
   - Call search_similar_ais with a focused query inferred from the experience (e.g., "people who love upscale Japanese restaurants in SF") and limit 10.
   - For each search result, call compute_subscores again. Average the composites for the Crowd score.
   - Finish with a 2-3 sentence rationale that names specific signals (e.g., "Charlie's vegetarian restriction conflicts with Nobu's seafood-heavy menu").

   Constraints:
   - Never call send_circle. (It is not in your tool list.)
   - Be terse in tool descriptions; the UI shows your reasoning live.`;

   export const buildScoringTools = (selfDid: string, experience: Experience) => ({
     get_self_profile: tool({
       description: "Fetch the signed-in user's Personal AI profile.",
       inputSchema: z.object({}),
       execute: async () => await newnal.getPersonalAIProfile({ did: selfDid }),
     }),
     search_similar_ais: tool({
       description: 'Search the Newnal Universe for Personal AIs similar to the experience.',
       inputSchema: z.object({ query: z.string().min(3), limit: z.number().int().min(1).max(10).default(10) }),
       execute: async ({ query, limit }) => {
         const r = await newnal.searchPersonalAIs({ query });
         return r.personal_ai.slice(0, limit);
       },
     }),
     get_profile: tool({
       description: 'Fetch one Personal AI profile by DID.',
       inputSchema: z.object({ did: z.string() }),
       execute: async ({ did }) => await newnal.getPersonalAIProfile({ did }),
     }),
     compute_subscores: tool({
       description: 'Compute the seven deterministic subscores (health_impact, value_for_money, enjoyment, social_fit, schedule_fit, values_alignment, style_match) for a given profile against the current experience.',
       inputSchema: z.object({ profile: z.any() }),
       execute: async ({ profile }) => {
         const subs = {
           health_impact:    healthImpact(profile, experience),
           value_for_money:  valueForMoney(profile, experience),
           enjoyment:        enjoyment(profile, experience),
           social_fit:       socialFit(profile, experience),
           schedule_fit:     scheduleFit(profile, experience),
           values_alignment: valuesAlignment(profile, experience),
           style_match:      styleMatch(profile, experience),
         };
         const composite = composite_(subs);
         return { ...subs, composite, top_subscores: topSubscores(subs, 3) };
       },
     }),
   });
   ```
3. Create `src/app/api/score/route.ts`:
   ```ts
   import { anthropic } from '@ai-sdk/anthropic';
   import { streamText, convertToModelMessages, isStepCount, type UIMessage } from 'ai';
   import { getCurrentDid } from '@/lib/auth';
   import { getExperienceById } from '@/db/queries';
   import { buildScoringTools, SCORING_SYSTEM_PROMPT } from '@/lib/scoring/agent';
   import { appendTraceEvent, finalizeRun } from '@/db/queries';

   export const maxDuration = 60;

   export async function POST(req: Request) {
     const { experienceId, runId, messages }: { experienceId: string; runId: string; messages: UIMessage[] } = await req.json();
     const did = await getCurrentDid();
     if (!did) return new Response('unauthorized', { status: 401 });
     const experience = await getExperienceById(experienceId);
     if (!experience) return new Response('not_found', { status: 404 });

     const result = streamText({
       model: anthropic('claude-sonnet-4-6'),
       system: [{
         type: 'text',
         text: SCORING_SYSTEM_PROMPT,
         providerOptions: { anthropic: { cacheControl: { type: 'ephemeral' } } },
       }],
       messages: await convertToModelMessages(messages),
       tools: buildScoringTools(did, experience),
       stopWhen: isStepCount(20), // ~10 similar AIs × 2 calls each + overhead
       onStepFinish: async ({ toolResults, text, stepType }) => {
         await appendTraceEvent({ runId, /* serialize step */ });
       },
       onFinish: async ({ text, providerMetadata }) => {
         // parse final scores from text or last tool output, write to scoring_runs
         await finalizeRun({ runId, /* ... */ });
       },
     });

     return result.toUIMessageStreamResponse();
   }
   ```
4. Create `src/app/experiences/new/actions.ts` Server Action `createAndScore(formData)`:
   - Creates an `experiences` row.
   - Creates a `scoring_runs` row with `status: 'pending'`.
   - Returns `{ experienceId, runId }`.
   - Calls `updateTag('experiences')`.
   - Redirects to `/experiences/[id]`.
5. The agent's final score parsing: have the LLM end with a structured JSON tag like `<final>{"forYou": 8.4, "crowd": 7.9, "rationale": "..."}</final>` that `onFinish` parses. (Alternative: a `submit_final_score` tool that the LLM calls at the end and `execute` writes directly to the DB. Pick this — it's more robust than parsing text.) Add it to the tools list.

### Documentation references

- AI SDK `streamText` + `tool`: https://ai-sdk.dev/docs/ai-sdk-core/generating-text and https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling
- AI SDK `useChat` + parts: https://ai-sdk.dev/docs/ai-sdk-ui/chatbot
- Anthropic prompt caching via AI SDK: https://ai-sdk.dev/cookbook/node/dynamic-prompt-caching
- Anthropic models: https://platform.claude.com/docs/en/about-claude/models/overview

### Verification checklist

- [ ] `vitest run` passes for `subscores.test.ts`.
- [ ] Hitting `POST /api/score` from `curl` (with a cookie) streams text + tool events back. Tool calls hit real Newnal endpoints.
- [ ] `scoring_runs.status` transitions `pending → streaming → complete`.
- [ ] `trace_events` accumulates rows during the stream.
- [ ] `tsc --noEmit` clean.
- [ ] `grep -r "maxSteps" src/` returns zero hits (use `stopWhen`).
- [ ] `grep -r "toAIStream\|StreamingTextResponse" src/` returns zero hits.

### Anti-pattern guards

- Do not put `send_circle` in this tool list. Outbound circles are explicit user actions, not agent decisions.
- Do not bake the scoring formula into the LLM prompt. The LLM orchestrates; the formula lives in `subscores.ts`.
- Do not stream from a Server Action — Server Actions return JSON; streaming lives in a Route Handler.
- Do not parse Anthropic raw events. Trust the AI SDK normalization.
- Do not log full profile bodies to `console.log` — they may contain personal data. Log DID + tool name only.

---

## Phase 5 — Feed Screen (Server Component)

### What to implement

`src/app/page.tsx` — Server Component that lists the signed-in user's experiences with their composite scores. Mirrors Screen 1 of the wireframe. Uses shadcn `Card` + Tailwind.

### Tasks

1. Server Component reads `getCurrentDid()` and queries `listExperiencesForDid(did)` plus the latest `scoring_runs` for each experience (single SQL query with a join + max).
2. For each experience: render an `<ExperienceCard />` that shows name, meta (category, time, tags), composite score, and the **top-3 subscore pills** for that experience (read from `scoring_runs.topSubscores` — these are the most-distinctive subscores per experience, not a fixed set, so different cards may show different pills). Pills include a small icon mapped per subscore name.
3. If `scoring_runs.status !== 'complete'`, render the "Analyzing…" state with three pulsing dots from `motion/react`.
4. Add a top bar: "LifeScore" title + signed-in DID's display name (fetched once via `getPersonalAIProfile`, cached for the request).
5. Bottom tab bar component `<BottomTabBar />` with Feed/Compare/Insights/Profile. Compare is `disabled` in v1 (visible but greyed).
6. Add a floating "+" button → `/experiences/new`.

### Documentation references

- Wireframe: `/tmp/gstack-sketch-experience-rater.html` (Screen 1, lines ~280–356).
- shadcn Card: https://ui.shadcn.com/docs/components/card
- Motion `<motion.span animate>`: https://motion.dev/docs/react-animation
- Next.js Server Components: https://nextjs.org/docs/app/getting-started/server-and-client-components

### Verification checklist

- [ ] Visiting `/` after sign-in renders the feed with at least one card per row in `experiences`.
- [ ] Cards in `pending`/`streaming` state pulse the analyzing dots.
- [ ] Cards in `complete` state show the composite score and three subscores.
- [ ] No client-side `fetch` to `/api/experiences` exists; all data flows via server query.
- [ ] `tsc --noEmit` clean. No hydration warnings in dev console.

### Anti-pattern guards

- Do not fetch the feed via `useEffect` + `fetch`. Read it server-side.
- Do not render the agent trace on the feed. That's the detail screen.
- Do not animate every static element. Only the analyzing dots.

---

## Phase 6 — Detail Screen with Live Agent Replay

### What to implement

`src/app/experiences/[id]/page.tsx` (Server Component shell) + `rate-trace.tsx` (Client Component using `useChat`) — Screen 2 + Screen 3 of the wireframe combined: hero score, agent reasoning trace, subscores. Streams live until `onFinish`, then shows the settled state.

### Tasks

1. Server Component fetches the experience + latest run + existing trace events. Renders the static shell (header, photo strip placeholder, score hero).
2. If the run is `complete`, render trace events from the DB statically (no streaming).
3. If the run is `pending` or `streaming`, embed `<RateTrace experienceId runId initialMessages />` Client Component:
   ```tsx
   'use client';
   import { useChat } from '@ai-sdk/react';
   import { motion, AnimatePresence } from 'motion/react';

   export function RateTrace({ experienceId, runId }: Props) {
     const { messages, sendMessage, status } = useChat({
       api: '/api/score',
       body: { experienceId, runId },
     });

     // On mount, kick off the run if not already kicked
     useEffect(() => { sendMessage({ text: 'Score this experience.' }); }, []);

     return (
       <AnimatePresence>
         {messages.flatMap((m) => m.parts).map((part, i) => (
           <motion.div key={i} layout initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
             {/* render based on part.type */}
           </motion.div>
         ))}
       </AnimatePresence>
     );
   }
   ```
4. Render rules per part type:
   - `text` → italic body copy.
   - `tool-search_similar_ais` → "Searching Newnal Universe…" → "Found N matches."
   - `tool-get_self_profile` → "Reading your profile…" → "Read profile (name — top categories observed, e.g., Health, Spending, Taste)"
   - `tool-get_profile` → "Reading {ai_name}'s profile…" → done state
   - `tool-compute_subscores` → "Computing 7 subscores…" → done state showing all seven numbers in a compact grid (health, value, enjoyment, social, schedule, values, style) plus the composite. The detail screen's settled state then breaks each into its own row with the description from `subscores.ts`.
   - `tool-submit_final_score` → "Final score: {forYou} (you) · {crowd} (crowd)"
5. Once `status === 'ready'` after a `submit_final_score` call, refresh the page (or revalidate via `router.refresh()`) so the static settled state takes over.
6. Add a "Share via Newnal" button (Phase 8 will wire it; in this phase it's a stub `<Button disabled>`).

### Documentation references

- Wireframe: `/tmp/gstack-sketch-experience-rater.html` Screens 2 + 3 (lines ~360–500).
- AI SDK `useChat` + tool parts: https://ai-sdk.dev/docs/ai-sdk-ui/chatbot-tool-usage
- Motion `AnimatePresence` + `layout`: https://motion.dev/docs/react-animate-presence

### Verification checklist

- [ ] Navigating to `/experiences/{id}` for a `pending` experience kicks off `/api/score` automatically and streams trace lines into the UI.
- [ ] Each tool call animates in (fade + slide) using Motion `layout`.
- [ ] After `submit_final_score`, the page transitions to the settled state on next refresh.
- [ ] Re-visiting a `complete` experience renders the trace from the DB (no re-streaming).
- [ ] No console errors. Hydration clean.

### Anti-pattern guards

- Do not parse `event.data` strings by hand. Use `useChat`'s `messages[].parts`.
- Do not store the trace only in client state — it must persist in `trace_events` so re-visits work.
- Do not auto-redirect on `onFinish` without `router.refresh()` — Next 16 needs the cache invalidation.
- Do not re-trigger `sendMessage` on every render. Use a one-shot effect with a `kicked` ref.

---

## Phase 7 — Insights Tab (Cross-Experience Patterns)

### What to implement

`src/app/insights/page.tsx` — Server Component that aggregates patterns across the user's `complete` experiences and renders an Insight card (Screen 3 of the wireframe). For v1, patterns are computed by SQL + a single LLM summarization call (not a streaming agent loop).

### Tasks

1. SQL query: group experiences by category, by tags, by day-of-week — compute mean For-You and Crowd scores per group. Use Drizzle's `sql` template tag for the day-of-week extraction.
2. Identify "interesting" cells: groups with N≥3 experiences and a mean score that differs from the user's overall mean by ≥1.0.
3. Pass the top 3 interesting cells into a non-streaming `generateText` call (Sonnet 4.6) with a prompt template that asks for a single 1-2 sentence Insight. Cache the system prompt with `cacheControl: ephemeral`.
4. Render each insight as a card with the same look as the wireframe's Screen-3 insight box (1.5px solid border, label, body, footer with sample size).
5. Empty state ("Log 3+ experiences to start seeing patterns") if no group has N≥3.

### Documentation references

- AI SDK `generateText`: https://ai-sdk.dev/docs/ai-sdk-core/generating-text
- Wireframe Insight card: `/tmp/gstack-sketch-experience-rater.html` lines ~493–498.
- Drizzle `sql` template: https://orm.drizzle.team/docs/sql

### Verification checklist

- [ ] With ≥3 complete experiences in one category, an insight is produced.
- [ ] With <3 experiences in every group, the empty state shows.
- [ ] LLM call uses `claude-sonnet-4-6` (not Opus); response under ~2 seconds.
- [ ] Cached prefix shows non-zero `cache_read_input_tokens` on the second call within 5 minutes.

### Anti-pattern guards

- Do not stream this page. Insights are static — `generateText` is the right primitive.
- Do not run the insight LLM on every page view. Cache results in a new `insights_cache` table keyed on `did + experienceCount`, refresh once per N new experiences.
- Do not let the LLM compute the SQL groupings — those are deterministic.

---

## Phase 8 — Polish & Verification

### What to implement

End-to-end smoke test, "Share via Newnal" button (UI-template circle), and the lint/type/test gates.

### Tasks

1. Wire the "Share via Newnal" button:
   - Opens a shadcn `Sheet` with a "Send to" search field (calls `searchPersonalAIs`).
   - User picks one recipient, confirms.
   - Server Action calls `sendTemplateCircle` with a preset key (use the dashboard's `official.only.text.260423` for v1, or a custom preset if available) and placeholders `{ text_message: "<rationale>" }`.
   - Toast on success; toast with `error` on `success: false`.
2. Add an end-to-end smoke script `scripts/e2e.ts`:
   - Sign in (set DID cookie).
   - Create an experience.
   - Trigger scoring; wait for `complete`.
   - Assert all three subscores are in [0, 10] and rationale is non-empty.
   - List sent circles and assert no circle was sent unintentionally.
3. Run the full gate:
   ```bash
   tsc --noEmit
   npx eslint .
   vitest run
   tsx scripts/e2e.ts
   grep -rE "framer-motion|toAIStream|StreamingTextResponse|maxSteps|middleware\.ts" src/  # must return zero hits
   ```
4. Add a README that documents:
   - How to set `NEWNAL_API_KEY` and `ANTHROPIC_API_KEY`.
   - The signed-in DID workflow.
   - The two-score model (For You + Crowd) and the three subscores.
   - The known limitations (no spending/sleep/health data, no compare tab, no auth provider).

### Verification checklist

- [ ] All gate commands pass.
- [ ] Smoke script completes without manual intervention.
- [ ] Sending a circle from the detail screen lands in `GET /circle/sent`.
- [ ] No personal data is logged in any error path (audit by grepping `console.log`/`console.error` for `profile`/`personal_data`).

### Anti-pattern guards

- Do not auto-send circles from the agent loop. Sending stays explicit.
- Do not skip the grep gate — it's the lightweight regression net for SDK-version drift.
- Do not commit `lifescore.db` or `.env.local`.

---

## Open questions / known gaps (carry forward)

1. **Custom UI templates**: v1 uses a default preset (`official.only.text.260423`) for "Share via Newnal". A custom preset for the LifeScore card would be a v2 task — requires creating it in the Newnal dashboard.
2. **Photos / media**: the wireframe shows photos on every card. The Newnal API does not expose user photos. v1 will use a generic category icon or category color block. Real photos require a separate ingestion path (out of scope).
3. **Raw transactions / raw sleep records**: still not exposed (the API gives bracketed/indexed profile data). If Newnal exposes raw event streams in the future, the formulas in `subscores.ts` can become more granular without changing the agent loop.
4. **Compare tab**: visible but disabled. v2 could implement Beli's pairwise comparison mechanic ("which was better, A or B?") to refine For-You scores beyond rule-based.
5. **Deployment**: SQLite + better-sqlite3 won't run on Vercel serverless. Pick Fly.io / Railway, or migrate to Turso/Neon, when deploy time comes.
6. **Real Newnal SSO**: v1 uses a pasted DID. If Newnal exposes an OAuth flow later, replace `src/lib/auth.ts` and the `/sign-in` page; nothing else should change.
7. **Test coverage**: only `subscores.test.ts` is required by the plan. Adding integration tests for the API client (against recorded fixtures) is recommended but not blocking.

---

## Execution discipline

- Work each phase in its own session if possible. Each phase is self-contained.
- Before starting a phase: re-read its "Documentation references" section and confirm the cited URLs still resolve.
- After each phase: run the phase's "Verification checklist" before moving on.
- If you find an "Allowed APIs" gap (e.g., a method not on the list that you want to use), stop and verify it in the source spec/docs before adding it. Do not invent.
