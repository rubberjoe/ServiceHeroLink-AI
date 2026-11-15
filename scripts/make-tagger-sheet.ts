/**
 * Step 1 of testing feature 1 (AI skill tags): make the sheet you tag BY HAND, before you
 * look at what the AI picked. Picks 30 listings at random (same 30 every time) and writes
 * evals/tagger-gold.csv with an empty "your_skills" column. Read-only on the database.
 *
 *   npx tsx scripts/make-tagger-sheet.ts
 *
 * Then open the CSV and, for each listing, write the skills it builds, separated by ";",
 * using only: Career & self-development; Communication; Critical thinking;
 * Equity & inclusion; Leadership; Professionalism; Teamwork; Technology.
 * Then run: npx tsx scripts/eval-tagger.ts
 */
import fs from "fs";
import { PrismaClient } from "@prisma/client";
import { listingText } from "../src/lib/skill-tagger";
import { writeCsv } from "./lib/csv";

const prisma = new PrismaClient();
const OUT = "evals/tagger-gold.csv";

async function main() {
  if (fs.existsSync(OUT) && !process.argv.includes("--overwrite")) {
    throw new Error(`${OUT} already exists. Your hand tags would be lost. Use --overwrite if you really mean it.`);
  }
  const listings = await prisma.volunteerOpportunity.findMany({ select: { id: true, title: true, description: true, requirements: true }, orderBy: { id: "asc" } });
  let seed = 30;
  const rand = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
  const pool = [...listings];
  const chosen = Array.from({ length: Math.min(30, pool.length) }, () => pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  writeCsv(OUT, chosen.map((l) => ({ id: l.id, listing_text: listingText(l), your_skills: "" })));
  console.log(`Wrote ${chosen.length} listings to ${OUT}. Fill in "your_skills" before you look at the AI's tags.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
