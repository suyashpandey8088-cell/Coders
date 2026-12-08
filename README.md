# Postmortem AI

> Turn a messy incident Slack channel into a clean, accurate, **cited** postmortem in under a minute — and see exactly how much engineering time it saved.

An AI agent reads a Slack-style channel export, builds a timeline, infers root cause, extracts action items, and drafts a full postmortem where **every claim links back to the source message**. Ships with a realistic 163-message sample incident (a bad config deploy exhausts the checkout DB connection pool → 47 minutes of 502s).

## Quick start

```bash
npm install
cp .env.example .env.local   # optional — see "Environment variables"
npm run dev
```

Open http://localhost:3000, click **Try the demo**, then **Load sample incident**.

> **No API key? No problem.** Without `ANTHROPIC_API_KEY` the sample incident loads a pre-generated, fully-cited result (the demo never breaks). Uploaded exports run a local heuristic analyzer instead.

## Environment variables

| Variable | Where | Required | Purpose |
| --- | --- | --- | --- |
| `ANTHROPIC_API_KEY` | server only (`.env.local`) | no | Enables the live Claude pipeline. Never exposed to the browser. |
| `ANTHROPIC_MODEL` | server only | no | Override the model (default `claude-sonnet-4-5`). |

## Run commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server on :3000 |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `node scripts/generate-sample.mjs` | Regenerate `data/sample-incident.json` |

## 3-minute demo script

1. **0:00 — Landing.** "This is Postmortem AI. One CTA: *Try the demo*." Point at the hero preview — that's the real timeline UI.
2. **0:20 — Load.** Click **Load sample incident**. Explain: 163 messages, a config deploy that set `pool_size: 5` instead of `50`, 47 minutes of 502s. Note the *Sensitive data redacted* indicator (4 messages had emails/keys/URL credentials scrubbed before the model saw them).
3. **0:45 — Watch the agent.** Five steps stream in sequence: reading messages → timeline → root cause → action items → draft. "Each step is a separate model call with structured JSON — not one giant prompt."
4. **1:15 — Overview.** Severity, duration, detection/resolution, impact with inline citations. Click any `[mN]` chip → the right panel opens with the original Slack message, author, and timestamp.
5. **1:45 — Timeline.** Scroll: events reveal, color-coded Detection → Escalation → Mitigation → Resolution, every entry cited.
6. **2:10 — Root cause.** Confidence badges (High/Medium/Low) on the statement *and* each contributing factor; an explicit "what the channel never established" list.
7. **2:30 — Actions & document.** Edit a row, delete another. Open Document: rich-text editor with locked citation chips, Copy MD / PDF / Publish (mocked) in the top bar.
8. **2:50 — Time saved.** Baseline 3h vs measured agent time; drag the *incidents/quarter* and *hourly cost* sliders — the projection counts up. Press **K** for the command palette.

## Architecture

```
src/
├── app/
│   ├── page.tsx                 # Landing page
│   ├── demo/page.tsx            # Stage machine: upload → analyzing → dashboard
│   └── api/analyze/route.ts     # POST → SSE stream of step/meta/result events
├── lib/
│   ├── normalize.ts             # Step 1: parse, assign m1..mN, flag redactions
│   ├── redact.ts                # Regex scrub of emails/keys/tokens/URL creds
│   ├── prompts.ts               # ALL model prompts, commented, one per step
│   ├── pipeline.ts              # 5-step Claude pipeline + fallback ladder
│   ├── citations.ts             # [mN] parsing, Markdown ⇄ HTML
│   ├── session.ts               # localStorage session store (no DB)
│   └── types.ts                 # Shared domain types
├── components/
│   ├── ui/                      # Button, Card, Badge, Slider, Input…
│   ├── landing-nav.tsx, hero-preview.tsx
│   └── demo/                    # upload, analysis, dashboard sections
data/
├── sample-incident.json         # 163-message Slack-style export
└── fallback-result.json         # Pre-generated cited result for the sample
scripts/generate-sample.mjs      # Regenerates the sample dataset
```

**Pipeline** (each step streams to the UI over SSE):

1. **Read** — pure code: normalize messages, assign stable IDs `m1…mN`, redact sensitive values.
2. **Timeline** — Claude → structured JSON events, each with `messageIds`.
3. **Root cause** — Claude → statement + contributing factors + unknowns, each with confidence and citations.
4. **Action items** — Claude → title/owner/priority/dueDate + citations.
5. **Draft** — Claude → Markdown postmortem with inline `[mN]` markers, consuming steps 2–4 for consistency.

**Hard prompt rule:** never state a fact that isn't supported by cited messages; if uncertain → Low confidence and name what's unknown.

**Fallback ladder:** no API key / API error on the sample → pre-generated `data/fallback-result.json`; API error on an upload → local heuristic analyzer. The demo never breaks.

## Mocked vs. real

### Real
- ✅ Full multi-step SSE pipeline with per-step progress streaming
- ✅ Message normalization, stable `m1..mN` IDs, Slack markup cleanup
- ✅ Regex redaction of emails, API keys, AWS/Slack/GitHub tokens, JWTs, URL credentials — applied server-side before any model call (4 hits in the sample)
- ✅ Claude integration (when `ANTHROPIC_API_KEY` is set) with structured JSON per step
- ✅ All citations resolve to real messages; panel shows the original text, author, timestamp, redaction notice
- ✅ Editable action items (add/edit/delete) and rich-text postmortem editor with Markdown round-trip
- ✅ Copy as Markdown (clipboard), Download as PDF (browser print dialog with print stylesheet)
- ✅ Time-saved math with editable baseline, live agent duration, projection sliders, Recharts bar, count-up animation
- ✅ Command palette (K / ⌘K), theme toggle, localStorage persistence across refresh
- ✅ Sample dataset: 163 messages generated by `scripts/generate-sample.mjs`

### Mocked (clearly labeled in the UI)
- 🤖 **Publish to Confluence / Notion** — simulated 900 ms call + success toast
- 🤖 **Create Jira tickets** — simulated call + success toast ("N tickets created (mock)")
- 🤖 **Fallback result** for the sample incident (when no API key / API error) — pre-generated, hand-verified citations
- 🤖 **Local heuristic analyzer** for uploads without an API key — keyword-based, marked `mode: "local"` in the UI

## Notes & assumptions

- **Next.js route handlers instead of FastAPI** — the spec allowed either; one runtime keeps the demo a single `npm run dev`.
- **No database** — the last analysis persists in `localStorage` (`pm-last-analysis`); actions/document edits live in memory for the session.
- **PDF export uses the browser print dialog** (print stylesheet hides chrome) rather than a server PDF library — zero extra deps, works offline.
- **Model default `claude-sonnet-4-5`** — override with `ANTHROPIC_MODEL` if your account uses a different ID.
- **Duration** = first detection event → last resolution event in the extracted timeline.
- **Severity** for live Claude runs is inferred from the draft text (`SEV-1/2/3`); the sample fallback carries `SEV-1` explicitly.
- **Names, metrics, and the incident itself are fictional**; the sample data is generated, not a real Slack export.
- Keyboard: `K` or `⌘K` opens the command palette (suppressed while typing), `Esc` closes overlays.
- `prefers-reduced-motion` disables aurora drift, count-ups, stagger, and panel springs.

## Tech stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · Framer Motion · Lucide · Recharts · Radix primitives · sonner · @anthropic-ai/sdk · fontsource (Inter / Instrument Serif / JetBrains Mono)
