/**
 * Every AI feature on ServiceHeroLink, in one place. The navigation, the home page and the
 * "How our AI works" page read this list, so "what is AI" is decided once: anything listed
 * here is highlighted with the AI style; everything else is shown plainly.
 */

export type AiKind = "Generative AI" | "Agent" | "Machine learning" | "Embeddings" | "Vision" | "Speech";

export type AiFeature = {
  key: string;
  name: string;
  href: string;
  who: "student" | "organization" | "everyone";
  kind: AiKind[];
  /** What the student or organization gets. */
  does: string;
  /** How the AI works, in one plain sentence. */
  how: string;
  /** The rule our code enforces so the AI can't get it wrong silently. */
  guardrail: string;
};

export const AI_FEATURES: AiFeature[] = [
  {
    key: "hero",
    name: "ServiceHero AI",
    href: "/hero",
    who: "student",
    kind: ["Agent", "Generative AI"],
    does: "A volunteering assistant you can talk or type to: it finds opportunities, checks your hours and schedule, plans career paths and drafts applications.",
    how: "An AI agent picks from 10 tools (search, your hours, career plan…); our code runs each tool with your permissions and the AI answers from the results.",
    guardrail: "Every listing it shows comes from the database, never from the AI's words. It can only suggest actions; nothing happens until you confirm.",
  },
  {
    key: "matches",
    name: "AI Matches",
    href: "/matches",
    who: "student",
    kind: ["Embeddings", "Machine learning"],
    does: "Opportunities ranked for you, with the math behind every score.",
    how: "A language model turns your profile and every listing into 384-number meaning vectors (pgvector), blended with schedule, distance and skill growth. It learns from what you save and skip.",
    guardrail: "Age, your avoid list and full listings are hard rules in code: the AI can't override them. Names are removed before matching (tested for bias).",
  },
  {
    key: "nl-search",
    name: "Search in your own words",
    href: "/opportunities",
    who: "student",
    kind: ["Generative AI"],
    does: "Type “animal volunteering Saturday mornings, no experience” and get real results.",
    how: "The AI turns your sentence into search filters and shows you how it read them; our code runs the search.",
    guardrail: "Filters are checked against a fixed schema, and hard rules (age, avoid list) are applied in code.",
  },
  {
    key: "growth",
    name: "AI Skill Growth",
    href: "/growth",
    who: "student",
    kind: ["Generative AI"],
    does: "Write what you did; the AI finds the career skills it shows, with your exact words as proof, a confidence score, and skills you may have overlooked.",
    how: "The AI reads your reflection against 8 career-readiness skills and quotes the sentence that proves each one.",
    guardrail: "A quote that isn't really in your text is thrown out by code. You accept or reject each skill, and it's labeled self-reported unless an organization confirmed the shift.",
  },
  {
    key: "career",
    name: "AI Career Roadmap",
    href: "/growth#career",
    who: "student",
    kind: ["Generative AI"],
    does: "Type a career; get your current position, skill gaps, development goals and real opportunities to close them.",
    how: "The AI picks the skills a career needs and writes a plan using only listings our code found.",
    guardrail: "If the AI mentions a listing it wasn't given, the plan is thrown out. Your progress and gaps are computed from your records, not by the AI.",
  },
  {
    key: "coach",
    name: "AI Reflection Coach",
    href: "/growth",
    who: "student",
    kind: ["Generative AI"],
    does: "Follow-up questions that help you describe what you did more specifically.",
    how: "The AI asks questions and gives tips about your draft.",
    guardrail: "It never writes your reflection for you.",
  },
  {
    key: "quickstart",
    name: "AI Profile in one sentence",
    href: "/quickstart",
    who: "student",
    kind: ["Generative AI"],
    does: "Describe yourself in a sentence and the AI fills in your interests, days and goals.",
    how: "The AI turns your words into profile fields from fixed lists.",
    guardrail: "Only values from our lists are accepted; you review everything before saving.",
  },
  {
    key: "discover",
    name: "AI Discover (swipe)",
    href: "/discover",
    who: "student",
    kind: ["Machine learning", "Embeddings"],
    does: "Swipe on opportunities; your feed learns your taste as you go.",
    how: "Relevance feedback (Rocchio) moves your taste vector toward what you like and away from what you skip.",
    guardrail: "Learning only reorders eligible listings; it never hides your hard rules.",
  },
  {
    key: "squad",
    name: "AI Squad Match",
    href: "/squad",
    who: "student",
    kind: ["Embeddings"],
    does: "Opportunities that fit you and your friends together.",
    how: "The same meaning-based engine scores each listing for every friend and finds the best fit for the group.",
    guardrail: "Everyone's age and avoid rules apply; friends are added only with a signed code.",
  },
  {
    key: "flyer",
    name: "AI Flyer Scanner",
    href: "/scan-flyer",
    who: "everyone",
    kind: ["Vision", "Generative AI"],
    does: "Snap a photo of a paper flyer; the AI reads it and checks if it's already listed.",
    how: "A vision model reads the flyer's details.",
    guardrail: "Code checks dates aren't in the past, ZIP codes are real and times make sense.",
  },
  {
    key: "voice",
    name: "AI Voice: talk instead of type",
    href: "/how-our-ai-works#voice",
    who: "everyone",
    kind: ["Speech"],
    does: "Every AI box has a mic: talk to ServiceHero AI hands-free, search, build your profile, reflect, or apply, in English or Spanish.",
    how: "Speech-to-text with Gemini (OpenAI as backup), or your browser's speech recognition when the server can't.",
    guardrail: "Recordings are never saved; you see the words before anything happens; 30-second and rate limits.",
  },
  {
    key: "impact",
    name: "AI Community Impact",
    href: "/impact",
    who: "everyone",
    kind: ["Generative AI"],
    does: "Where volunteers are needed most, and what the numbers mean.",
    how: "The AI explains impact numbers that our code computes.",
    guardrail: "Any number in the AI's text that isn't in the real data is rejected.",
  },
  {
    key: "org-insights",
    name: "AI Sign-up Forecast",
    href: "/org-dashboard/ai",
    who: "organization",
    kind: ["Machine learning"],
    does: "How many volunteers an event will likely get, with a range and a risk level, plus ways to recruit more.",
    how: "A gradient-boosted tree model, chosen against a random forest, ridge regression and simple baselines on held-out data.",
    guardrail: "Uses no personal characteristics; it shows its test error and says when it's trained on synthetic data.",
  },
  {
    key: "org-assistant",
    name: "AI Listing Assistant",
    href: "/org-dashboard/opportunities",
    who: "organization",
    kind: ["Generative AI"],
    does: "Drafts listings, rewrites them clearly, finds missing details and suggests skill tags.",
    how: "The AI drafts and reviews; skill tags quote the listing's own words.",
    guardrail: "Rewrites can't add numbers you didn't write; the organization approves every tag.",
  },
  {
    key: "applicant",
    name: "AI Applicant Check",
    href: "/org-dashboard/applications",
    who: "organization",
    kind: ["Generative AI"],
    does: "Shows which listed requirements each applicant's own words address.",
    how: "The AI matches application text to the stated requirements, with quotes.",
    guardrail: "Name- and school-blind; no score or ranking of people. “Not mentioned” is never “doesn't meet.”",
  },
  {
    key: "thanks",
    name: "AI Thank-You Notes",
    href: "/org-dashboard/schedule/thanks",
    who: "organization",
    kind: ["Generative AI"],
    does: "Drafts a personal thank-you note for each volunteer after a shift, for the organization to edit and send.",
    how: "The AI writes from the shift, role and the organization's own note about the day.",
    guardrail: "Names never reach the AI; notes with numbers nobody wrote, links or contact details are replaced. Nothing is sent without review.",
  },
  {
    key: "year",
    name: "AI Year in Review",
    href: "/growth#year",
    who: "student",
    kind: ["Generative AI"],
    does: "Sums up a student's year of service and suggests what to grow next.",
    how: "Our code computes the year's numbers; the AI turns them and the skills from reflections into a short summary.",
    guardrail: "Every number in the summary must be one our code computed, or the plain version is shown.",
  },
];

/** True for pages that are AI features (used to highlight them in navigation). */
export function isAiHref(href: string): boolean {
  const base = href.split("#")[0];
  return AI_FEATURES.some((f) => f.href.split("#")[0] === base) || ["/how-our-ai-works", "/org-dashboard/ai"].includes(base);
}
