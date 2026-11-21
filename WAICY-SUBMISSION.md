# WAICY 2026 submission kit: ServiceHeroLink (AI Showcase track)

Source: the WAICY 2026 Guidebook (AI Showcase pages) and https://www.waicy.org/rubrics/.
Check both again before submitting, in case WAICY updates them.

## Key dates

| When | What |
| --- | --- |
| **Sun Nov 29, 5:00 PM ET** | Submission form closes: https://www.waicy.org/2026-submission |
| Dec 2 | Selected teams announced and time slots given |
| Dec 4-6 | WAICY Day: 3-min presentation + 3-min demo + **4-min live Q&A** (skipping the Q&A means no Q&A points) |
| Dec 7, 4 PM EDT | Prize ceremony |

## What to submit (one submission per team)

Google Drive folder, shared so **anyone with the link can view**, named
`Main_High_ServiceHeroLink` (use `Middle` instead of `High` if any rule puts you there):

- [ ] `Main_High_ServiceHeroLink_Presentation.pdf` (the slides)
- [ ] `Main_High_ServiceHeroLink_Description.pdf`: the two texts below
- [ ] `Main_High_ServiceHeroLink_PresentationVideo.mp4`: **max 3 min**, English
- [ ] `Main_High_ServiceHeroLink_DemoVideo.mp4`: **max 3 min**, English, narration encouraged
- [ ] Optional `Main_High_ServiceHeroLink_AdditionalMaterials` (AI_ARCHITECTURE.md, evals report, GitHub link)
- [ ] Form: project name, the 200-word form summary (the form's own limit is 200), every member's name, grade (1-12) and email, the Drive link

## How the rubric scores (100 points) and where the app earns each one

| Rubric row | Points | What judges want for "Outstanding" | Show this |
| --- | --- | --- | --- |
| Artificial Intelligence | 25 | "superb understanding of the Five Big Ideas and leverages AI's unique abilities" | Name all five, each with a feature (table below) |
| Technical Skills | 25 | "Mastery of software development... elegant and efficient" | Architecture diagram, structured output + validation, pgvector, the from-scratch demand model checked against scikit-learn, `npm test`, evaluation numbers |
| Problem Statement | 10 | "a problem of national or local importance... meaningful impact on multiple fronts" | DuPage County students need verified hours; small nonprofits can't recruit; impact for students, orgs and the community |
| Design | 10 | "Creative use of **visual and auditory** design; careful thought... user experience" | Match explanations, radar chart, AI-first styling, **voice in (mic) and voice out (Read aloud / Talk mode)**, Spanish, accessibility menu |
| AI Ethics | 10 | "Careful consideration... from design to implementation; **takes into account unintended consequences**" | `/how-our-ai-works`: "What could go wrong, and what we do about it" + the Emily/Jamal fairness finding |
| Presentation & Communication | 10 | "clear, concise, and enthusiastic... thoughtful answers in Q&A" | Rehearse with the Q&A list below |
| Originality & Creativity | 10 | "distinguishes own original contribution from that of others" | Be explicit about what you designed and tested vs. what tools/models did (AI usage text) |

Special awards: **AI Excellence** = AI + Technical; **Impact Excellence** = Problem + Ethics + Presentation; **Design Excellence** = Design + Originality.

### The Five Big Ideas of AI (AI4K12), mapped to ServiceHeroLink

1. **Perception:** reading paper flyers from a photo; turning speech into text.
2. **Representation & Reasoning:** 384-number meaning vectors (pgvector), the 8 career-skill tags, the hybrid fit + growth formula, career plans checked against real listings.
3. **Learning:** taste vectors learned from what a student applies to, saves and skips; the demand forecast (gradient boosting / random forest / ridge, chosen on validation data); learned ranking weights.
4. **Natural Interaction:** ServiceHero AI (an agent with 10 permission-checked tools), voice in and out, English and Spanish, plain-language search.
5. **Societal Impact:** verified service hours, recruiting help for small nonprofits, safety checks on listings for minors, fairness tests, privacy rules.

## Project description (draft, 163 words; limit 250)

> Teenagers in DuPage County need volunteer hours for graduation, honor societies and
> scholarships, but finding opportunities that fit their age, schedule and interests is slow,
> and proving the hours is harder. Small nonprofits have the opposite problem: they struggle to
> reach students at all. ServiceHeroLink connects the two. Students see opportunities ranked by
> how well each one fits them and by the career skills it will build, each with a plain-English
> reason. ServiceHero AI, a voice-enabled assistant, answers questions using only real listings
> and the student's own records, and never acts without permission. Organizations can turn a
> paper flyer into a listing, forecast which events will be short-staffed, and invite matched
> students. Hours count only when the organization confirms them, so students get certificates
> a counselor can verify by QR code. The site runs in English and Spanish, has a public page
> explaining how the AI works and what could go wrong, and keeps working on simple rules if the
> AI is unavailable.

**Form version (limit 200 words):** the paragraph above fits as-is.

## AI usage explanation (draft, 219 words; limit 250). TEAM: check every claim about who did what

> **AI in the app.** ServiceHeroLink calls large language models (Claude, with Gemini and
> OpenAI as backups) only to turn messy text or images into structured data: skill tags for
> listings, rules from "what to avoid", evidence from reflections, fields from a flyer photo,
> and ServiceHero AI's tool calls. Our own code validates every answer, checks that quoted
> evidence really appears in the source, and makes every decision. Matching uses meaning
> vectors from all-MiniLM-L6-v2 run on our own server with pgvector search, plus a taste vector
> learned from each student's choices. Demand forecasting uses gradient-boosted trees, a random
> forest and ridge regression we implemented and checked against scikit-learn. Because few real
> events exist yet, the forecast was trained on synthetic data, and the app says so.
>
> **What we did.** We chose the problem, worked through a plan with our advisor, designed
> the features, the 8-skill framework, the growth formula and the privacy rules, wrote the
> evaluation sets, ran the fairness tests (which exposed name bias that we then fixed), and
> retested every release ourselves before it went live.
>
> **AI coding tools.** We used Claude Code, an AI coding assistant, to write much of the code
> from our plans. We reviewed and tested it, and AI_LOG.md records what it wrote and what we
> changed. Voice output uses the browser's built-in speech.

## 3-minute presentation outline (slides)

1. **0:00-0:25 The problem.** A local number (students needing hours; nonprofits short-staffed). One sentence on why existing listing sites don't fix it.
2. **0:25-0:55 Our solution.** One screenshot each: matches with reasons, ServiceHero AI, org AI Insights.
3. **0:55-1:45 How the AI works.** The Five Big Ideas slide (above), then the architecture diagram from AI_ARCHITECTURE.md. Stress: the AI turns words into data; our code decides.
4. **1:45-2:25 Does it work?** Evaluation numbers (matching nDCG@5 0.81 vs. keyword 0.43, roadmap checks, safety tests). Re-run `npm run eval:ai` / `eval:features` **with a provider key** first so the AI rows aren't "not run".
5. **2:25-2:50 Ethics.** The Emily/Jamal finding and the fix, plus 2-3 rows from "What could go wrong".
6. **2:50-3:00 Impact + what's next.**

## 3-minute demo script (screen recording with narration)

Before recording: open the AI platform site ([AI platform URL]) a minute early so Render wakes up,
and make sure an AI key with enough quota is set (see "Before judging day").

1. **0:00-0:40 Student matches.** "Try the demo" → student → `/matches`: a match score with reasons and a hidden gem.
2. **0:40-1:30 ServiceHero AI.** Turn on **Talk mode**, ask by **voice**: "Find me something with animals this Saturday." Show the cited real listings, the "Yes, do it" confirmation, and the answer being read aloud.
3. **1:30-2:00 Skill growth.** The radar chart, a reflection turned into skill evidence with its quote, the career roadmap.
4. **2:00-2:40 Organization side.** Snap a flyer → listing fills in → AI Insights forecast and understaffing risk → invite matched students.
5. **2:40-3:00 Trust.** `/how-our-ai-works`: live test numbers and "What could go wrong".

## Likely Q&A questions (practice answers out loud)

- *Which of the Five Big Ideas does your project use?* All five; give one feature each.
- *Did you train a model?* Yes: the demand forecast (our own gradient boosting, picked on validation data, checked against scikit-learn) and the taste vector learned from each student's choices. The language models are used, not trained, by us.
- *Your forecast uses synthetic data, so how do you know it works?* It's honest about that: the app labels it an estimate, it retrains weekly as real events arrive, and the model card lists its limits.
- *How do you stop the AI making things up?* Structured output checked by code, quotes checked word for word, the agent can only cite listings our code fetched, and a test set of trick prompts.
- *What about bias?* The name-swap fairness test, what it found, and the fix (names removed before matching; name-blind applicant checks).
- *Privacy for minors?* No names, emails or ZIP codes sent to AI providers; redaction; on-server embeddings; parent consent and age checks enforced on the server; anonymity thresholds on town numbers.
- *What did YOU build vs. the AI coding assistant?* Answer honestly from AI_LOG.md: your design decisions, evaluation sets, testing and fixes. Be ready to explain any file judges point at.
- *What happens if the AI service goes down?* Every feature falls back to rules and says so.
- *How would this scale beyond DuPage?* Listings import per county; matching and forecasting don't depend on the area.

## Before judging day (technical)

- [ ] **AI quota.** The Gemini free tier allowed only **20 requests per day per model** (seen Oct 17), and one ServiceHero AI answer can use several. Add `ANTHROPIC_API_KEY`, or turn on Gemini billing, on the AI platform's Render service, or the live demo may fall back to basic mode.
- [ ] Re-run `npm run eval:ai` and `npm run eval:features` with a key, so `/how-our-ai-works` and the slides show AI results instead of "not run".
- [ ] Try Talk mode in the browser you'll present from (Chrome/Edge have the best voices).
- [ ] Record both videos at 1080p; check each is **at most 3:00**.
- [ ] Open the site a minute before presenting (Render free services sleep).
