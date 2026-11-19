/** Shapes shared by ServiceHero AI's server code and its chat page. */

/** A real listing from the database, shown as a card ("from ServiceHeroLink"). */
export type HeroCard = {
  id: string;
  title: string;
  organization: string;
  city: string | null;
  when: string | null;
  score: number;
  reasons: string[];
  skills: string[];
};

/** Something ServiceHero AI suggests doing. Nothing happens until the student taps Confirm. */
export type HeroAction =
  | { type: "apply"; opportunityId: string; title: string; message: string }
  | { type: "save"; opportunityId: string; title: string }
  | { type: "set_goal"; hours: number; label: string | null; due: string | null };

export type HeroReply = {
  /** ServiceHero AI's own words (AI-written suggestion, or a template in basic mode). */
  answer: string;
  /** Real listings from the database that back the answer. */
  cards: HeroCard[];
  actions: HeroAction[];
  followUps: string[];
  /** What ServiceHero AI looked up, in order, e.g. ["Searched opportunities", "Checked your hours"]. */
  steps: string[];
  mode: "ai" | "basic";
  provider: string | null;
  model: string | null;
  usedBackup: boolean;
  /** Preferences saved to memory this turn (only when the student turned memory on). */
  remembered?: string[];
};

export type HeroMessage = { role: "user" | "assistant"; text: string };
