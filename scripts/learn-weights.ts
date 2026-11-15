/**
 * Add-on D: learn the fit/growth ranking weights from real applications.
 * Saves new weights only with enough data AND only if they beat the current weights on
 * held-out students. Use --dry-run to see the result without saving.
 *
 *   npx tsx scripts/learn-weights.ts [--dry-run] [--min 100]
 */
import { learnWeights } from "../src/lib/learn-weights";
import { prisma } from "../src/lib/prisma";

async function main() {
  const i = process.argv.indexOf("--min");
  const min = i > 0 ? Number(process.argv[i + 1]) : undefined;
  const r = await learnWeights({ minApplications: min, save: !process.argv.includes("--dry-run") });
  console.log(JSON.stringify(r, null, 2));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
