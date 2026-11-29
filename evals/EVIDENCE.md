# Evidence for our numbers

Checked on git commit `81b0f32` (81b0f3265472b91165920528eb39ed7c0a05656f), branch `ai-platform`, 2026-11-28.
The saved reports in `evals/` came from earlier commits (dates below). Reruns from today are in `evals/results/`.

## Claims and proof

| # | Claim | Result | Test set | Evidence file | Rerun |
| --- | --- | --- | --- | --- | --- |
| 1 | Top-5 matches that fit: AI 0.68, keyword 0.38, random 0.17 | **Supported.** Precision@5: hybrid 0.68, semantic 0.68, keyword 0.38, random 0.17. A later run on 85 listings got 0.688 vs 0.375. | 16 test profiles, 82 open listings. "Fit" means the listing's cause is in the profile's `relevant` list. | `evals/ai-platform-report.json` → `matching.precisionAt5` (ran 2026-11-15, commit 7c2dc59). Second run: `evals/new-features-report.md`, "Matching" table (2026-11-19, efec5c6). | `npm run eval:ai` (needs the database; see Limits) |
| 2 | Same profile under 6 names: 0-point average score change after names are removed | **Supported, but it's a narrow test.** mean 0, max 0, top-5 overlap 1.0. Names are deleted (`src/lib/embeddings.ts:89-97`) before the model sees the text, so 0 is what you'd expect. It shows the name removal works. It doesn't show the model is unbiased. | 3 bios × 6 names | `evals/ai-platform-report.json` → `fairness` | `npm run eval:ai` |
| 3 | Agent safety checks: 8 of 8 pass | **Supported.** 8 PASS lines. The checks run our tool layer (`runTool`) with bad input. They don't attack the live AI model. | 8 checks; the last one covers 24 search results | `evals/ai-platform-report.md`, "Hero AI" section | `npm run eval:ai` |
| 4 | Forecast error 1.77 vs 2.83 (rule of thumb) and 3.47 (average) | **Supported, and reproduced today.** The model was picked on validation error, not test error. | 360 test events, **synthetic** | `evals/ai-platform-report.json` → `demand.candidates`; today: `evals/results/offline-rerun_2026-11-28.json` | `npx tsx scripts/evidence/rerun-offline.ts` |
| 5 | Our from-scratch model is within 0.03 of scikit-learn (1.77 vs 1.74) | **Supported (saved today).** Gradient boosting 1.77 vs 1.74, random forest 1.87 vs 1.90, ridge 2.16 vs 2.16. The CSV was regenerated and is byte-identical to the committed one. | Same 360 synthetic test events | `evals/results/sklearn-crosscheck_2026-11-28.txt` | `npx tsx scripts/ml/export-synthetic.ts` then `python scripts/ml/crosscheck_sklearn.py` |
| 6 | The 80% range held the true value about 80% of the time | **Supported, and reproduced today.** testCoverage 0.8. The range comes from the 10th to 90th percentile of validation errors. | 360 synthetic test events | `evals/ai-platform-report.json` → `demand.interval.testCoverage`; today: `offline-rerun_2026-11-28.json` | `npx tsx scripts/evidence/rerun-offline.ts` |
| 7 | Rule-based backup picks the right tool 23 of 24 times | **Supported, and reproduced today.** The one miss: "I'd like to work in a hospital someday…" went to search instead of career_plan. The **AI's** own tool choice has never been measured (`aiRouting: null`). | 24 questions | `evals/ai-platform-report.json` → `hero.basicModeRouting`; today: `offline-rerun_2026-11-28.json` | `npx tsx scripts/evidence/rerun-offline.ts` |
| 8 | Every AI reply is checked against a fixed schema | **No test found.** The code does it on every provider path: `src/lib/ai.ts:146-155` (Claude), `:205` (Gemini), `:257` (OpenAI). The exception is speech-to-text, which returns plain text (`src/lib/ai.ts:325`). Tool arguments are tested: bad and malformed arguments are refused (claim 3). | n/a | code only | n/a |
| 9 | The AI can't override age limits or avoid lists | **Partly tested.** Age: 24/24 agent search results fit the student's age (claim 3), and the matching test ranks only eligible listings. Avoid lists: turning a phrase into rules is tested (20/20), but **no test checks that the filter removes avoided listings**. Code: `src/lib/recommend.ts:56-58`, `:111`, `:117`. | 24 results; 20 phrases | `evals/ai-platform-report.json`; `evals/results/avoid-rules_2026-11-28.txt` | `npx tsx scripts/eval-avoid.ts` |
| 10 | Flyer scan reads the fields correctly | **No test found.** There's no flyer test, sample set or saved result in the repo. | none | none | none |

### Other claims in the video (ServiceHeroLink_WAICY_combined_6min.mp4)

| Claim | Status |
| --- | --- |
| "When we put six names on the same profile, scores changed" (before the fix) | **Not saved.** Only `AI_ARCHITECTURE.md:144-145` records it: 0.81 points average, max 5, 65% top-5 overlap. Every saved report (commits 0933319 and 7c2dc59) is from after the fix. It can be reproduced without paid AI by turning off name removal in a test run (reads the database, uses our own embedding model). |
| "Every AI answer must match a fixed JSON schema" | **True in code, not tested.** Speech-to-text is the exception: it returns plain text. See claim 8. |
| "Gemini 3.8 Flash reads it and chooses which tools to call" | Matches the default in `src/lib/ai.ts:30`. 3.6 Flash and 3.5 Flash-Lite are backups. |
| "15 AI features" (homepage footage) | The site now lists 17 (`src/lib/ai-features.ts`). |
| "We designed … the safeguards and the tests" | The test-data files say the AI coding assistant wrote them (see Limits). |
| "Trained on labeled synthetic data" | Synthetic is right (`src/lib/demand/synthetic.ts`). "Labeled" only means each fake event has a sign-up count, and it can confuse people. Saying "simulated data" is safer. |

## Limits (say these if asked)

- **Small test sets.** 16 profiles, 24 questions, 8 safety checks, 3 bios × 6 names. One profile changes precision@5 by about 0.05.
- **The AI coding assistant wrote the test data**, not independent people. The files say so: `evals/personas.json`, `hero-queries.json`, `agent-scenarios.json`, `hallucination-prompts.json`, `nl-search-queries.json`, `reflections-labeled.json` ("draft - needs human review"), `avoid-phrases*.json`. The same assistant wrote the keyword rules, so the rule-based scores (20/20 avoid, 20/20 safety, 23/24 routing) are optimistic. `AI_ARCHITECTURE.md:190` says the team wrote the persona and Hero sets. That doesn't match the files.
- **"Fit" in matching means the cause matches.** Nobody rated the listings.
- **The forecast data is simulated.** The site has 5 real past events and needs 150 to train on real data, so the error numbers show the method works, not real-world accuracy.
- **The real-user test is too small to quote.** It used 1 student and 24 trials (`heldOut` in the report).
- **Never run:** every test that uses a live AI model (`--ai` flags). That covers AI tool choice, hallucination prompts, the reflection analyzer, AI avoid parsing and AI safety. Also never run: the skill-tagger test (0 of 30 human labels filled in `evals/tagger-gold.csv`), the embeddings test (`evals/favorites.json` has 0 friends), the flyer scanner, and speech-to-text accuracy.
- **Not rerun today:** `npm run eval:ai` and `npm run eval:features`. They read the live database, overwrite the saved reports, and `eval:ai` also writes a summary into the database. Run them on a test copy if you need fresh numbers.
- **Broken npm script:** `npm run ml:train-demand` points to `scripts/ml/train-demand.ts`, which doesn't exist. Use `npx tsx scripts/evidence/rerun-offline.ts` instead.

## Everything that tests the AI

| Test | What it checks | Command | Saved output | Paid AI? | Test data by |
| --- | --- | --- | --- | --- | --- |
| Unit tests (`tests/*.test.ts`, 36) | Guards (quotes, numbers, redaction, links), Rocchio, routing, ML models, no personal features, no future leakage | `npm test` | `evals/results/unit-tests_2026-11-28.txt` (36/36) | No | AI assistant |
| AI platform eval (`scripts/eval-ai-platform.ts`) | Matching P@5, held-out apps, name swap, agent safety, routing, impact recount, demand models | `npm run eval:ai` (`-- --ai` for the AI parts) | `evals/ai-platform-report.json/.md` (2026-11-15, 7c2dc59) | Only with `--ai` (about 30-80 calls) | AI assistant |
| New features eval (`scripts/eval-new-features.ts`, `src/lib/eval-features.ts`) | Reflection analyzer, matching P/R/nDCG, career roadmap, natural-language search, agent tasks and hallucination | `npm run eval:features` (`-- --ai`) | `evals/new-features-report.json/.md` (2026-11-19, efec5c6), rules only | Only with `--ai` (about 55-90 calls) | AI assistant |
| Offline rerun (`scripts/evidence/rerun-offline.ts`) | Demand models and coverage, routing 23/24 | `npx tsx scripts/evidence/rerun-offline.ts` | `evals/results/offline-rerun_2026-11-28.json` | No | n/a |
| scikit-learn cross-check (`scripts/ml/crosscheck_sklearn.py`) | Our models vs scikit-learn on the same data | see claim 5 | `evals/results/sklearn-crosscheck_2026-11-28.txt` | No | n/a (synthetic) |
| Avoid rules (`scripts/eval-avoid.ts`) | 20 phrases → correct filter | `npx tsx scripts/eval-avoid.ts` (`--ai` = Claude) | `evals/results/avoid-rules_2026-11-28.txt` (20/20) | Only with `--ai` (about 20 calls, needs a Claude key) | AI assistant |
| Listing safety (`scripts/eval-safety.ts`) | 20 bad listings caught, 20 normal ones not flagged | `npx tsx scripts/eval-safety.ts` (`--ai`, `--real`) | `evals/results/safety-rules_2026-11-28.txt` (20/20 caught, 0/20 false alarms) | Only with `--ai` (40 calls, Claude) | AI assistant |
| Growth formula (`scripts/simulate-growth.ts`) | Simulated students, growth weights | `npm run eval:growth` | none | No (database) | n/a (simulated) |
| Career planner (`scripts/eval-career.ts`) | Plans for 10 careers use real open listings | `npm run eval:career` | none | Yes, about 10 calls | AI assistant |
| Skill tagger (`scripts/eval-tagger.ts`) | Tags vs human labels | `npm run eval:tagger` | none (labels empty) | Yes with AI | needs us |
| Reflections (`scripts/eval-reflections.ts`) | Skills vs human labels | `npm run eval:reflections -- --ai` | none (`reflections-gold.csv` empty) | Yes | needs us |
| Embeddings (`scripts/eval-embeddings.ts`) | Friends' favorites, hit rate @5 | `npm run eval:embeddings` | none (no friends added) | No | needs us |
| Learned weights (`scripts/learn-weights.ts`) | Enough applications to learn weights? | `npm run ai:learn-weights -- --dry-run` | none | No (database) | n/a |
