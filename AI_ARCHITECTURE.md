# ServiceHeroLink AI platform

How the AI in ServiceHeroLink works, how it was tested, and how to run it. All numbers below
were measured by `npm run eval:ai` and `npm test`; see `evals/ai-platform-report.md` for the
latest run.

## 1. Features

| Area | What it does | Where |
| --- | --- | --- |
| Shared AI layer | One `askAI()` for every feature: Claude → Gemini → OpenAI → rules, validated structured output, cache, per-user rate limits, privacy-safe usage log (`AiEvent`) | `src/lib/ai.ts` |
| Matching engine v2 | Hybrid score (6-part fit + growth) with meaning similarity from a **learned taste vector** (Rocchio relevance feedback from applies, saves, completions and skips), **pgvector** nearest-neighbour search, "hidden gems" a keyword search would miss, and a full explanation per match | `src/lib/recommend.ts`, `matching.ts`, `taste.ts`, `vector-search.ts`, `match-explain.ts`, `match-service.ts`; page `/matches` |
| ServiceHero AI | Agent with 10 permission-checked tools (search, matches, listing details, organizations, hours/goal, history, schedule, career plan, Squad, application help). Proposes apply/save/goal actions that the student confirms. Basic (rule) mode when no AI is available | `src/lib/hero/*`; page `/hero`; `POST /api/hero` |
| Voice input | Records ≤30 s, converts to WAV in the browser, transcribed by Gemini (OpenAI backup), or the browser's own recognition | `src/components/VoiceButton.tsx`, `transcribeAudio()` in `ai.ts`; `/api/ai/transcribe` |
| Demand forecasting | Predicts sign-ups per upcoming event, a likely range, understaffing risk, best time to start recruiting. From-scratch gradient boosting / random forest / ridge, chosen on validation, cross-checked with scikit-learn | `src/lib/ml/models.ts`, `src/lib/demand/*`; page `/org-dashboard/ai` |
| Recruitment assistant (verified orgs) | Writes a listing from 1-2 sentences, improves descriptions without changing facts, checks applications against the listing's stated requirements (name-blind, quotes, never a score), invites matched students (org sees counts only), strategy tips, recruitment performance | `src/lib/recruit.ts`, `src/lib/org-ai-auth.ts`; `/api/org/ai/*` |
| Impact intelligence | Verified vs self-reported hours, monthly trends, causes, interest-vs-listings gaps, town coverage with k-anonymity (≥5), AI summary that may only use counted numbers | `src/lib/impact-intel.ts`; pages `/impact`, `/org-dashboard/impact` |
| Transparency | Public "How our AI works" page with live test numbers; admin AI dashboard (providers, pgvector, usage, model, evaluations) | `/how-our-ai-works`, `/admin/ai` |
| Earlier AI features (kept) | Skill tags, growth formula, avoid rules, reflections, career planner, listing safety check, flyer reader, résumé bullets, learned ranking weights | see README "How the AI works" |

The five big ideas of AI, and where each shows up: **perception** (flyer vision, voice),
**representation & reasoning** (meaning vectors, pgvector, the hybrid formula, retrieval-checked
career plans), **learning** (taste vectors, demand model, learned ranking weights),
**natural interaction** (ServiceHero AI, voice, Spanish), **societal impact** (impact intelligence,
safety checks, fairness tests).

## 2. Architecture

```
            ┌──────────── pages (Next.js 14 App Router) ────────────┐
 student:   /matches   /hero   /scan-flyer   /growth   /impact
 org:       /org-dashboard/ai   /org-dashboard/impact   listing form (AI tools)
 admin:     /admin/ai           public: /how-our-ai-works
            └──────────────────────────┬────────────────────────────┘
                                       │ API routes (session + role checks)
   ┌───────────────┬─────────────────┬─┴──────────────┬──────────────────┐
   │ match-service │ hero/agent      │ demand/*        │ recruit / impact │
   │ recommend     │ hero/tools ─────┼─► match-service │                  │
   │ taste, explain│ hero/basic      │   ml/models     │                  │
   └──────┬────────┴────────┬────────┴────────┬────────┴─────────┬────────┘
          │                 │                 │                  │
   embeddings (local    askAI(): Claude → Gemini → OpenAI   Prisma / PostgreSQL (Supabase)
   all-MiniLM-L6-v2)    zod-validated, cached, logged       + pgvector (HNSW, cosine)
```

- **Agent loop** (`hero/agent.ts`): each step the model returns `{action: call_tool, tool, args}`
  or `{action: final, answer, citedIds, actions}` (zod schema). Our code validates the tool name
  and its arguments (per-tool zod schema), runs it for the signed-in student only, and feeds the
  result back wrapped as untrusted data. Max 4 tool calls. This structured loop works the same on
  all three providers.
- **Scenario wiring** (integration):
  - *Org posts a listing* → safety check → skill tags → embedding (pgvector copy by trigger) →
    redirect to AI Insights with its forecast and the matched-student invitation panel open.
  - *Student signs up* → profile embedding (names removed) → matches + hidden gems → ServiceHero AI
    uses the same engine → verified hours feed Impact.
  - *Community event* → forecast + risk → strategies → invite matched students → applications
    checked against requirements → impact report afterwards.

## 3. Dependencies

No new npm packages. The ML models, agent loop, rate limiter and cache are written in the
project. Existing: `@anthropic-ai/sdk`, `@huggingface/transformers` (local embeddings), `zod`.
Gemini and OpenAI are called over HTTPS with `fetch`. Optional for the cross-check only:
Python with scikit-learn (`scripts/ml/crosscheck_sklearn.py`).

## 4. Database changes

Migration `prisma/migrations/20261115120000_ai_platform`:
- `CREATE EXTENSION vector` (pgvector), `embeddingVec vector(384)` on `VolunteerOpportunity`
  and `StudentProfile`, kept in sync from the existing `embedding Float[]` by a trigger, and an
  HNSW cosine index on listings. Types are schema-qualified so it also runs in a test schema.
- `AiEvent` (AI usage log: feature, provider, model, ok, fallback, ms, error; no content).
- `RecruitmentMessage` (org invitations: body, recipient count).
- The demand model and evaluation report are stored in `AppSetting` (`demandModel`,
  `aiEvalReport`).

Deploy steps added to `scripts/db-deploy.ts`: fill age limits from listing text, fix student
locations from exact ZIPs, train the demand model if missing or a week old.

## 5. Environment variables

| Variable | Needed? | Purpose |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | recommended | Claude, first provider |
| `GEMINI_API_KEY` | recommended | Backup provider; voice input |
| `OPENAI_API_KEY` | optional | Third provider; voice backup |
| `AI_PROVIDER` | optional | Move one provider to the front |
| `GEMINI_MODEL` | optional | Default `gemini-3.8-flash,gemini-3.6-flash,gemini-3.5-flash-lite` |
| `OPENAI_MODEL`, `OPENAI_TRANSCRIBE_MODEL`, `CLAUDE_MODEL` | optional | Model overrides |
| `CRON_SECRET` | optional | Weekly demand-model retraining rides on `/api/cron` |
| `DISABLE_AI_LOG`, `DISABLE_EMBEDDINGS` | optional | Turn off the usage log / local embeddings |

With no keys at all, every feature runs on its rule-based fallback and says so.

## 6. API endpoints (new)

| Method & path | Who | What |
| --- | --- | --- |
| `GET /api/student/matches` | student | Matches with explanations, hidden gems, what it learned from |
| `POST /api/hero` | student | One ServiceHero AI turn `{message, history, about?, squadCodes?}` |
| `GET/POST /api/ai/transcribe` | signed in | Speech-to-text capability / transcribe `{audio (base64 WAV), language}` |
| `GET /api/org/ai/insights` | org member | Forecasts, risks, strategies, trends, performance, model card |
| `POST /api/org/ai/listing-draft` | verified org editor | Draft a listing from a short description |
| `POST /api/org/ai/improve` | verified org editor | Clearer description, same facts (number guard) |
| `GET /api/org/ai/applicant/[id]` | verified org editor | Requirement check for one application (own org only) |
| `GET/POST /api/org/ai/recruit` | verified org editor | Matched counts + draft / send an approved invitation |
| `GET /api/org/ai/impact` | org member | Organization impact report |
| `GET /api/impact` | public | Platform impact report (aggregate) |
| `POST /api/org/thanks/draft` | org editor | AI thank-you drafts `{assignmentIds, note}` (no names sent to the AI; nothing sent until reviewed) |
| `POST /api/student/recap/summary?year=` | student | AI year-in-review from code-computed numbers (number guard) |
| `GET/POST /api/admin/ai` | admin | Status, usage, evals / `retrain-demand` and older actions |

## 7. Machine learning and evaluation

**Demand model.** Unit: one event (a shift or a dated listing). Target: sign-ups. Features:
day of week, weekend, month (sin/cos), school break, holiday season, start hour, length, days of
notice (log), spots (log), minimum age, remote, the organization's earlier fill rate (computed
from earlier events only), students within 10 miles (an aggregate count). No characteristics of
individual volunteers. Split by time: 70% train, 15% validation (model and settings chosen
here), 15% test (reported once). Range = 10th-90th percentile of validation errors.

There are 0 real past shifts and only a handful of dated listings, so the model is trained on
**synthetic** events from documented rules plus noise (`src/lib/demand/synthetic.ts`), labeled
as synthetic in the UI, and it switches to real data automatically at 150 real events.

| Model (test set, synthetic) | MAE | RMSE | R² |
| --- | --- | --- | --- |
| Average (baseline) | 3.47 | 4.87 | 0.04 |
| Fill rate × spots (baseline) | 2.83 | 3.98 | 0.36 |
| Ridge regression | 2.16 | 3.09 | 0.61 |
| Random forest | 1.87 | 2.56 | 0.73 |
| **Gradient boosting (chosen on validation)** | **1.77** | **2.50** | **0.75** |

The 80% range held the true value for 80% of test events. scikit-learn on the same data and
split: ridge 2.16, random forest 1.90, gradient boosting 1.74 MAE, confirming the from-scratch
implementation. Permutation importance recovers the rules built into the data (spots, notice,
minimum age, the org's track record, students nearby, weekends).

**Matching** (`npm run eval:ai`, 16 personas, 82 open listings, each method ranking only the
listings the persona is eligible for). Precision@5: keyword 0.38, semantic 0.68, hybrid 0.68,
random 0.17. Leave-one-out on real applications: hit@5 hybrid 0.13 vs random 0.08 (24 trials,
one student with enough history, so only a weak signal).

**Fairness.** Same bio, six different names: before the fix, scores moved 0.81 points on average
(max 5) and top-5 lists overlapped 65%; after removing names before embedding, 0 change and 100%
overlap. Applicant checks are name- and school-blind (identical AI input after blinding).

**ServiceHero AI.** Basic-mode routing 23/24 test questions. Permission and safety checks 8/8: unknown
tools, invalid arguments and malformed JSON refused; a `studentId` argument can't read another
student; forged squad codes ignored; unpublished/demo listings hidden; every search result
(24/24) matched the requested cause, was open and fit the student's age.

**Impact.** Platform numbers match an independent recount (4/4 checks).

**Unit tests** (`npm test`, 19 tests): provider order, redaction, prompt-injection wrapper,
quote and number guards, rate limiter, Rocchio, hidden gems, answer cleaning, Hero routing,
name-blinding, age reading, ended events, ridge/forest/boosting correctness, JSON round-trip,
synthetic data, no personal features, no future leakage.

**What the evaluation changed (iteration log).** Hybrid matching went 0.59 → 0.64 → 0.68 by
fixing problems the evaluation exposed: a blank category score diluting meaning, unknown profile
fields (no free days, no skills, no location, no goal skills) acting as penalties instead of
neutral, a percentile clamp that tied the best listings, and missing tie-breaks. Fairness went
from a measurable name effect to none.

## 8. Testing locally

```bash
npm install
npm test                     # unit tests, no database or AI needed
npm run ml:export-synthetic  # optional: scikit-learn cross-check data
python scripts/ml/crosscheck_sklearn.py
npm run eval:ai              # needs DATABASE_URL (use a copy); add -- --ai to include providers
npm run dev
```

Without AI keys, ServiceHero AI runs in basic mode, voice falls back to the browser, and recruiting
uses templates, so everything can be tested for free.

## 9. Deploying on Render

Push to `main`. The build runs `npm run db:safe-push`, which applies the migration (pgvector,
tables), runs the data steps and trains the demand model. Then set keys in Render → Environment:
`ANTHROPIC_API_KEY` and `GEMINI_API_KEY` (and optionally `OPENAI_API_KEY`), and redeploy. Check
`/admin/ai`: providers listed in order, pgvector on, demand model trained.

## 10. Limitations

- Demand forecasts are trained on synthetic data until there are 150 real past events.
- The persona and Hero test sets were written by the project team; real student questions and
  hand labels would make them fairer.
- Leave-one-out uses one student's 24 applications: too little real data for strong claims.
- Voice recordings go to Gemini or OpenAI for transcription (not stored).
- ServiceHero AI keeps conversation text only in the page. Optional memory (off by default) keeps up to 20 short
  preferences the student stated; code redacts contact details and drops sensitive topics; the student sees and deletes them.
- Applicant checks only read what the applicant wrote; "not mentioned" is not "doesn't meet".


## Skill evidence, roadmap, memory, search and org assistant (Nov 18, 2026)

| Feature | Where | What the AI does | What code enforces |
| --- | --- | --- | --- |
| Reflection analyzer | `lib/reflections.ts`, `/api/student/growth/reflections` | Finds stated and overlooked skills with exact quotes, explanation, confidence | Quote must be in the text; fixed confidence rules (`adjustConfidence`); overlooked capped at 0.75; student accepts/rejects (PATCH); rejected items never count |
| Experience confirmation | `lib/next-step.ts` | none | "Experience confirmed by the organization" only when a shift was completed or hours verified; skills stay self-reported |
| Skill portfolio + next step | `lib/next-step.ts` | none | Per-skill verified hours + evidence; next step = eligible open listing building the weakest goal skill |
| Reflection coach | `/api/student/growth/reflections/coach` | Follow-up questions and tips | Never writes the reflection; rules fallback |
| Career roadmap | `lib/career.ts` (`buildRoadmap`) | Picks target skills and writes plan steps (existing) | Current position, development goals, skill gaps and progress computed from records only |
| Skill gap per listing | `lib/match-explain.ts` | none | Required skills not on profile, goal gaps it closes, goal skills it doesn't build |
| Dashboard insights | `components/AiInsights.tsx` | none on page load | All from records |
| Natural-language search | `lib/nl-search.ts`, `/api/opportunities/nl-search` | Turns a sentence into the search tool's criteria | Criteria validated by the tool's zod schema; age/avoid/full listings filtered in code |
| Agent memory | `lib/hero/memory.ts`, `/api/hero/memory` | Proposes up to 2 preferences per turn | Off by default; redaction + sensitive-topic filter; max 20; view/forget/clear; off = delete |
| Org listing assistant | `lib/listing-check.ts`, `/api/org/ai/check-listing` | Questions a volunteer would still have; skill-tag suggestions | Rule checks for missing fields; org approves tags; approved tags re-checked against the text and saved as `skillTagSource = "org"` (never overwritten by re-tagging) |

DB changes (additive, `20261118120000_agent_memory`): `StudentProfile.aiMemoryOn`, table `AgentMemory`.
Evaluation: `npm run eval:features [-- --ai --pace=8000]` → `evals/new-features-report.md`.
