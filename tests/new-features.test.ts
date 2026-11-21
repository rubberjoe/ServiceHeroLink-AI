// Unit tests for the skill analyzer, roadmap, memory, listing assistant and search parsing.
// No database, no AI provider needed.   npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { adjustConfidence, validateEvidence, parseEvidence, countsAsEvidence, keywordEvidence } from "../src/lib/reflections";
import { buildRoadmap, keywordCareerCauses, keywordCareerSkills, skillStatus } from "../src/lib/career";
import { cleanMemory } from "../src/lib/hero/memory";
import { ruleGaps, approvedTags } from "../src/lib/listing-check";
import { rulesCriteria } from "../src/lib/nl-search";
import { GOAL_HOURS } from "../src/lib/skills";

const text = "When the line got long I suggested we split into two lines and showed the new volunteers how to bag produce.";

test("evidence: quotes not in the text are dropped; stated beats overlooked for the same skill", () => {
  const ev = validateEvidence(
    {
      stated: [
        { skill: "Leadership", quote: "showed the new volunteers how to bag produce", explanation: "Taught others", confidence: 0.9 },
        { skill: "Teamwork", quote: "we all hugged at the end", explanation: "invented", confidence: 0.9 },
      ],
      overlooked: [
        { skill: "Leadership", quote: "I suggested we split", explanation: "x", confidence: 0.6 },
        { skill: "Critical thinking", quote: "suggested we split into two lines", explanation: "Solved a problem", confidence: 0.95 },
      ],
    },
    text
  );
  assert.deepEqual(ev.map((e) => e.skill).sort(), ["Critical thinking", "Leadership"]);
  assert.equal(ev.find((e) => e.skill === "Leadership")!.kind, "stated");
  const ct = ev.find((e) => e.skill === "Critical thinking")!;
  assert.equal(ct.kind, "overlooked");
  assert.ok(ct.confidence <= 0.75, "overlooked skills are capped at 0.75");
  assert.ok(ev.every((e) => e.status === "suggested" && e.by === "ai"));
});

test("confidence rules are explainable and bounded", () => {
  const short = adjustConfidence(0.9, "led it", "Leadership", "stated");
  assert.ok(short.confidence < 0.9 && /short quote/.test(short.why));
  const capped = adjustConfidence(1, "I organized three other volunteers and made a break schedule", "Leadership", "overlooked");
  assert.equal(capped.confidence, 0.75);
  assert.ok(adjustConfidence(-5, "x", "Teamwork", "stated").confidence >= 0.05);
});

test("old evidence rows get defaults; rejected items don't count", () => {
  const ev = parseEvidence(JSON.stringify([{ skill: "Teamwork", quote: "we worked together" }, { skill: "Nonsense", quote: "x" }]));
  assert.equal(ev.length, 1);
  assert.equal(ev[0].status, "suggested");
  assert.equal(countsAsEvidence({ ...ev[0], status: "rejected" }), false);
  assert.deepEqual(parseEvidence("not json"), []);
});

test("keyword evidence finds nothing in a vague reflection", () => {
  assert.equal(keywordEvidence("It was fun and everyone was nice.").length, 0);
});

test("roadmap: statuses, goals, gaps and progress come from the numbers", () => {
  const row = (skill: "Communication" | "Teamwork" | "Leadership", verifiedHours: number, evidence: number) => ({ skill, verifiedHours, evidence, confirmedExperience: 0, selfReported: evidence, latestQuote: null, goal: false, limited: false });
  const r = buildRoadmap(["Communication", "Teamwork", "Leadership"], [row("Communication", GOAL_HOURS, 2), row("Teamwork", 4, 1)], [
    { title: "Step 1", detail: "", opportunity: { id: "o1", title: "A", organization: "Org", city: null } },
  ], [["Teamwork"]]);
  assert.deepEqual(r.current.map((c) => c.status), ["strong", "some", "gap"]);
  assert.deepEqual(r.gaps, ["Leadership"]);
  assert.equal(r.goals.find((g) => g.skill === "Teamwork")!.hoursToGo, GOAL_HOURS - 4);
  assert.equal(r.actions[0].skill, "Teamwork");
  assert.ok(r.actions.some((a) => a.kind === "reflect" && a.skill === "Teamwork"));
  assert.ok(!r.actions.some((a) => a.kind === "reflect" && a.skill === "Leadership"), "no reflection prompt without any hours");
  assert.ok(r.progress > 0 && r.progress < 100);
  assert.equal(skillStatus(0, 0), "gap");
});

test("career mapping: biomedical → Healthcare + STEM; veterans aren't vets", () => {
  assert.deepEqual(keywordCareerCauses("biomedical engineer").slice(0, 2), ["Healthcare", "STEM"]);
  assert.ok(keywordCareerSkills("biomedical engineer").includes("Technology"));
  assert.ok(!keywordCareerCauses("helping veterans").includes("Animals"));
});

test("memory: preferences kept, contact details and sensitive topics dropped", () => {
  assert.equal(cleanMemory("Prefers Saturday mornings"), "Prefers Saturday mornings");
  assert.equal(cleanMemory("My email is kid@example.com"), null);
  assert.equal(cleanMemory("Call me at 630-555-1234"), null);
  assert.equal(cleanMemory("Has anxiety about crowds"), null);
  assert.equal(cleanMemory("ok"), null);
  assert.ok((cleanMemory("x".repeat(500)) ?? "").length <= 140);
});

test("listing assistant: rule gaps for a thin listing, none for a complete one", () => {
  const thin = ruleGaps({ title: "Help", description: "Come help us." });
  assert.ok(["Title", "Description", "Location", "Schedule", "Age"].every((f) => thin.some((g) => g.field === f)));
  const full = ruleGaps({
    title: "Sort food at the pantry",
    description:
      "Volunteers sort donated food and pack boxes for families in Wheaton. No experience needed, we'll show you everything on your first shift. Wear closed-toe shoes; water is provided.",
    city: "Wheaton",
    startDate: "2026-12-05",
    startTime: "09:00",
    minAge: 14,
    spotsAvailable: 10,
  });
  assert.deepEqual(full, []);
});

test("listing assistant: approved tags must quote the listing", () => {
  const l = { title: "Dog walking", description: "Walk shelter dogs and talk with visitors about adoption." };
  const ok = approvedTags([{ skill: "Communication", level: 2, evidence: "talk with visitors about adoption", confidence: 0.9 }, { skill: "Leadership", evidence: "lead the whole shelter", level: 2, confidence: 1 }], l);
  assert.deepEqual(ok?.map((t) => t.skill), ["Communication"]);
  assert.equal(approvedTags("nope", l), null);
});

test("natural-language search without AI: rules extract causes, days and beginner", () => {
  const c = rulesCriteria("animal volunteering on Saturday mornings, I have no experience");
  assert.ok((c.causes as string[]).includes("Animals"));
  assert.ok((c.days as string[]).includes("Saturday"));
  assert.equal(c.beginnerFriendly, true);
});

test("ServiceHero AI never dead-ends: with no AI answer, code describes the real results", async () => {
  const { answerFromResults } = await import("../src/lib/hero/agent");
  const card = { id: "x1", title: "Dog walking", organization: "Shelter", city: null, when: "Sat 9:00", score: 80, reasons: [], skills: [] };
  assert.match(answerFromResults([card], []), /Dog walking \(Shelter, Sat 9:00\)/);
  assert.match(answerFromResults([], [{ tool: "search_opportunities", result: "{}" }]), /nothing matched/);
  assert.doesNotMatch(answerFromResults([card], []), /couldn't put an answer together/);
});
