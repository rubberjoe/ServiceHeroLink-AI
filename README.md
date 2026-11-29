# ServiceHeroLink AI · WAICY 2026 AI Showcase
Joseph and Lucas Maillet · Live site: https://serviceherolink-ai.onrender.com

We started ServiceHeroLink in fall 2026 as a volunteer-matching site. For WAICY we rebuilt it around AI: an agent with 10 read-only tools, matching by meaning, skill detection with quoted proof, a sign-up forecast built from scratch, and 17 AI features in total, each paired with a rule our code enforces.

## Start here
- AI_ARCHITECTURE.md: how it fits together
- evals/EVIDENCE.md: every number we claim, with its saved result
- src/lib/hero/agent.ts and src/lib/hero/tools.ts: the agent loop and its 10 tools
- src/lib/matching.ts, src/lib/embeddings.ts, src/lib/recommend.ts: matching by meaning, name removal, age and avoid rules
- src/lib/demand/ and src/lib/ml/models.ts: the sign-up forecast; scripts/ml/crosscheck_sklearn.py checks it against scikit-learn
- src/lib/ai.ts: the provider switch (Gemini, then OpenAI) and the answer-format checks
- tests/ and scripts/eval-*.ts: automated tests and evaluation scripts

## How we built it
We designed the features, safeguards and tests. Claude Code, an AI coding assistant, wrote the code from our instructions (every commit after the starting point is marked co-authored).

---

# ServiceHeroLink

Connect volunteers with opportunities that match their interests, skills, schedule, age, and location — with real match percentages and explanations.

**Not affiliated with VolunteerMatch.org.**

**AI platform:** ServiceHero AI (agent), matching by meaning with pgvector, demand forecasting, a
recruitment assistant, impact intelligence and voice input. Architecture, endpoints, test
results and limitations: [AI_ARCHITECTURE.md](AI_ARCHITECTURE.md). Tests: `npm test`,
`npm run eval:ai`.


## Canonical production URL

**Production hostname (required):** `https://volunteermatch-mbnl.onrender.com`

Product name: **ServiceHeroLink**. Render keeps the original `volunteermatch-mbnl` address even though the service was renamed.

Set these on Render (**Build** and **Runtime**), then **redeploy**:

```text
NEXTAUTH_URL=https://volunteermatch-mbnl.onrender.com
NEXT_PUBLIC_APP_URL=https://volunteermatch-mbnl.onrender.com
APP_URL=https://volunteermatch-mbnl.onrender.com
NEXTAUTH_SECRET=<long random string>
DATABASE_URL=<your postgres url>
```

Verify: `GET https://volunteermatch-mbnl.onrender.com/api/health`

If one of the URL settings points at a different `*.onrender.com` name (such as the old
`serviceherolink.onrender.com`, which returns 404), `next.config.mjs` replaces it with the
address above, so sign-in and links still work. Fixing the setting on Render is still cleaner.

## Quick start (local)

```bash
npm install
cp .env.example .env
# For local SQLite: set provider to "sqlite" in prisma/schema.prisma
# and DATABASE_URL="file:./dev.db"
npx prisma db push
npm run db:seed
npm run dev
```

## Render deployment

1. Use PostgreSQL (`provider = "postgresql"` is already set in schema).
2. Env vars (set for **Build** and **Runtime** on Render):
   - `DATABASE_URL` — Postgres connection string
   - `NEXTAUTH_SECRET` — long random string (≥32 chars)
   - `NEXTAUTH_URL` — **canonical public URL** users use (custom domain preferred), e.g. `https://www.example.com` — **not** a hard-coded old service name
   - `NEXT_PUBLIC_APP_URL` — same canonical URL (embedded at **build** time; change requires redeploy)

   After changing URL env vars you **must** trigger a new deploy. Runtime-only changes do not update `NEXT_PUBLIC_*` values baked into the client bundle.

   Check config (safe): `GET /api/health` returns whether vars are set and the resolved hostname only.
3. **Build command (production with existing data):**
   ```bash
   npm install && npx prisma generate && npm run db:safe-push && npm run build
   ```
   `db:safe-push` runs:
   1. `scripts/prepare-org-slugs.ts` — backfills unique non-null slugs for existing orgs
   2. `prisma migrate deploy` — applies the idempotent migration that creates
      `Organization_slug_key` (UNIQUE) without dropping tables or deleting rows

   Do **not** use `prisma db push --force-reset` or `--accept-data-loss`.

4. Start: `npm run start`
5. Seed only on empty databases: `npx tsx prisma/seed.ts`

## Demo accounts (after seed)

| Role | Email | Password |
|------|-------|----------|
| Volunteer | alex@student.edu | CHANGE_ME_student |
| Volunteer | jordan@student.edu | CHANGE_ME_student |
| Volunteer | sam@student.edu | CHANGE_ME_student |
| Organization | contact@techbridge.org | CHANGE_ME_org |
| Volunteer (demo) | maya@student.edu, priya@student.edu, diego@student.edu, aisha@student.edu, tyler@student.edu, sofia@student.edu, ethan@student.edu, hannah@student.edu, marcus@student.edu, lena@student.edu, omar@student.edu, chloe@student.edu | CHANGE_ME_student |

The 12 demo volunteers are created from **Admin → Organizations → Add demo students** (or by setting `SEED_DEMO_STUDENTS=true` on deploy). Each is registered for the opportunities that best match their profile. They share a known password — remove them before real use.

## Try the demo (no account)

The home page and login page have a **Try the demo** button. One click signs into a ready-made
student (`/dashboard`) or organization (`/org-dashboard`) with hours, streaks, badges, thank-you notes,
a waitlist and a "help needed now" shift already filled in.

- Everything lives under one private demo organization whose opportunities use status `DEMO`, so it never
  shows in public listings, search, the map, stats or the leaderboard.
- Demo accounts can browse real opportunities but can't apply to them or file reports.
- The sandbox is wiped and rebuilt every 6 hours (code: `src/lib/demo.ts`). Set `DISABLE_DEMO=true` to turn it off.

## Engagement features

| Feature | Where |
|---|---|
| Weekly streaks + "My Year in Service" recap with a shareable story image | `/hours`, `/dashboard`, `/recap` |
| Hour goals with presets, pace projection and a suggested next shift (saved to the profile) | `/hours`, `/dashboard` |
| Discover learns from swipes (skips saved server-side, causes you like rank higher) | `/discover` |
| "Help needed now": shifts in the next 48 h with open spots | `/discover` + alerts |
| Counselor/parent read-only link with CSV export, revocable | `/hours` → `/record/<token>` |
| Post-shift 👍/👎 ratings with tags, shown as "Students say" | `/my-shifts`, org + opportunity pages |
| Shift reminders (24 h and 2 h before) | in-app bell + push |
| Waitlists with automatic promotion when someone cancels; accepted volunteers can pick open shifts | `/my-shifts`, org Schedule |
| One-tap thank-you notes from organizations | `/org-dashboard/thanks` |
| School leaderboard (opt-in, first name + last initial) | `/leaderboard`, profile |
| Skill & cause badges with skill-specific certificates | `/hours`, `/certificate?skill=…` |
| Notification bell + optional Web Push | navbar, profile |

**Background jobs:** set `CRON_SECRET` and call `GET /api/cron?key=<CRON_SECRET>` every 10–15 minutes
(Render Cron Job or a free pinger such as cron-job.org). It sends shift reminders and "help needed now" alerts.

**Push notifications (optional):** run `npx web-push generate-vapid-keys` once and set `NEXT_PUBLIC_VAPID_PUBLIC_KEY`
(Build + Runtime), `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT`. Without them, everything still appears in the in-app bell.

## Turning on the AI

Set one environment variable on Render (ServiceHeroLink → **Environment**) and redeploy:

```text
ANTHROPIC_API_KEY=<your key from https://console.anthropic.com/settings/keys>
```

Prefer Google Gemini? Set `GEMINI_API_KEY` instead (or as well, with `AI_PROVIDER=gemini`).
Every AI feature goes through `askClaude()` in `src/lib/ai.ts`, which sends the same prompt and
JSON schema to Gemini and validates the answer with the same checks. If Gemini is busy it tries
the next model in `GEMINI_MODEL`, and if all fail the feature falls back to the keyword rules.

The deploy step then re-tags every listing with the AI (replacing the keyword tags) and the
site starts using Claude for the features below. Without the key, every feature still works
on a simple keyword-rule fallback. Admins can check the status at **/admin → AI tools**.

Optional: `DISABLE_EMBEDDINGS=true` turns off meaning-based matching (feature 4) if the
server ever runs short on memory.

## How the AI works

Other apps track your hours. ServiceHeroLink plans what you learn next.

The AI never makes the final decision. Every AI feature is a pipeline where each step has a
job and gets checked:

```text
messy words  →  AI reads them with a fixed  →  clean data saved  →  our code decides  →  we measure it
(listings,      list and a required JSON       in the database      (filters, growth      against a simple
 reflections)   shape (structured output)                           formula, ranking)     baseline
```

- **Model:** Claude Opus 5.5 (`claude-opus-5-5`, Anthropic) for reading text and flyer photos,
  through the official SDK with structured outputs. `all-MiniLM-L6-v2` (run locally with
  transformers.js, no paid API) for embeddings.
- **Code:** `src/lib/ai.ts` (one place for all Claude calls), `skills.ts`, `skill-tagger.ts`,
  `growth.ts`, `recommend.ts`, `avoid.ts`, `embeddings.ts`, `reflections.ts`, `career.ts`,
  `safety.ts`, `flyer.ts`, `resume.ts`, `learn-weights.ts`.

### The skill list

The 8 NACE career-readiness competencies (National Association of Colleges and Employers):
Career & self-development, Communication, Critical thinking, Equity & inclusion, Leadership,
Professionalism, Teamwork, Technology.

### Features

1. **AI skill tags for every listing.** Each description goes to the model once with the 8
   skills. It returns which skills the listing builds, how much (1-3), and the exact words that
   prove it. Our code keeps a tag only if the skill is on the list **and the quoted words really
   appear in the listing** (a guard against the AI making things up).
2. **The growth formula and the skill balance score.** Students pick 2-3 *skills I want to
   build*. Each listing gets a growth score (0-100): how much it builds those skills, with less
   credit for skills the student already has lots of hours in.
   ```text
   need(s)   = (1.0 if s is a goal skill, else 0.3) / (1 + hours in s / 5)
   growth    = 100 × Σ level × need(skill) / Σ level
   final     = 0.6 × fit + 0.4 × growth          (after hard filters: age, avoid)
   balance   = 100 × entropy(hours across the 8 skills) / ln 8
   ```
   A shift's hours are split across the skills its listing builds, by level. Cards say why:
   "Builds Leadership, one of your goal skills (0 hours so far)." The balance chart is on
   **My Hours** and **Skill Growth**.
3. **Avoid really works.** The student types what to avoid ("allergic to cats, nothing before
   9, not on Sundays"). The AI only turns the words into rules; our code applies them as hard
   filters everywhere (lists, dashboard, Discover, Squad, career plans), so an avoided listing
   can never sneak in. The page shows the rules it understood.
4. **Matching by meaning (embeddings).** Listings and the student's own description become
   384-number vectors; similar meaning points the same way. Similarity (scaled per student) is
   blended into the Interests part of fit, so "I love little kids" finds childcare listings
   even when no tag says "kids".
5. **Reflections become skill evidence.** After a shift, the student writes 2-3 sentences. The
   AI picks out the skills they used and quotes the sentence that proves it (same quote check):
   "Practiced Leadership: 'I showed two new volunteers how to sort cans.'"
6. **Career path planner (retrieval).** "I want to be a nurse" → the AI picks 3 of the 8
   skills → our code finds the real listings with the highest growth score for them → the AI
   writes a 3-step plan using **only** those listings → our code checks every listing in the
   plan is one it was given, or throws the plan away.

Add-ons: **A. Safety check on new listings** (money, personal info, unsafe for minors, private
meeting place; flagged listings wait for an admin) · **B. Snap a flyer** (an organization
photographs a paper flyer and the form fills itself; our code rejects past dates and bad ZIPs)
· **C. Résumé bullets** from verified hours and the student's own words (hours are added by our
code, never the AI) · **D. Learning to rank** (learns the fit/growth weights from real
applications once there are at least 100, and only saves them if they beat 0.6/0.4 on students
it didn't train on).

**Student flyer scanner** (`/scan-flyer`, `src/lib/flyer-match.ts`). A student photographs a
flyer they found (or types it in when the AI is off). Our code compares it with every open
listing (organization name, title, date, place, cause, and meaning via the embedding model) and
shows up to 3 matches with the reasons, so the student can sign up there and get verified hours.
If none fits, they can save it as a **private plan** (`PersonalPlan` table): only that student
sees it, on My Shifts and in their calendar file. Hours from private plans are shown on My Hours
as "not verified" and never count toward verified hours or skill growth.

### Privacy

We never send a student's name, email or ZIP code to the AI. We send only the text a task
needs: a listing description, a reflection, an avoid phrase, a career goal. Student-typed text
is run through `redactForAI()` first, which removes ZIP codes, emails, phone numbers and street
addresses. Embeddings are computed on our own server.

### Tests and results

All test scripts are read-only on the database. See `evals/README.md` for details.

| Test | Command | Result so far |
| --- | --- | --- |
| Growth formula: 20 made-up students × 10 picks | `npm run eval:growth` | With keyword tags (Oct 16): see table below. **Re-run after the AI tags exist.** |
| Avoid → rules, 20 phrases | `npm run eval:avoid` (`-- --ai` for Claude) | Keyword rules: 20 of 20 correct (19 before the Oct 17 negation update). AI: run with the key. |
| Avoid → rules, 15 harder "not / but / only" phrases | `npm run eval:avoid -- evals/avoid-phrases-negation.json` | Keyword rules: 15 of 15 correct. AI: run with the key. |
| Safety check, 20 bad + 20 normal listings | `npm run eval:safety` (`-- --ai`, `-- --real`) | Keyword rules: caught 20 of 20, 0 of 20 false alarms; held 1 of 86 real listings (it does ask volunteers to pay program fees). |
| Career planner, 10 careers | `npm run eval:career` | 30 of 30 suggested listings are real, open listings. |
| Skill tags vs. your own tags on 30 listings | `npm run eval:tagger` | **Needs your hand tags** in `evals/tagger-gold.csv` first. |
| Reflections vs. your tags on 20 real reflections | `npm run eval:reflections` | **Needs 20 real reflections** in `evals/reflections-gold.csv`. |
| Embeddings, hit rate at 5 | `npm run eval:embeddings` | **Needs 10 friends' favorites** in `evals/favorites.json`. |
| Learning to rank | `npm run ai:learn-weights -- --dry-run` | 27 applications so far; needs 100. Weights stay 0.6/0.4. |

Growth simulation with keyword tags (before the AI tags; run Oct 16, before the keyword
rules were updated on Oct 17, so re-run it for current numbers):

| Average after 10 picks | Balance score | Goal skills reached | Average fit of picks |
| --- | --- | --- | --- |
| Today's scoring (fit only) | 48.6 | 0.20 of 2.4 | 71.4 |
| Growth formula 0.7 / 0.3 | 64.2 | 0.45 of 2.4 | 68.9 |
| Growth formula 0.6 / 0.4 | 67.5 | 0.50 of 2.4 | 67.4 |
| Growth formula 0.5 / 0.5 | 69.8 | 0.65 of 2.4 | 66.3 |

Honest caveat: the avoid phrases, the safety test listings and the keyword rules were all
written by the same author (with an AI coding assistant), so those keyword scores are
optimistic. Write your own new phrases and listings for a fair test.

**How the keyword rules handle "not", "don't" and "but"** (`src/lib/negation.ts`): text is
split into clauses, and each clause is marked negative ("no", "don't", "can't", "hate",
"scared of", "allergic"), positive ("love", "fine", "only") or a double negative that means
yes ("don't mind", "not afraid of", "no problem with"). So "I love animals but kids scare me"
avoids only kids, "I'm only free 3-6pm" becomes a time window, a reflection saying "I didn't
talk to anyone" doesn't count as Communication, and "we never ask for your home address"
doesn't trip the safety check.

### Fit (the original match score)

Weights: Interests/Categories 25%, Skills 20%, Distance 20%, Age 15%, Days 12%, Times 8%.
Distance uses ZIP centroids + Haversine. Unknown ZIPs never invent a location. Interests now
blend in meaning similarity, and when a listing has no hand-entered skills, Skills compares
the career skills it builds with what the student is already good at.

## Database migrations (production)

Production databases that were originally created with `prisma db push` are **baselined**
on first deploy via `scripts/db-deploy.ts`:

1. Detects existing `Organization` table
2. Marks `20250924120000_baseline` as already applied (does not re-create tables)
3. Runs `prepare-org-slugs.ts` to ensure unique non-null slugs
4. Runs `prisma migrate deploy` to apply only pending migrations (slug unique index)

Render build command:

```bash
npm install && npx prisma generate && npm run db:safe-push && npm run build
```


## Creating an admin (no Shell)

On Render → **Environment**, set:

- `ADMIN_EMAIL` — your email
- `ADMIN_PASSWORD` — at least 8 characters

Redeploy. The deploy script creates or promotes that user to `ADMIN`.

Then open `/login`, sign in, and go to `/admin`.

After it works, you can delete `ADMIN_PASSWORD` from Environment (optional) so the password is not kept in plain env vars.

## Demo seed data (DuPage County)

Safe, **additive** seed — does **not** delete production users/orgs/opportunities.

```bash
npm run db:seed:demo
# or
npx tsx prisma/seed-dupage-demo.ts
# or
npx prisma db seed
```

- **Students:** `*.student.seed@volunteermatch-demo.local` / `CHANGE_ME_seed_student`
- **Orgs:** `seed+{slug}@volunteermatch-demo.local` — random passwords; these are unclaimed listings (status *pending*, not verified) built from public information
- **Admin (if created):** `admin.seed@volunteermatch-demo.local` with a random password printed once by the seed script
- The listings are real (from public information). Where each organization came from is
  recorded in its admin-only verification notes; visible text carries no "[DEMO SEED]" marker
  (the deploy step removes any that are left).

