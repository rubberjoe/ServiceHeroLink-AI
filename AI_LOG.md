# AI_LOG.md

The Congressional App Challenge allows AI coding tools if you disclose them and can explain
your code. This file records what an AI coding assistant wrote and what changed afterward.
Keep adding to it whenever you use AI help, and note what you changed yourself.

**Tool:** Claude Code (Anthropic), model Claude Opus 5.5.
**Separate from that:** the app itself calls Claude Opus 5.5 at runtime for its AI features
(see "How the AI works" in README.md). That is a feature of the app, not a coding tool.

---

## October 14-16, 2026: AI growth features (from "ServiceHeroLink AI Plan")

**Asked for:** build every item in the plan written after the Oct 13 call with our mentor:
six AI features, four add-ons, four quick fixes, privacy, tests, this log.

### What the assistant wrote

| Plan item | Files |
| --- | --- |
| Shared AI helper, privacy redaction, quote check | `src/lib/ai.ts` |
| Skill list (8 NACE competencies) | `src/lib/skills.ts` |
| 1. AI skill tags + keyword baseline | `src/lib/skill-tagger.ts`, deploy step in `scripts/db-deploy.ts` |
| 2. Growth formula, balance score, verified skill hours | `src/lib/growth.ts`, `src/lib/recommend.ts`, `src/components/SkillRadar.tsx`, My Hours card |
| 3. Avoid → rules → hard filters | `src/lib/avoid.ts`, profile page + API |
| 4. Embeddings (all-MiniLM-L6-v2, transformers.js) | `src/lib/embeddings.ts`, `next.config.mjs` |
| 5. Reflections → skill evidence | `src/lib/reflections.ts`, `src/app/api/student/growth/reflections` |
| 6. Career path planner (retrieval + check) | `src/lib/career.ts`, `src/app/api/student/growth/career` |
| A. Safety check on new listings + admin review | `src/lib/safety.ts`, `src/lib/safety-flags.ts`, create route, admin opportunities page |
| B. Snap a flyer | `src/lib/flyer.ts`, `src/app/api/opportunities/from-flyer`, new-listing page |
| C. Résumé bullets | `src/lib/resume.ts`, `src/app/api/student/growth/resume` |
| D. Learning to rank | `src/lib/learn-weights.ts`, `scripts/learn-weights.ts`, `/admin/ai` |
| Skill Growth page | `src/app/(student)/growth/page.tsx`, `src/app/api/student/growth` |
| Quick fix 1: hide "[DEMO SEED]" | `src/lib/data-cleanup.ts`, importers |
| Quick fix 2: contradicting verified badge | `src/app/opportunities/[id]/page.tsx` |
| Quick fix 3: merge duplicate categories | `src/lib/causes.ts`, `src/lib/data-cleanup.ts` |
| Quick fix 4: chart labels switching to Spanish | `src/lib/i18n.tsx` (no longer follows the browser language) |
| Database changes | `prisma/schema.prisma`, `prisma/migrations/20261016120000_ai_growth` |
| Tests | `scripts/simulate-growth.ts`, `scripts/eval-*.ts`, `scripts/make-tagger-sheet.ts`, `evals/` |

Also changed: the opportunities, detail, dashboard, applications, squad, profile, quick start
and hours APIs/pages now use the shared scoring in `recommend.ts`. Spanish for all the new
screens is in `src/lib/es-dict-growth.ts` (merged into the whole-site translation).

### Problems found while testing, and fixed

The assistant tested on a full copy of the production data in a separate database schema
(production untouched), running the real migration, the deploy step and the app.

- Meaning similarity saturated: every listing scored near the top because all listings read
  alike ("volunteer, help, community"). Fixed by scaling similarity per student (their 10th-90th
  percentile listings map to 0-1).
- The skill chart cut off side labels like "Professionalism"; it said "log some hours" to a
  student who had hours in only one skill. Both fixed.
- Keyword rules matched inside words ("art" in "start", "app" in "apply", "guide" in
  "guidelines"). Switched to word-start matching.
- The avoid reader dropped minutes ("5:30 pm" became 17:00). Fixed.
- Safety rules missed "$40" and "buy their own starter kit", and flagged "No fee to
  volunteer!". Fixed.
- The career planner suggested three food pantries in a row. It now picks different
  organizations and causes so the steps cover all three skills.

### Results that need you

These tests compare the AI with **your** judgment, so the assistant did not fill them in:
hand-tag 30 listings (`evals/tagger-gold.csv`), 20 real reflections from friends, and 10
friends' favorite listings. See `evals/README.md`.

## October 17, 2026: smarter keyword rules (before the API key)

**Asked for:** make the no-key keyword rules understand "not", "don't" and similar words, and
add more keywords.

- New `src/lib/negation.ts`: splits text into clauses and marks each negative, positive or
  double negative ("don't mind"). Used by the avoid reader, the profile reader, reflections,
  skill tags and the safety check.
- Avoid reader: "only …" clauses ("only weekends", "only free 3-6pm") avoid everything else;
  liked things are never avoided; more words for causes, times ("before noon", "past dinner")
  and indoor/outdoor. 20 of 20 on the original phrases (was 19), 15 of 15 on 15 new harder ones
  (`evals/avoid-phrases-negation.json`, also written by the assistant).
- Profile reader: "love animals but hate sports" picks animals only; "free weekends but not
  Sundays" picks Saturday; word-start matching ("art" no longer fires on "start").
- Skill tags: "training provided" no longer counts as Leadership (6 wrong tags removed on the
  30 sample listings); negated keywords skipped unless they describe a prerequisite ("no
  tutoring experience needed" still counts). Deploy re-tags listings with the new rules.
- Safety: "we never ask for your home address" and "no alcohol" no longer flag; still 20 of 20
  caught and 0 of 20 false alarms.

## October 18, 2026: org Opportunities page, student flyer scanner, URL fix

**Asked for:** fix the organization "Opportunities" page (it was "not found"); let students
scan a flyer, check for a similar listing on the site, and otherwise save it just for
themselves; make every redirect use volunteermatch-mbnl.onrender.com.

- `/org-dashboard/opportunities` was linked from the menu but never built. New page lists the
  organization's listings with status filters and Close / Reopen / Publish
  (`src/app/api/org/opportunities/[id]`). Flagged listings go back to admin review, never
  straight live. A check of all 157 internal links found no other dead ones.
- Student flyer scanner: `/scan-flyer`, `src/lib/flyer-match.ts`, `src/lib/personal-plans.ts`,
  `src/app/api/student/flyer`, `src/app/api/student/plans`, `src/components/PersonalPlans.tsx`,
  migration `20261018120000_personal_plans`. The flyer reader now also reads the organization's name.
- URL fix: the Render settings pointed at serviceherolink.onrender.com (404), so sign-in sent
  people to a dead page. `next.config.mjs` and `src/lib/app-url.ts` now replace any other
  `*.onrender.com` address with volunteermatch-mbnl.
- Tested on a copy of the production data: 30 of 30 end-to-end checks passed (other students
  can't see or delete a plan, other organizations can't close a listing, plans never become
  public listings, own-plan hours stay out of verified totals).

## October 18, 2026 (evening): fixes from "Retest #2"

- Dates one day early: listing and shift dates are midnight UTC, so `formatDate` and the other
  date displays now format in UTC (`src/lib/utils.ts`). Timestamps keep local time (`formatTimestamp`).
- Ended events: shared rule in `src/lib/listing-dates.ts`. Ended listings are left out of search,
  dashboard, Squad, the career planner and flyer matches; the listing page says "This event has
  ended" instead of showing Apply.
- Career planner: maps the career to related causes (veterinarian → Animals first) and starts the
  plan with those listings.
- Mark completed: an hours box on the page instead of `prompt()`; the server checks hours (0-24)
  and never records them twice.
- Org listings: Edit page (`/org-dashboard/opportunities/[id]/edit`, shared `OpportunityForm`),
  Close/Reopen for demo listings (they stay in the demo), next-shift dates, 12-hour times.
- Age limits are hard rules (not recommended, can't apply); the "Age requirement may not match"
  reason with a ✓ is gone; age limits written in listing text are filled in on deploy (the
  Volunteer Driver listing now needs 18+).
- "0 miles away": exact DuPage ZIP centers (`ZIP5_COORDS`), saved student locations corrected on
  deploy, and "Less than 1 mile away" under a mile. "1 open spot". Homepage example uses Wheaton.
  Flyer reader fills in Spots.
- Tested on a copy of the production data: 36/36 new checks and 30/30 earlier checks.

## November 15, 2026: AI platform (agent, matching v2, forecasting, recruiting, impact, voice)

**Asked for:** a full AI platform (shared AI layer with correct Gemini fallbacks, hybrid
matching with embeddings and pgvector, the ServiceHero AI agent, demand forecasting ML, a recruitment
assistant for organizations, impact intelligence, responsible-AI safeguards, tests and an
evaluation report), plus voice input.

What the assistant wrote is listed in AI_ARCHITECTURE.md (features, files, endpoints,
migration). Highlights of the process:
- Checked Google's model list first: `gemini-3.7-flash` was deprecated, so the default chain is
  now gemini-3.8-flash → gemini-3.6-flash → gemini-3.5-flash-lite, and Gemini is the backup
  when Claude fails (before, only OpenAI was).
- Wrote gradient boosting, random forest and ridge regression from scratch in TypeScript so
  they run inside the app, then cross-checked them against scikit-learn on the same data
  (MAE 1.77 vs 1.74 for boosting, identical ridge).
- The evaluation found real problems, which were fixed and re-measured: names in a bio changed
  matches (now removed before embedding: 0 change), and empty profile fields acted as
  penalties (now neutral). Hybrid Precision@5 went 0.59 → 0.68.
- No real shift history exists yet, so the demand model is trained on labeled synthetic data
  and says so on every screen.
- Tested on a copy of the production data: 19 unit tests and 53 end-to-end checks
  (student, organization, admin, permissions, privacy).

### Nov 18, 2026: evidence-based skills, roadmap, memory, NL search, org assistant

Built on the existing Claude → Gemini → OpenAI chain (nothing removed). Hero AI renamed ServiceHero AI.
Unit tests 29/29, end-to-end 49/49 new + 53/53 earlier checks on a test copy of the database (dropped after).
Evaluation datasets were drafted by the AI coding assistant and are marked as needing human review.

### Nov 20, 2026: AI-first design; ServiceHero AI answer fix

- Fix: Gemini could return a valid step with no answer (optional fields), so ServiceHero AI said it
  "couldn't put an answer together". The final step now uses a schema with a required answer, a
  missing tool is sent back to be corrected, and as a last resort code describes the real results.
- One registry of AI features (`src/lib/ai-features.ts`) drives the nav, home page and AI page.
  AI features share one look (`ai-chip`, `ai-surface`, `ai-btn`); non-AI tools are shown plainly.
- Home page rebuilt around the AI: example agent conversation, measured results from the saved
  evaluation reports (no typed-in numbers), all AI features with their guardrails, how the AI works,
  responsible AI, and an evaluation table.

### Nov 21, 2026: fewer non-AI pages; two new AI features

- Merged: Hours, Applications, Shifts and Certificates into one tabbed **My Service** section
  (`/service`); Map into a List/Map toggle on Find; Check-in codes, Day-of roster and Repeat shifts
  into tabs on the org **Schedule**; the org Applicants page into Applications (new applicants
  sorted by AI match at the top).
- Removed: the school leaderboard, About and Help pages (Help is now a section on How our AI works).
  Student stories stay as their own page. Old URLs redirect (next.config.mjs) so saved links and
  old notifications still work.
- New AI: **AI Thank-You Notes** (`src/lib/thanks-ai.ts`): drafts a personal note per volunteer;
  names never reach the AI (it writes `{first}`), notes with unbacked numbers, links or contact
  details fall back to a template, and the organization edits before sending.
- New AI: **AI Year in Review** on Skill Growth (`src/lib/year-summary.ts`), replacing the My Year
  page: code computes the numbers, the AI writes the summary, and any number not computed by code
  rejects the AI version. Tests in `tests/merged-ai.test.ts`.

### Nov 26, 2026: voice front and center; "How the AI works" moved

- Voice button: AI styling, a live sound meter, and a large "tap and talk" version. ServiceHero AI
  has a hands-free mic that sends what you said and labels it "You said".
- Mic added to profile bio and avoid list, application answers and messages, the org invitation
  and thank-you note boxes (on top of search, quick profile, reflections and the listing assistant).
- Voice demo ("Try it") on the home page and the AI page; signed-out visitors get the browser's
  own speech recognition, signed-in users the server speech-to-text.
- The five-step "How the AI works" section moved from the home page to /how-our-ai-works, next to a
  new Voice section (how speech-to-text works, where it works, the rules our code enforces).

### What you changed yourself

_Add your own entries here._
