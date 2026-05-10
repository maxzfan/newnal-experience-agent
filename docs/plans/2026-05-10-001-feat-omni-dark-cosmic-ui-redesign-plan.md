---
name: Omni dark cosmic UI redesign
description: Restyle the LifeScore mobile app to the dark cosmic "Omni" aesthetic shown in the reference mockup, surface user-rated enjoyment as a first-class subcategory, and stage the home screen for a future graph visualization — without changing the underlying scoring or CRUD functionality.
type: feat
status: active
created: 2026-05-10
plan_depth: standard
origin: solo (no upstream brainstorm doc)
---

# feat: Omni dark cosmic UI redesign

## Summary

Redesign the existing LifeScore PWA to match the visual language of the reference mockup: a dark cosmic palette, "Omni" wordmark, glassmorphism cards, and a redesigned bottom navigation. The home screen gains a "Rate Your Latest Experience" card (driven by the existing red→green `EnjoymentSlider`) and a static "Recommended For Tonight" placeholder card. Experience cards in the feed gain `userEnjoyment` as a first-class subscore pill alongside the existing AI subscores.

The constellation/graph visualization shown in the mockup is **explicitly deferred** to a follow-up plan. Where the graph would sit on the home screen, the existing experience feed list is rendered (restyled in dark mode).

This is a UI/UX-only change. The Drizzle schema, scoring pipeline, AI prompts, and existing 7 AI subscores remain untouched. One small server action is added to allow editing `metadata.userEnjoyment` from the home Rate card after creation — the only functional surface area introduced.

---

## Problem Frame

The current app ships a functional but visually plain mobile UI: white sticky header, blue CTAs, light-theme experience cards, and a basic text-only bottom tab bar. The user has provided a reference mockup of an "Omni" app — a dark cosmic mobile experience with glowing nodes, a focal "Rate Your Latest Experience" card, and a recommendation card. They want the existing app reskinned to that aesthetic without touching functionality, **plus** they want the user-rated enjoyment (`metadata.userEnjoyment`, already collected on the create form) elevated to a first-class subcategory in the feed and rated via the existing red→green slider on the home screen instead of stars.

The redesign must:
- Preserve every existing route and CRUD path
- Preserve every existing AI subscore and detail-page breakdown
- Introduce zero schema changes
- Defer the constellation graph visualization to a separate plan
- Ship as a single coherent visual change so the app doesn't feel half-redesigned

---

## Requirements

| ID | Requirement |
|----|-------------|
| R1 | The app's visual theme switches from light to a dark cosmic palette (deep navy/black background, purple/orange/blue accents). All routes pick up the new palette via shared design tokens. |
| R2 | The brand name displayed in the UI changes from "LifeScore" to "Omni", with the tagline "What you loved. What you'll love next." Document title and metadata also update. |
| R3 | The home screen has a top header showing the Omni wordmark, tagline, and a small circular avatar/profile icon top-right. |
| R4 | The bottom navigation shows four tabs with icons + labels: **Home**, **Graph**, **Notifications**, **Profile**. Notifications is disabled (placeholder). The Home tab routes to `/`, Graph routes to the existing `/insights`, Profile routes to `/profile`. |
| R5 | The home screen renders, top-to-bottom: Omni header → "Rate Your Latest Experience" card → restyled feed of remaining experiences → "Recommended For Tonight" placeholder card → bottom navigation. |
| R6 | The "Rate Your Latest Experience" card shows the user's most recent experience (name, formatted date, optional location-style metadata) and embeds the existing red→green `EnjoymentSlider` to display **and edit** `metadata.userEnjoyment`. Edits persist via a new server action. |
| R7 | The "Recommended For Tonight" card is a static placeholder (hardcoded sample image, name, time, tags, percentage match ring, "Because you loved..." rationale). Clearly marked in code as a UI shell. |
| R8 | Each experience card in the feed shows `userEnjoyment` (when present) as a dedicated subscore pill alongside the existing top AI subscore pills. The pill uses the same red→yellow→green color gradient as the slider so the visual language is consistent. |
| R9 | The existing AI "enjoyment" subscore display label is renamed to "Interest Match" everywhere the user sees it (avoid name collision with the user-rated enjoyment). The schema field name `enjoyment` is unchanged — display-only rename. |
| R10 | The scoring pipeline, AI prompt, 7 AI subscores, all CRUD operations, sign-in flow, and trace-event streaming continue to work exactly as today. |
| R11 | The remaining routes (`/experiences/[id]`, `/experiences/new`, `/insights`, `/profile`, `/sign-in`) get a palette pass — surfaces, text colors, and form controls inherit the dark cosmic theme — but no layout or content changes. |

---

## Scope Boundaries

**In scope:**
- Visual restyle of all routes to the dark cosmic palette
- "Omni" branding (header, metadata, tagline)
- New bottom nav with icons (`lucide-react` to be added)
- New home composition: header + Rate Latest card + restyled feed + Recommended placeholder
- New `RateLatestExperienceCard` component using the existing `EnjoymentSlider`
- New `RecommendedTonightCard` static placeholder component
- New `OmniHeader` component
- `userEnjoyment` exposed as a subscore pill on experience cards
- Display-only rename of AI "enjoyment" → "Interest Match"
- One new server action `updateUserEnjoyment(experienceId, value)` that updates `metadata.userEnjoyment`
- Adding `lucide-react` as a dependency

**Deferred to follow-up work** (separate plans, not part of this PR):
- The constellation/network graph visualization on the home screen
- A dedicated `/graph` route with a fuller graph experience
- A real recommendation engine to back the "Recommended For Tonight" card
- A `/notifications` route and any notification logic
- A holistic refactor of the heavy inline styles in `src/app/page.tsx` and `src/app/experiences/new/page.tsx` into design-token-only Tailwind utilities

**Outside this product's identity:**
- Pixel-perfect match to the mockup at the level of cosmic particle physics, animated wisps, or 3D effects
- Any change to the scoring AI, schema, or CRUD semantics
- Building a real notifications system

---

## High-Level Technical Design

The redesign is layered and dependency-ordered: design tokens flow into shells, shells host new components, the home page composes them. Existing routes inherit the palette via tokens and a light per-page palette pass.

```
┌───────────────────────────────────────────────────────────────┐
│ U1: Design tokens (globals.css) — dark cosmic palette         │
│      ↓                                                         │
│ U2: PhoneFrame restyle  +  Omni branding (layout metadata)    │
│      ↓                                                         │
│ U3: BottomTabBar redesign (Home/Graph/Notifications/Profile)  │
│      ↓                                                         │
│ U4: ExperienceCard restyle + userEnjoyment pill + label rename│
│      ↓                                                         │
│ U5: RateLatestExperienceCard  +  updateUserEnjoyment action   │
│ U6: RecommendedTonightCard  (static placeholder)              │
│      ↓                                                         │
│ U7: Home page composition (page.tsx) + per-route palette pass │
└───────────────────────────────────────────────────────────────┘
```

Home screen target layout (vertical stack inside the existing `PhoneFrame`):

```
┌──────────────────────────────────────────┐
│  Omni                       (avatar) ●   │
│  What you loved. What you'll love next.  │
├──────────────────────────────────────────┤
│  ▸ Rate Your Latest Experience           │
│    [name • date • optional location]     │
│    [── red →→→ green slider ──●──]       │
├──────────────────────────────────────────┤
│  Your experiences (restyled feed)        │
│   ┌─────────────────────────┐            │
│   │ name | date | category  │            │
│   │ ❤ 7.2  💰 6.8  🌟 8.5   │ ← pills    │
│   │              (incl. user-enjoyment)  │
│   └─────────────────────────┘            │
├──────────────────────────────────────────┤
│  Recommended For Tonight (placeholder)   │
│   [img]  Candlelit chamber music picnic  │
│          Live Music · Outdoor · Intimate │
│   [94% match ring]                       │
│   Because you loved cozy live music…     │
├──────────────────────────────────────────┤
│  🏠 Home   🌐 Graph   🔔 Notif   👤 Prof │
└──────────────────────────────────────────┘
```

*This sketch is directional guidance for review, not implementation specification. The implementing agent should treat it as context, not code to reproduce.*

---

## Implementation Units

### U1. Dark cosmic design tokens + PhoneFrame restyle

**Goal:** Establish the dark cosmic palette as global CSS variables and update the device-frame chrome so every downstream component picks up the new look automatically.

**Requirements:** R1, R11

**Dependencies:** None (foundation unit)

**Files:**
- `src/app/globals.css` (modify)
- `src/components/phone-frame.tsx` (modify)

**Approach:**
- Replace the current `--background` / `--foreground` pair with a richer token set: `--bg-base` (deep navy/black), `--bg-elevated` (card surface), `--bg-glass` (translucent surface for glassmorphism cards), `--text-primary`, `--text-muted`, `--accent-purple`, `--accent-amber`, `--accent-blue`, `--border-subtle`, plus a `--gradient-cosmic` for the phone-frame surround.
- Remove the `prefers-color-scheme: dark` block — the app is now dark by default.
- Update `body` font-family to use the existing `--font-geist-sans` (it's already loaded in `layout.tsx` but globals.css overrides with Arial — the override is incorrect and noted in cleanup).
- Restyle `PhoneFrame` so the outer container shows the cosmic gradient (replace `bg-gray-100`), the device shell uses the new dark tokens (replace `bg-white`, `border-gray-900`), and the inner surface uses `--bg-base`.
- Add a subtle radial-gradient background inside the device to evoke the mockup's nebula glow.

**Patterns to follow:**
- Existing CSS-variable approach in `src/app/globals.css` — keep the `:root` + `@theme inline` structure
- shadcn/ui's neutral base — extend rather than replace its tokens

**Test scenarios:**
- Test expectation: none — pure visual restyle, no behavioral change. Verification is by manual screenshot review against the mockup at 375px viewport.

**Verification:**
- Visit `/` in a browser at 375px width: outer surround shows the cosmic gradient, device shell is dark, no flash of light theme on initial paint.
- All existing pages (already loaded) remain navigable; no console errors.

---

### U2. Rebrand to "Omni" + OmniHeader component

**Goal:** Replace "LifeScore" branding with "Omni" everywhere it surfaces and create the reusable Omni header component used at the top of the home page.

**Requirements:** R2, R3

**Dependencies:** U1

**Files:**
- `src/app/layout.tsx` (modify)
- `src/components/omni-header.tsx` (create)
- `src/components/phone-frame.tsx` (verify metadata propagation, no edits expected)

**Approach:**
- In `layout.tsx`, update `metadata.title` to `"Omni"` and `metadata.description` to `"What you loved. What you'll love next."`.
- Create `OmniHeader`: a server component (no interactivity needed) rendering the wordmark in a serif-leaning display style (fall back to Geist if no display font is available — do NOT add a new font in this round; flag in deferred), the tagline below in muted text, and a small circular icon/avatar slot top-right (use a placeholder div with the cosmic gradient + a small lucide icon, since user avatars aren't part of the data model).
- Header should be roughly 120px tall, full-bleed within the device, with a subtle glow under the wordmark.

**Patterns to follow:**
- Existing functional components in `src/components/` (no class-component patterns)
- Tailwind utility-first styling with palette tokens from U1

**Test scenarios:**
- Test expectation: none — pure presentational component with no logic. Verification by manual screenshot review and a quick check that document title is "Omni" in the browser tab.

**Verification:**
- Document title shows "Omni" in the tab.
- Navigate to `/` — header renders with the wordmark and tagline matching mockup vibe (allowing for typography fallback).

---

### U3. Bottom navigation redesign

**Goal:** Restyle the bottom tab bar to match the mockup: icons + labels, dark glass surface, Home/Graph/Notifications/Profile (Notifications disabled). Add `lucide-react` as a dependency.

**Requirements:** R4

**Dependencies:** U1

**Files:**
- `package.json` (modify — add `lucide-react`)
- `package-lock.json` (regenerated)
- `src/components/bottom-tab-bar.tsx` (modify)

**Approach:**
- Add `lucide-react` to `dependencies` (latest stable). shadcn/ui already expects it; this is the conventional pairing.
- Update `TABS` array: rename `feed` → `home` (label "Home", `Home` icon), keep `compare` slot but rename it `notifications` (label "Notifications", `Bell` icon, `disabled: true`, no route), rename `insights` → `graph` (label "Graph", `Network` or `GitBranch` icon, route stays `/insights`), keep `profile` (label "Profile", `User` icon).
- Replace text-only triggers with icon-above-label layout (icon ~22px, label ~10px caption beneath).
- Active tab gets an amber/purple glow (use `--accent-amber` from U1) on both icon and label; inactive tabs use `--text-muted`.
- Surface uses `--bg-elevated` with a top border in `--border-subtle`.
- Notifications tab gets a small red dot indicator (matches mockup) — purely decorative, no unread-count source.

**Patterns to follow:**
- Existing shadcn `Tabs` usage in `bottom-tab-bar.tsx` — keep `Tabs`/`TabsList`/`TabsTrigger` with `asChild` Link wrapping
- Existing `usePathname`-based active-tab detection — extend pathname mapping to include the renamed routes

**Test scenarios:**
- Visiting `/` — Home tab is highlighted, others are not. Tap Graph → navigates to `/insights`. Tap Profile → navigates to `/profile`. Tap Notifications → no navigation (disabled).
- Visiting `/insights` — Graph tab is highlighted.
- Visiting `/profile` — Profile tab is highlighted.
- Visiting `/experiences/new` or `/experiences/[id]` — no tab is highlighted (or Home stays highlighted as a fallback — implementer's call, document the decision).
- Test expectation for visual styling: none — manual screenshot review.

**Verification:**
- Manual: tap each enabled tab and confirm navigation.
- Active-state highlight reflects current route on every page where the tab bar appears.

---

### U4. Experience feed card restyle + userEnjoyment pill + AI label rename

**Goal:** Restyle `ExperienceCard` to dark glassmorphism, add a dedicated `userEnjoyment` subscore pill (when `metadata.userEnjoyment` is present), and rename the AI "enjoyment" label to "Interest Match" in pill display.

**Requirements:** R8, R9, R11

**Dependencies:** U1

**Files:**
- `src/components/experience-card.tsx` (modify)
- `src/components/subscore-icon.tsx` (modify — add `userEnjoyment` config + rename `enjoyment` label)
- `src/components/subscores-grid.tsx` (modify — same label rename for the detail-page breakdown so the rename is consistent)
- `src/db/queries.ts` (verify the existing `listExperiencesWithLatestScore` already returns `experience.metadata` so the card can read `metadata.userEnjoyment` — the schema confirms this; no change expected)
- `src/app/page.tsx` (modify — pass `userEnjoyment` from `experience.metadata` into `ExperienceCard`)

**Approach:**
- `ExperienceCard`: replace `bg-white` / `bg-card` with `--bg-glass` token, soft border with `--border-subtle`, subtle inner glow on hover. Composite score number sits on a faint glow disk. Date/category text uses `--text-muted`.
- Add `userEnjoyment?: number` to `ExperienceCardProps`. When defined and `>= 0`, prepend a dedicated pill to the row of subscore pills, before the AI top-three.
- In `subscore-icon.tsx`, add a new entry under `SUBSCORE_CONFIG` keyed `userEnjoyment` (label "Enjoyment", icon `💖`, color derived from the same red→yellow→green hue calculation used in `subscores-grid.tsx` rather than a fixed Tailwind class). Extract the color formula into a small helper if not done already.
- In `subscore-icon.tsx`, change the `enjoyment` config: `label: 'Interest Match'`, `icon: '🎯'`, `color: 'text-amber-400'` (or equivalent).
- In `subscores-grid.tsx`, update `SUBSCORE_CONFIG['enjoyment'].name` from `'Enjoyment'` to `'Interest Match'` so the detail-page breakdown matches.
- Verify `experience.metadata` is structurally typed so accessing `metadata?.userEnjoyment` is type-safe — the schema already stores `metadata` as JSON; tighten the page-level type if needed.

**Patterns to follow:**
- Existing `SubscorePill` shape in `src/components/subscore-icon.tsx`
- Existing red→green hue formula in `src/components/subscores-grid.tsx` (`scoreColors` function)

**Test scenarios:**
- Card with `metadata.userEnjoyment = 8.0` and a complete scoring run renders the user-enjoyment pill (💖 8.0) plus the existing top-3 AI subscore pills.
- Card with `metadata.userEnjoyment = undefined` renders only the existing AI subscore pills (no user-enjoyment pill, no empty placeholder).
- Card with `metadata.userEnjoyment = 0` still renders the pill (zero is a valid rating).
- Card with status `'pending'` or `'streaming'` continues to show the analyzing skeleton — userEnjoyment pill does not render until the run is complete (document this as a deliberate visual choice — pre-completion cards stay focused on the loading state).
- AI subscore named `enjoyment` displays as "Interest Match" / 🎯 in both `SubscorePill` (feed) and `SubscoresGrid` (detail page).
- All other AI subscores (Health, Value, Social, Schedule, Values, Style) render unchanged.
- Test expectation: smoke render tests for each scenario above using existing test runner. If no test runner is configured today, document scenarios as a manual checklist instead of writing new tests in this round (defer test infrastructure decisions).

**Verification:**
- Visual: feed cards visibly match the dark glassmorphism look; userEnjoyment pill is visually distinct (gradient color from slider) from the AI pills.
- Detail page (`/experiences/[id]`): "Interest Match" appears in place of "Enjoyment" in the breakdown grid; the user-enjoyment row at the top still shows "Your enjoyment" wording (this is the user-rated row, no rename needed).

---

### U5. RateLatestExperienceCard + updateUserEnjoyment server action

**Goal:** Build the home "Rate Your Latest Experience" card. It pulls the most recent experience for the current user, displays its name + formatted date + optional metadata snippet, and embeds the existing `EnjoymentSlider` so the user can set or change `metadata.userEnjoyment` from the home screen. Persist edits via a new server action.

**Requirements:** R6, R10

**Dependencies:** U1, U2

**Files:**
- `src/db/queries.ts` (modify — add `updateExperienceMetadata(id, partialMetadata)` helper)
- `src/app/actions/update-user-enjoyment.ts` (create — new server action file colocated under `src/app/actions/`)
- `src/components/rate-latest-experience-card.tsx` (create — client component wrapping `EnjoymentSlider` + arrow-link)
- `src/components/enjoyment-slider.tsx` (modify — minor token updates so the slider thumb/border read well on the new dark surface)

**Approach:**
- Add `updateExperienceMetadata(id, partial)` to `src/db/queries.ts` — fetches the existing row, merges `partial` into `metadata` (preserving other keys like `cost`, `socialShape`, etc.), writes back via `db.update`. Single transaction.
- Create the server action `updateUserEnjoyment(experienceId, value)` — auth-checks via `getCurrentDid()`, verifies the experience belongs to the caller, clamps `value` to [0, 10], calls `updateExperienceMetadata`. Returns `{ ok: true }` on success or throws.
- `RateLatestExperienceCard` is a client component (`'use client'`) that takes `{ experienceId, name, formattedDate, locationLabel?, initialEnjoyment }` as props. Holds local state for the slider value, debounces persistence (~300ms after last change), calls the server action, shows a tiny saving/saved indicator. On the right edge of the card, a chevron-arrow link routes to `/experiences/[id]` (matching the mockup affordance).
- The slider thumb's `border: 3px solid #1e293b` (light theme) is replaced with a dark-theme-friendly variant — use the new accent-amber token for the thumb border so it pops on dark surfaces.
- The home page (U7) is responsible for: deciding which experience is "latest" (top of `listExperiencesWithLatestScore`), passing in the current `userEnjoyment` (default to `5.0` if undefined), rendering the card, or rendering an empty-state CTA when no experiences exist yet.
- `locationLabel` is derived from `metadata` — there's no explicit location field today, so for now: pass `metadata.socialShape` or omit. Document this as a deferred enhancement when a real location field is added.

**Patterns to follow:**
- Existing server action in `src/app/experiences/new/actions.ts` for action signatures (`'use server'`, `getCurrentDid`, throw on auth failure)
- Existing `EnjoymentSlider` from `src/components/enjoyment-slider.tsx` — reuse as-is, just dark-theme-tweak the thumb border

**Test scenarios:**
- Setting `metadata.userEnjoyment` from `undefined` to `7.5` via the slider persists the value; reload `/` and the slider initializes at 7.5.
- Updating an existing `userEnjoyment` from `5.0` to `2.0` persists the change without clobbering other `metadata` keys (e.g., `cost`, `socialShape`, `aesthetic`).
- Calling `updateUserEnjoyment` with an `experienceId` that does not belong to the current DID throws and does NOT mutate the row.
- Calling `updateUserEnjoyment` with a value outside [0, 10] is clamped (e.g., 12 → 10, -1 → 0).
- Calling `updateUserEnjoyment` on an experience whose `metadata` is `null` initializes `metadata` with `{ userEnjoyment: value }` rather than throwing.
- Tapping the chevron-arrow on the card navigates to `/experiences/[id]` for the latest experience.
- When no experiences exist, the card is replaced with the existing empty-state CTA ("Create your first experience"), styled in the new dark theme.
- Debouncing: rapid drags on the slider do not fire a server action per change event; only the settled value persists (within ~300ms).

**Verification:**
- Manual: drag the slider on the home card, refresh, value persists. Open `/experiences/[id]` for that experience and confirm "Your enjoyment" row in the detail page reflects the same value.
- DB inspection (`sqlite3 lifescore.db 'select metadata from experiences ...'`): `metadata` JSON contains the updated `userEnjoyment` and retains other keys.

---

### U6. RecommendedTonightCard placeholder component

**Goal:** Build a static placeholder card matching the "Recommended For Tonight" section of the mockup. Hardcoded sample data, clearly marked as a UI shell.

**Requirements:** R7

**Dependencies:** U1

**Files:**
- `src/components/recommended-tonight-card.tsx` (create)
- `public/sample-recommendation.jpg` (create — single placeholder image, reuse a stock-style or simple gradient if no asset is available)

**Approach:**
- Pure presentational component, no props in this round. Hardcoded:
  - Image thumbnail (square, ~80px, with a glow ring)
  - Title: "Candlelit chamber music picnic" (or similar from the mockup)
  - Time + place line: "Golden Gate Park · 7:30 PM"
  - Tag pills: "Live Music", "Outdoor", "Intimate", "Acoustic"
  - Right side: a circular ring labeled "94% match"
  - Below: rationale row with sparkle icon — "Because you loved [cozy live music], [handmade pasta], and [walkable evenings]." with each phrase highlighted in a different accent color (amber / purple / blue).
- Component file should open with a `// TODO: replace with real recommendation source — see deferred plan.` comment.
- The percentage ring uses pure SVG (stroke-dasharray) — no chart library.
- Card uses `--bg-glass` with a stronger border and a glow ring matching the percentage color.

**Patterns to follow:**
- Existing card components — wrap content in shadcn `Card` with the new dark tokens
- SVG ring pattern — keep it ~50 lines, no new dep

**Test scenarios:**
- Test expectation: none — purely static visual placeholder. The `TODO` comment in the file is the sole "test" that this is intentionally placeholder code.

**Verification:**
- Renders on the home screen (after U7) at the bottom of the content area.
- Matches the mockup layout at 375px viewport.

---

### U7. Home page composition + per-route palette pass

**Goal:** Compose the new home page from U2/U5/U6 components, restyle the existing feed list inline within the page, and apply a light dark-theme palette pass to the remaining routes (`/experiences/[id]`, `/experiences/new`, `/insights`, `/profile`, `/sign-in`).

**Requirements:** R5, R10, R11

**Dependencies:** U2, U3, U4, U5, U6

**Files:**
- `src/app/page.tsx` (modify — major restructure)
- `src/app/experiences/[id]/page.tsx` (modify — palette swap only)
- `src/app/experiences/new/page.tsx` (modify — palette swap only, keep layout)
- `src/app/insights/page.tsx` (modify — palette swap only)
- `src/app/profile/page.tsx` (modify — palette swap only)
- `src/app/sign-in/page.tsx` (modify — palette swap only)

**Approach:**
- `src/app/page.tsx` (home):
  - Replace the sticky white header with `<OmniHeader />` (U2).
  - Below the header: derive `latestExperience` from the first item of `listExperiencesWithLatestScore`. If present, render `<RateLatestExperienceCard ... />` (U5); if not, render the dark-themed empty state CTA inline.
  - Below the Rate card: render the rest of the experiences as a dark-themed list using the restyled `ExperienceCard` (U4). When the user has 0 or 1 experiences, this section is empty — that is intended.
  - Below the feed: render `<RecommendedTonightCard />` (U6).
  - Remove the floating "+" action button OR restyle it as a small amber-glow circle anchored above the bottom nav (implementer's choice — flag in deferred). The mockup has no FAB; keeping the create-experience CTA available somewhere is required, since `/experiences/new` is the only way to add experiences. Pragmatic default: keep the FAB, restyle it amber/purple to match the cosmic accents.
- For each non-home route, the palette pass replaces inline `backgroundColor: 'white'`, `color: '#666'`, `bg-white`, `bg-gray-50`, etc. with token-driven equivalents. No layout changes. Forms keep their structure; just inputs, labels, and buttons get the new dark surface treatment.
- For `/insights/page.tsx`, the dark palette pass also implies the page is now reachable as the "Graph" tab — confirm the page header/title renders sensibly under "Graph" framing (rename the page heading from "Insights" to "Graph" for consistency with the nav label).

**Patterns to follow:**
- Existing `'use server'` page composition in `src/app/page.tsx`
- Existing inline-style approach in `src/app/experiences/new/page.tsx` — minimum-touch swap (replace color values with token references) rather than rewriting

**Test scenarios:**
- Home with 0 experiences: header → empty-state CTA where Rate card would be → no feed → Recommended placeholder → bottom nav.
- Home with 1 experience: header → Rate Latest card showing that experience → no feed (or single empty/restyled card if implementer prefers) → Recommended placeholder → bottom nav.
- Home with 5 experiences: header → Rate Latest card showing the most recent → 4-card feed below → Recommended placeholder → bottom nav.
- Navigating to `/insights` → page renders under the dark palette, heading reads "Graph".
- Navigating to `/experiences/new` → form remains usable, all inputs visible with adequate contrast (WCAG AA at minimum for body text).
- Navigating to `/sign-in` → form remains usable, branding reflects "Omni".
- Submitting the new experience form continues to work exactly as before (round-trip through `createAndScoreExperience`).
- Deleting an experience from `/experiences/[id]` continues to work exactly as before.

**Verification:**
- Manual: walk through every route, confirm dark palette is consistent (no flashes of white card, no unreadable text).
- Manual: create an experience, set userEnjoyment from the home Rate card, confirm it appears as a pill on its experience card in the feed and as the user-enjoyment row on its detail page.

---

## Key Technical Decisions

| Decision | Rationale |
|----------|-----------|
| Use the existing `EnjoymentSlider` on the home Rate card instead of stars from the mockup | The user explicitly asked to swap stars for the red→green slider. Reusing the existing component preserves UX consistency between the create form and the home Rate card and avoids new code. |
| Defer the constellation graph viz | User chose "Defer the graph viz" when offered scope options. Keeping the home as cards + restyled feed lets us ship the rebrand cleanly and tackle the graph as its own focused effort with proper viz library evaluation. |
| Display-only rename of AI "enjoyment" → "Interest Match" | The user wants user-rated enjoyment elevated to first-class. Keeping both labeled "Enjoyment" would confuse the feed. Renaming the schema field would force a migration; renaming only the UI label is reversible and zero-cost. |
| `lucide-react` over inline SVG icons | shadcn/ui (already in use via `components.json`) standardizes on `lucide-react`. One new dep, well-maintained, tree-shakable. Inline SVGs would balloon the nav and other components. |
| Static `RecommendedTonightCard` as a hardcoded placeholder | User explicitly chose "Static placeholder". A real recommendation engine is a significant separate feature and would derail the redesign. The component file carries a TODO that points future work at it. |
| Home keeps the existing experience feed in the slot where the graph would sit | Once the graph is deferred, the home would have a large empty area. Reusing the feed there preserves all existing browse-experiences functionality and keeps the screen substantive. |
| `lucide-react`'s `Network` (or `GitBranch`) icon for Graph tab | Closest semantic match to the constellation aesthetic. Final icon choice can be swapped at implementation without re-planning. |
| Notifications tab is a disabled placeholder reusing the existing `disabled: true` mechanism | Mirrors how Compare was handled today. Zero risk of an accidental dead-link nav. |
| Display label "Graph" for the existing `/insights` route | The user wants the nav to look like the mockup. Keeping the route path stable avoids breaking deep links and the existing query/grouping logic. We rename the page heading to "Graph" to match the nav label. |
| Restyle existing inline-styled pages with a palette swap, not a rewrite | Several pages (`page.tsx`, `experiences/new/page.tsx`) use heavy inline styles. A full conversion to Tailwind-only is a separate refactor; this round only swaps the color values to keep the diff minimal and focused. |
| Debounced persistence on the home slider (~300ms) | Slider drags fire many `change` events. Sending one server action per event is wasteful and creates write contention. 300ms is the standard interaction-response threshold and matches user expectations. |

---

## Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|-----------|
| Next.js 16.2.6 has breaking changes from the standard Next.js (per AGENTS.md) that affect server actions, fonts, or image handling. | Medium | Medium — could surface only at runtime. | Before each implementation unit that touches Next.js APIs (server actions in U5, fonts in U2, layout metadata in U2), the implementer reads the relevant page in `node_modules/next/dist/docs/` per the AGENTS.md instruction. |
| Inline styles in `src/app/page.tsx` and `src/app/experiences/new/page.tsx` are extensive — palette swap may introduce accidental visual regressions. | Medium | Low — visual only, easy to spot. | Per-route walkthrough in U7 verification step. Keep inline-style edits to color/background values; do not change layout properties. |
| `userEnjoyment` is stored in `metadata` JSON; concurrent edits from the home card and the create form could clobber other metadata keys. | Low | Medium — data loss in `metadata`. | `updateExperienceMetadata` performs a fetch-merge-write to preserve unrelated keys. Test scenario in U5 covers this explicitly. |
| Slider thumb visibility on the new dark surface — current thumb has `border: 3px solid #1e293b` (light theme assumption). | Medium | Low — usability bug. | U5 explicitly tweaks the thumb border to use accent-amber, with manual contrast verification. |
| `lucide-react` install bloats bundle / conflicts with existing deps. | Low | Low. | Standard shadcn/ui pairing. Tree-shakable per icon. Pin to a recent stable version in `package.json`. |
| The "Recommended" placeholder may mislead users into thinking a real recommendation engine exists. | Low | Low. | Add a small caption or `(sample)` tag on the card so it reads as illustrative. Document in U6. |
| The home experience feed in the graph slot makes the home long; mobile scrolling may hide the Recommended card. | Medium | Low | Acceptable trade-off given graph is deferred. The nav is fixed-bottom so it always remains accessible. |
| Renaming AI "enjoyment" → "Interest Match" only in display, while subscore keys remain `enjoyment`, may confuse future implementers reading code. | Medium | Low | Add a 1-line comment in `src/lib/scoring/simple.ts` near the `enjoyment` field documenting the display-rename for traceability. |

---

## System-Wide Impact

- **Routes:** No new routes. `/insights` is unchanged structurally; only its display heading changes. No `/notifications` route is added (nav slot is disabled).
- **Data model / schema:** Zero changes. `metadata.userEnjoyment` is already an existing field used by the create form.
- **Server actions:** One new action (`updateUserEnjoyment`). Existing actions (`createAndScoreExperience`, delete handler) untouched.
- **AI/scoring:** Untouched. The 7 AI subscores (including the schema field `enjoyment`) continue to flow through `src/lib/scoring/simple.ts` exactly as today.
- **Auth:** Unchanged. The new server action uses the existing `getCurrentDid()` pattern and ownership check.
- **API routes:** `src/app/api/score/route.ts` is untouched.
- **Bundle size:** `lucide-react` is added (~12KB gzipped per icon, tree-shaken).
- **Performance:** Adding the dark theme tokens is free. The home's slider debounce keeps server-action writes bounded.
- **Affected stakeholders:** End users (visual change is significant — they should be informed). No backend or ops impact.

---

## Verification Strategy

This is a UI redesign; verification leans heavily on manual visual review at the target viewport (375px width — the existing `PhoneFrame`).

**Per-unit verification** is documented inline in each implementation unit above.

**End-to-end smoke test (manual, run after U7):**
1. Open the app at `/`. Confirm dark cosmic theme, "Omni" wordmark, tagline.
2. With 0 experiences: empty-state CTA in the dark theme; tap → `/experiences/new` loads in the dark palette.
3. Create an experience with `userEnjoyment = 7.0` via the form. Submit. Detail page (`/experiences/[id]`) loads in the dark palette and "Your enjoyment" row shows 7.0.
4. Navigate back to `/`. Rate Latest card is visible with the just-created experience and slider initialized at 7.0.
5. Drag the slider on the home Rate card to 9.0. Wait ~500ms. Refresh. Slider initializes at 9.0.
6. Detail page now reflects 9.0 in the "Your enjoyment" row.
7. Create a second experience. Now the home shows: Rate card (latest = #2) → feed item (#1) → Recommended placeholder.
8. Feed card for #1 shows the user-enjoyment pill with the appropriate gradient color.
9. Feed card for #1 shows AI subscore pills, including "Interest Match" 🎯 (formerly "Enjoyment").
10. Tap "Graph" in nav → `/insights` loads with the new dark palette and heading "Graph".
11. Tap "Profile" → `/profile` loads in the new dark palette.
12. Tap "Notifications" → no navigation, indicator is visible but tab is disabled.
13. Tap "Home" → returns to `/`.
14. Tap the chevron on the Rate Latest card → routes to `/experiences/[id]` for the latest experience.
15. Browser console shows no errors throughout.
16. WCAG AA contrast check on body text using a browser dev tool spot-check.

**Test infrastructure note:** The repo currently has no test runner configured (no `vitest`, `jest`, or test script in `package.json`). This plan does NOT introduce one. Test scenarios in each unit are documented as manual-checklist items unless a test runner is added in a separate plan. If `ce-work` later adds a test runner, the U4 and U5 scenarios are the strongest candidates for first automated coverage.

---

## Deferred Implementation Notes

These are knowable only at implementation time, not now:

- Exact lucide icon for the "Graph" tab (`Network`, `GitBranch`, `Sparkles`, etc.). Implementer picks the best fit visually.
- Exact debounce window for the home slider — 300ms is the proposal; tune up or down based on feel.
- Whether to keep the FAB (`+`) on the home or relocate the create-experience CTA — recommend keeping a restyled FAB; revisit if it competes visually with the Recommended card.
- Whether the empty-state CTA on the home is its own component or stays inline. Inline is fine for one-off use.
- Whether `RateLatestExperienceCard` shows "saving…" / "saved" state visually. Recommend a subtle text label only.
- Exact cosmic gradient values — implementer may iterate against the mockup until it feels right.
- A real display font for "Omni" (the mockup's wordmark uses a serif-display style). Adding a new font (e.g., Cormorant, Playfair) is a small extra Google Font import — flag separately if desired.
- Whether to add a tiny `(sample)` ribbon on the `RecommendedTonightCard`. Recommended for honesty; exact placement is up to the implementer.

---

## Dependencies / Prerequisites

- `lucide-react` (new dep, added in U3)
- Existing: `next` 16.2.6, `react` 19.2.4, `tailwindcss` ^4, `motion` ^12.38.0, `drizzle-orm` ^0.45.2, shadcn/ui components already vendored.
- AGENTS.md instruction to read `node_modules/next/dist/docs/` before writing Next.js-touching code applies to this plan.
