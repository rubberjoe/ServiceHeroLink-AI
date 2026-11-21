// Guardrails for the AI thank-you notes and the AI year in review. No database or AI needed.
import { test } from "node:test";
import assert from "node:assert/strict";
import { checkNote, templateNote, draftThanks } from "../src/lib/thanks-ai";
import { summaryIsGrounded, templateSummary, type YearFacts } from "../src/lib/year-summary";

const shift = { id: "a1", shift: "Saturday Pantry Sorting", opportunity: "Riverside Pantry", role: "Sorter", date: "2026-11-14" };

test("thank-you note: must use {first} so the real name is filled in by our code", () => {
  assert.equal(checkNote("Thanks so much for sorting with us on Saturday!", shift, ""), null);
  assert.ok(checkNote("Thanks so much, {first}, for sorting with us on Saturday!", shift, ""));
});

test("thank-you note: rejects numbers nobody wrote, but allows the organization's own", () => {
  assert.equal(checkNote("{first}, you helped feed 500 families this weekend!", shift, ""), null);
  assert.ok(checkNote("{first}, you helped pack 300 meals this weekend!", shift, "We packed 300 meals."));
});

test("thank-you note: rejects links, emails and other placeholders", () => {
  assert.equal(checkNote("{first}, see photos at https://example.com from the day!", shift, ""), null);
  assert.equal(checkNote("{first}, email us at hi@pantry.org to come back soon!", shift, ""), null);
  assert.equal(checkNote("{first}, thanks for helping {org} on Saturday morning!", shift, ""), null);
});

test("thank-you note: templates name the shift and role, and drafts fall back without AI", async () => {
  assert.match(templateNote(shift), /\{first\}/);
  assert.match(templateNote(shift), /Saturday Pantry Sorting as Sorter/);
  const saved = { a: process.env.ANTHROPIC_API_KEY, g: process.env.GEMINI_API_KEY, o: process.env.OPENAI_API_KEY };
  delete process.env.ANTHROPIC_API_KEY; delete process.env.GEMINI_API_KEY; delete process.env.OPENAI_API_KEY;
  try {
    const out = await draftThanks([shift], "");
    assert.equal(out.source, "template");
    assert.equal(out.drafts[0].id, "a1");
  } finally {
    if (saved.a) process.env.ANTHROPIC_API_KEY = saved.a;
    if (saved.g) process.env.GEMINI_API_KEY = saved.g;
    if (saved.o) process.env.OPENAI_API_KEY = saved.o;
  }
});

const year: YearFacts = {
  year: 2026, hours: 23.5, shifts: 9, organizations: 3,
  topCause: { name: "Hunger", hours: 14 }, topOrg: { name: "Riverside Pantry", hours: 14 }, topSkill: { name: "Teamwork", hours: 12 },
  longestStreak: 4, busiestMonth: "October", reflectionSkills: ["Teamwork", "Leadership"],
};

test("year summary: only numbers our code computed are allowed", () => {
  assert.ok(summaryIsGrounded("In 2026 you gave 23.5 hours across 9 shifts with 3 organizations.", year));
  assert.equal(summaryIsGrounded("In 2026 you gave 40 hours and helped 200 families.", year), false);
});

test("year summary: the template uses the real numbers and suggests a reflection skill", () => {
  const t = templateSummary(year);
  assert.ok(summaryIsGrounded(t.summary, year));
  assert.match(t.summary, /23\.5 verified hours over 9 shifts with 3 organizations/);
  assert.match(t.nextStep, /Leadership/);
});
