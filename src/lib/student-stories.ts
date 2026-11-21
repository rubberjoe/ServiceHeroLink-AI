/**
 * Example student journeys shown on /stories and the home page.
 *
 * These are generic, illustrative examples, not real students or real organizations.
 * Each one spotlights a different part of the site so visitors can see what it can do.
 */

export type StorySignup = {
  /** Generic opportunity type, e.g. "Animal shelter dog walking" */
  title: string;
  /** Generic kind of place, e.g. "Local animal shelter" */
  place: string;
  /** What the student does there */
  role: string;
  shifts: number;
  hoursPerShift: number;
};

export type StudentStory = {
  slug: string;
  persona: string; // e.g. "The animal lover"
  about: string; // one line about the student
  color: string; // tailwind gradient classes
  emoji: string;
  feature: { name: string; href: string; blurb: string };
  headline: string;
  steps: string[]; // how they used the site, in order
  outcome: string;
  signups: StorySignup[];
};

export const STORIES: StudentStory[] = [
  {
    slug: "animal-lover",
    persona: "The animal lover",
    about: "High school junior · free on weekends",
    color: "from-amber-400 to-orange-500",
    emoji: "🐕",
    feature: { name: "Smart matching", href: "/discover", blurb: "Every opportunity gets a match score with the reasons it fits you." },
    headline: "Found two great fits in one evening, without scrolling endless listings",
    steps: [
      "Added interests (animals, outdoors), free days and how far they can travel.",
      "Swiped through Discover. Each card showed a match score and a chart of why it fit.",
      "Swiped right on a shelter dog-walking shift, then on a nature cleanup nearby that same morning.",
    ],
    outcome: "Two regular Saturday commitments that fit their schedule and interests.",
    signups: [
      { title: "Animal shelter dog walking", place: "Local animal shelter", role: "Walks and socializes dogs so they're ready for adoption", shifts: 8, hoursPerShift: 2 },
      { title: "Nature preserve cleanup", place: "County nature preserve", role: "Removes invasive plants and plants native seeds", shifts: 4, hoursPerShift: 3 },
    ],
  },
  {
    slug: "future-teacher",
    persona: "The future teacher",
    about: "High school senior · busy schedule",
    color: "from-violet-500 to-fuchsia-500",
    emoji: "📚",
    feature: { name: "My Shifts + calendar", href: "/service/shifts", blurb: "All your shifts from every organization in one list you can add to your phone's calendar." },
    headline: "Volunteers at three places without double-booking",
    steps: [
      "Signed up for three education opportunities at different organizations.",
      "My Shifts lists every shift in one place, whichever organization it's with.",
      "Added their upcoming shifts to their phone calendar in one tap, so nothing clashes with exams.",
    ],
    outcome: "Three organizations, one schedule, zero conflicts.",
    signups: [
      { title: "Library homework help", place: "Public library", role: "Helps younger students during homework hour", shifts: 6, hoursPerShift: 2 },
      { title: "Children's museum exhibit helper", place: "Children's museum", role: "Runs a hands-on exhibit for families", shifts: 4, hoursPerShift: 3 },
      { title: "After-school program support", place: "Youth center", role: "Helps run activities for middle schoolers", shifts: 5, hoursPerShift: 2 },
    ],
  },
  {
    slug: "team-captain",
    persona: "The team captain",
    about: "Varsity athlete · volunteers with friends",
    color: "from-emerald-500 to-teal-500",
    emoji: "🥫",
    feature: { name: "Squad match", href: "/squad", blurb: "Add friends and see opportunities that fit everyone's schedule, age and interests." },
    headline: "Got the whole team volunteering together",
    steps: [
      "Shared their squad link and teammates joined.",
      "Squad match listed opportunities that fit everyone's interests and ages, and showed which days everyone's free.",
      "Everyone signed up for the same Saturday food bank shift.",
    ],
    outcome: "A monthly team volunteer day, planned in minutes instead of a long group chat.",
    signups: [
      { title: "Food bank packing", place: "Regional food bank", role: "Sorts donations and packs meal boxes with the team", shifts: 6, hoursPerShift: 3 },
    ],
  },
  {
    slug: "career-explorer",
    persona: "The career explorer",
    about: "Thinking about healthcare · needs proof of hours",
    color: "from-sky-500 to-blue-600",
    emoji: "🩺",
    feature: { name: "Verified certificates", href: "/service/certificate", blurb: "Turn your verified hours into a certificate with a QR code anyone can check." },
    headline: "Tried out a career and had the hours to prove it",
    steps: [
      "Searched for healthcare and family-support opportunities.",
      "Checked in to each shift with a QR code, so the organization verified the hours.",
      "Made a certificate of those hours. Its QR code lets a school check it in seconds.",
    ],
    outcome: "Real experience plus a verified record for college and scholarship applications.",
    signups: [
      { title: "Hospital greeter", place: "Community hospital", role: "Welcomes visitors and delivers mail to patient rooms", shifts: 6, hoursPerShift: 3 },
      { title: "Early childhood program helper", place: "Family resource center", role: "Reads and plays with toddlers during parent classes", shifts: 3, hoursPerShift: 2 },
    ],
  },
  {
    slug: "first-timer",
    persona: "The first-timer",
    about: "Never volunteered before · not sure where to start",
    color: "from-rose-500 to-pink-500",
    emoji: "✨",
    feature: { name: "AI quick start", href: "/quickstart", blurb: "Describe yourself in one sentence and your profile fills itself in." },
    headline: "Went from no idea to a first shift in five minutes",
    steps: [
      "Typed one sentence: what they like, their age, and when they're free.",
      "AI quick start filled in their interests, days and travel distance automatically.",
      "Matches showed up right away. They picked an adaptive sports program.",
    ],
    outcome: "A first volunteer experience they actually enjoyed, and a reason to keep going.",
    signups: [
      { title: "Adaptive sports buddy", place: "Special recreation program", role: "Helps athletes with disabilities on game day", shifts: 9, hoursPerShift: 2 },
    ],
  },
  {
    slug: "local-explorer",
    persona: "The local explorer",
    about: "Wants to help close to home",
    color: "from-indigo-500 to-slate-700",
    emoji: "🗺️",
    feature: { name: "Opportunity map", href: "/opportunities?view=map", blurb: "See opportunities near you on a map, with pins that show which ones are filling up." },
    headline: "Found ways to help within a short bike ride",
    steps: [
      "Opened the map to see opportunities near home.",
      "Set a distance limit and spotted a veterans event and a trail project close by.",
      "Tracked their hours on the Hours page and watched their totals grow.",
    ],
    outcome: "A steady volunteering habit, close to home.",
    signups: [
      { title: "Veterans event helper", place: "Veterans support group", role: "Sets up community events and spends time with veterans", shifts: 5, hoursPerShift: 3 },
      { title: "Trail maintenance", place: "Local trail group", role: "Clears brush and repairs trail signs", shifts: 4, hoursPerShift: 3 },
    ],
  },
];

export function signupHours(s: StorySignup) {
  return s.shifts * s.hoursPerShift;
}

export function storyHours(story: StudentStory) {
  return story.signups.reduce((n, s) => n + signupHours(s), 0);
}
