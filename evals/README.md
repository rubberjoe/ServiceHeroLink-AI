# Testing the AI features

A judge assumes nothing you don't say. These scripts measure each AI feature against a
simple keyword baseline, so you can report real numbers. A real 80% beats a made-up 99%.

All scripts only **read** the database. They need `DATABASE_URL` (the same Postgres URL as
on Render) in your `.env`. Scripts that call Claude also need `ANTHROPIC_API_KEY` there.

## Tests you can run any time

| What | Command | What it reports |
| --- | --- | --- |
| Growth formula (feature 2) | `npm run eval:growth` | 20 made-up students pick their top match 10 times with today's scoring and with the growth formula at 0.7/0.3, 0.6/0.4 and 0.5/0.5: balance score, goal skills reached, average fit of picks. |
| Avoid rules (feature 3) | `npm run eval:avoid` then `npm run eval:avoid -- --ai` | How many of the 20 phrases in `avoid-phrases.json` became exactly the right filter. |
| Safety check (add-on A) | `npm run eval:safety -- --real` then add `--ai` | Bad listings caught and normal listings flagged by mistake (`safety-listings.json`), plus how many real listings would be held. |
| Career planner (feature 6) | `npm run eval:career` | Plans for 10 careers; checks every suggested listing really exists and is open, and counts AI plans thrown out. |
| Learning to rank (add-on D) | `npm run ai:learn-weights -- --dry-run` | Whether there are enough applications to learn weights yet, and if so, whether they beat 0.6/0.4 on held-out students. |

## Tests that need your own labels

These compare the AI with **your** judgment, so you have to do the labeling yourself, before
looking at what the AI picked.

1. **Skill tags (feature 1).** `evals/tagger-gold.csv` already has 30 listings picked at random.
   For each one, type the skills it builds in `your_skills`, separated by `;`, using only:
   `Career & self-development; Communication; Critical thinking; Equity & inclusion; Leadership; Professionalism; Teamwork; Technology`.
   Then run `npm run eval:tagger` for precision and recall of the keyword rules vs. the AI.
   (Regenerate the sheet with `npm run eval:tagger-sheet -- --overwrite` only if you want new listings.)
2. **Reflections (feature 5).** Collect 20 real reflections from friends (2-3 sentences each
   about something they did volunteering). Add each as a row in `evals/reflections-gold.csv`
   with the skills you think it shows. Then `npm run eval:reflections -- --ai`. It also counts
   AI quotes that weren't really in the reflection (the ones our check throws out).
3. **Embeddings (feature 4).** Ask 10 friends to describe themselves in a sentence or two and
   pick their 5 favorite listings. Add them to `evals/favorites.json` like this:
   ```json
   { "friends": [ { "name": "Sam", "aboutMe": "I love little kids and art", "interests": ["Youth", "Arts & Culture"], "favorites": ["Early Childhood Program Volunteer", "..."] } ] }
   ```
   Then `npm run eval:embeddings` for hit rate at 5 with and without embeddings.

## Making the tests fair

The phrases in `avoid-phrases.json`, the listings in `safety-listings.json`, and the keyword
rules were written by the same author, so the keyword scores on them are optimistic. For your
write-up, also write 10 new avoid phrases and 10 new listings yourself and add them to the files.
