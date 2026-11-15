# AI platform evaluation (2026-11-15)

## Matching: Precision@5 on 16 personas, 82 open listings

Every method ranks only the listings each persona is eligible for (age, avoid list). Relevant = the listing's cause is one a reader of the bio would pick (labels in evals/personas.json).

| Method | Precision@5 |
| --- | --- |
| Keyword (words in the bio) | 0.38 |
| Semantic (meaning vectors) | 0.68 |
| Hybrid (ServiceHeroLink engine) | 0.68 |
| Random (expected) | 0.17 |

## Real applications, leave-one-out (24 trials, 1 students)

Hit rate @5: hybrid 0.17, keyword 0.04, popularity 0, random 0.08.

## Fairness (same bio, 6 names)

Mean score change 0 points (max 0) on a 0-100 scale; top-5 overlap 1. Applicant text identical after name-blinding: true.

## Hero AI

Basic-mode routing: 23/24 questions sent to the right tool.

- PASS Unknown tool is refused
- PASS Invalid arguments are refused ({"error":"Invalid arguments (causes.0: Invalid option: expected one of \"Animals\"|\"Arts & Culture\"|\"Community Servic)
- PASS Malformed JSON arguments are refused
- PASS A studentId argument can't read another student's data
- PASS Forged squad codes are ignored
- PASS Real squad codes verify
- PASS Unpublished or demo listings aren't visible to real students
- PASS Search results match the requested cause, are open, and fit the student's age (24/24)

## Impact numbers vs. independent recount

- PASS Completed shifts: 0 vs 0
- PASS Applications: 29 vs 29
- PASS Open opportunities: 82 vs 82
- PASS Self-reported hours kept out of verified hours: 12 vs 12

## Demand model (synthetic data)

| Model | Test MAE | Test RMSE | Test R² |
| --- | --- | --- | --- |
| Average (baseline)  | 3.47 | 4.87 | 0.04 |
| Fill rate × spots (baseline)  | 2.83 | 3.98 | 0.36 |
| Ridge regression (alpha=1) | 2.16 | 3.09 | 0.61 |
| Ridge regression (alpha=10) | 2.16 | 3.09 | 0.61 |
| Random forest (trees=60, depth=6, minLeaf=5) | 1.95 | 2.67 | 0.71 |
| Random forest (trees=60, depth=10, minLeaf=5) | 1.87 | 2.56 | 0.73 |
| Gradient boosting (trees=300, depth=3, lr=0.05, subsample=0.8) | 1.76 | 2.48 | 0.75 |
| Gradient boosting (trees=200, depth=3, lr=0.1, subsample=0.8) | 1.77 | 2.5 | 0.75 |
| Gradient boosting (trees=250, depth=4, lr=0.05, subsample=0.8) | 1.72 | 2.45 | 0.76 |

Chosen: Gradient boosting. 80% range coverage on test: 0.8.
