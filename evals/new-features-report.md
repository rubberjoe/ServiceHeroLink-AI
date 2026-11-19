# New AI features: evaluation (2026-11-19)

AI: not used (run with --ai). Every number below was measured by `scripts/eval-new-features.ts`.

## Reflection skill analyzer (30 reflections)

Labels: **draft - needs human review**. Treat these numbers as a sanity check until people re-label the set.

| Method | Precision | Recall | F1 | Unsupported-skill rate | Exact agreement | Vague reflections given a skill |
| --- | --- | --- | --- | --- | --- | --- |
| Keyword rules | 0.821 | 0.575 | 0.676 | 0.179 | 0.5 | 0/5 |
| AI | not run | | | | | |




## Matching (16 personas, 85 open listings; relevant = cause fits the persona)

| Method | P@5 | R@5 | nDCG@5 |
| --- | --- | --- | --- |
| Hybrid (ServiceHeroLink) | 0.688 | 0.806 | 0.812 |
| Semantic only | 0.688 | 0.806 | 0.812 |
| Keyword | 0.375 | 0.444 | 0.429 |

## Career roadmap correctness

- PASS Statuses follow the numbers (strong / started / gap)
- PASS Development goals only for skills not yet strong
- PASS Hours-to-go computed exactly
- PASS Skill gaps = skills with no hours and no evidence
- PASS Reflect actions only where there are hours to reflect on
- PASS skillStatus edge cases
- PASS Biomedical engineering maps to Healthcare + STEM first (Healthcare, STEM, Senior Assistance, Disability Services)
- PASS 'Veteran' is not read as 'vet'
- PASS Real plans: roadmap skills match the plan, every action is a real open listing the student's age allows (5/5)

## Natural-language search (8 queries; share of expected fields extracted correctly)

- Keyword rules: 1 (17/17)
- AI: not run

## ServiceHero AI

Not run (needs --ai and a provider key).

## Limits

- All labels were drafted by the AI coding assistant, not independent people. Small sets (30 reflections, 8-10 prompts each) give wide error bars.
- Matching relevance is by cause only; a person might rate some listings differently.
- AI results vary run to run; rerun before quoting a number.
