# LifeScore

LifeScore is an intelligent experience rating and discovery platform powered by Claude. It uses multi-dimensional scoring (personal fit + crowd aggregate) to help you understand the value and impact of your life experiences through AI-driven analysis.

## Quick Description

LifeScore analyzes your experiences across seven dimensions—cognitive, emotional, social, physical, creative, adventure, and learning—to produce a personalized "For You" score and an aggregate "Crowd" score. View live reasoning traces in the detail screen and discover cross-experience patterns through insights.

## Getting Started

### Environment Setup

You'll need two API keys:

1. **WAVESPEED_API_KEY** — Get from [wavespeed.ai](https://wavespeed.ai)
2. **NEWNAL_API_KEY** — Get from [newnal.ai](https://newnal.ai)

Add them to `.env.local`:

```bash
WAVESPEED_API_KEY=sk-...
NEWNAL_API_KEY=sk-...
```

### Install and Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with your DID.

## Architecture

### Feed Screen
The feed displays a list of your experiences with composite scores—both "For You" (personalized fit) and "Crowd" (aggregate community rating). Each card shows quick summary metrics and links to detail.

### Detail Screen
Deep dive into any experience. See:
- **Score Hero**: Your personalized "For You" score and crowd aggregate
- **Subscores Grid**: Seven-dimension breakdown (cognitive, emotional, social, etc.)
- **Live Reasoning Trace**: Real-time agent analysis while scoring runs
- **Share Button**: Send the experience and AI reasoning to a Personal AI via Newnal

### Insights Tab
Cross-experience pattern analysis powered by Claude. Query insights like "What categories am I enjoying most?" and receive LLM-generated summaries of your experience patterns across all your data.

### Two-Score Model
- **For You Score**: Weighted by your personal profile and behavior; values what fits your goals and lifestyle
- **Crowd Score**: Aggregate of all users' ratings; indicates broad consensus on value

## Tech Stack

- **Next.js 16** — React framework with App Router
- **Tailwind CSS v4** — Styling and responsive design
- **shadcn/ui** — Component library
- **Motion** — Smooth animations
- **Vercel AI SDK v6** — Streaming and tool use with Claude
- **Wavespeed API** — OpenAI-compatible endpoint for Claude models
- **Drizzle ORM v0.45** — Type-safe database queries
- **SQLite (better-sqlite3)** — Persistent experience and scoring data
- **Zod v4** — Schema validation for all API responses and forms

## Known Limitations (v1)

- **Raw Data**: Wavespeed API provides only bracketed/indexed data (e.g., "spending_bracket: 50-100") rather than precise values; scores reflect these constraints
- **Compare Tab**: Deferred to v2; currently no experience-to-experience comparison view
- **Photos**: Generic category icons only; no real image upload in v1
- **SQLite Deployment**: Vercel serverless doesn't support persistent SQLite; use Fly.io or Railway for production deployment
- **Rate Limits**: Newnal API has per-user rate limits; UI surfaces errors gracefully

## Running the Verification Gate

The full test suite includes TypeScript type checking, linting, unit tests, and an end-to-end smoke test:

```bash
# TypeScript
npx tsc --noEmit

# ESLint
npx eslint .

# Unit tests
npm run test

# E2E smoke test (requires env vars)
npx tsx scripts/e2e.ts

# Deprecated pattern check (should be 0 hits)
grep -rE "framer-motion|toAIStream|StreamingTextResponse|maxSteps|middleware\.ts" src/
```

All must exit with code 0 to pass.

## Project Structure

```
src/
├── app/                          # Next.js App Router
│   ├── page.tsx                  # Feed screen
│   ├── api/score/route.ts        # Streaming scoring endpoint
│   ├── experiences/[id]/page.tsx # Detail screen
│   └── ...
├── components/                   # React components
│   ├── ui/                       # shadcn/ui primitives
│   ├── share-circle-sheet.tsx    # Share via Newnal UI
│   ├── rate-trace.tsx            # Live streaming trace renderer
│   └── ...
├── db/                           # Database layer
│   ├── schema.ts                 # Drizzle schema
│   ├── queries.ts                # Database queries
│   └── index.ts                  # Client initialization
├── lib/
│   ├── auth.ts                   # DID cookie management
│   ├── llm.ts                    # Wavespeed/Claude setup
│   ├── scoring/                  # Scoring agent logic
│   │   ├── agent.ts              # System prompt and tools
│   │   └── tool-handlers.ts      # Tool implementations
│   ├── newnal/                   # Newnal API client
│   │   ├── client.ts             # API methods
│   │   └── types.ts              # Zod schemas
│   └── toast.ts                  # Toast notification utility
└── scripts/                      # Utilities
    └── e2e.ts                    # End-to-end smoke test
```

## Development Workflow

1. **Create Experience** → Feed screen form
2. **Initiate Scoring** → Creates pending run, starts streaming
3. **Live Trace** → Real-time agent steps in detail screen
4. **Scoring Complete** → DB records scores, subscores, rationale
5. **Share** → User selects Personal AI and confirms (explicit, never auto-send)
6. **Insights** → Cross-experience LLM pattern analysis on demand

## License

Private project.
