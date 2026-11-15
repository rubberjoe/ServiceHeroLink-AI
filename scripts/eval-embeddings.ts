/**
 * Test for feature 4 (matching by meaning). For each friend in evals/favorites.json, rank
 * every listing two ways, from their own description and interests:
 *   - without embeddings (category match only)
 *   - with embeddings (meaning similarity blended into the Interests part of fit)
 * and check how many of their 5 real favorites land in each method's top 5 ("hit rate at 5").
 * Read-only on the database; the embedding model runs locally.
 *
 *   npx tsx scripts/eval-embeddings.ts
 */
import fs from "fs";
import { PrismaClient, type StudentProfile } from "@prisma/client";
import { calculateMatch } from "../src/lib/matching";
import { embed, makeSemanticScaler } from "../src/lib/embeddings";
import { canonicalCauses } from "../src/lib/causes";
import { parseSkillTags } from "../src/lib/skills";

type Friend = { name?: string; aboutMe: string; interests?: string[]; favorites: string[] };
const prisma = new PrismaClient();

async function main() {
  const { friends }: { friends: Friend[] } = JSON.parse(fs.readFileSync("evals/favorites.json", "utf8"));
  if (!friends?.length) throw new Error("Add friends to evals/favorites.json first (see the instructions inside it).");
  const listings = await prisma.volunteerOpportunity.findMany({
    where: { status: "OPEN" },
    include: { categories: { include: { category: true } }, requiredSkills: { include: { skill: true } } },
  });
  if (listings.some((l) => !l.embedding.length)) console.log("Note: some listings have no embedding yet; run the deploy step first.");

  let hitsWithout = 0, hitsWith = 0, total = 0;
  for (const f of friends) {
    const vec = (await embed([f.aboutMe]))?.[0];
    if (!vec) throw new Error("The embedding model couldn't load.");
    const profile = {
      interests: JSON.stringify(canonicalCauses(f.interests ?? [])),
      preferredCategories: null, skills: null, age: null, zipCode: null, latitude: null, longitude: null,
      travelDistance: 15, availableDays: null, availableTimes: null, embedding: vec,
    } as unknown as StudentProfile;
    // Same per-student scaling the app uses (src/lib/recommend.ts)
    const scale = makeSemanticScaler(vec, listings.map((l) => l.embedding));
    const rank = (useSemantic: boolean) =>
      listings
        .map((l) => ({
          title: l.title,
          score: calculateMatch(profile, l, { semantic: useSemantic && scale ? scale(l.embedding) : null, listingCareerSkills: parseSkillTags(l.skillTags) }).score,
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 5)
        .map((x) => x.title.toLowerCase());
    const fav = f.favorites.map((t) => t.toLowerCase());
    const a = rank(false), b = rank(true);
    hitsWithout += fav.filter((t) => a.includes(t)).length;
    hitsWith += fav.filter((t) => b.includes(t)).length;
    total += fav.length;
  }
  console.log(`\n${friends.length} friends, ${total} favorites\n`);
  console.log(`| Method                     | Hit rate at 5 |\n| -------------------------- | ------------- |`);
  console.log(`| Without embeddings         | ${hitsWithout}/${total} (${Math.round((100 * hitsWithout) / total)}%) |`);
  console.log(`| With embeddings (meaning)  | ${hitsWith}/${total} (${Math.round((100 * hitsWith) / total)}%) |`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
