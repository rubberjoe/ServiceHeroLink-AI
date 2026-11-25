import { StudentProfile, VolunteerOpportunity, Skill, Category } from "@prisma/client";
import { canonicalCauses } from "@/lib/causes";
import { careerSkillsFromHave } from "@/lib/skills";
import { formatMiles } from "@/lib/utils";

export interface MatchResult {
  score: number;
  reasons: string[];
  /** How well each factor matched (earned out of weight). Used for the visual breakdown. */
  breakdown?: { label: string; earned: number; weight: number }[];
}

interface OpportunityWithRelations extends VolunteerOpportunity {
  categories?: { category: Category }[];
  requiredSkills?: { skill: Skill; isRequired: boolean }[];
  organization?: { name: string };
}

function parseJsonArray(value: string | null | undefined): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

const WEEK = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

/** "Saturday", "Thursday and Saturday", "Wednesday, Friday and Saturday"; 4+ days use short names. */
export function formatDayList(days: string[]): string {
  const sorted = Array.from(new Set(days.map((d) => d.toLowerCase())))
    .sort((a, b) => WEEK.indexOf(a) - WEEK.indexOf(b));
  const names = sorted.map((d) => {
    const full = d.charAt(0).toUpperCase() + d.slice(1);
    return sorted.length >= 4 ? full.slice(0, 3) : full;
  });
  return names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

function parseJsonObject(value: string | null | undefined): Record<string, string[]> {
  if (!value) return {};
  try {
    const parsed = JSON.parse(value);
    return typeof parsed === "object" && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

// Approximate lat/lon for common US ZIP prefixes (for demo distance calc)
const ZIP_COORDS: Record<string, { lat: number; lng: number; city: string; state: string }> = {
  "100": { lat: 40.7128, lng: -74.006, city: "New York", state: "NY" },
  "021": { lat: 42.3601, lng: -71.0589, city: "Boston", state: "MA" },
  "606": { lat: 41.8781, lng: -87.6298, city: "Chicago", state: "IL" },
  "900": { lat: 34.0522, lng: -118.2437, city: "Los Angeles", state: "CA" },
  "941": { lat: 37.7749, lng: -122.4194, city: "San Francisco", state: "CA" },
  "303": { lat: 33.749, lng: -84.388, city: "Atlanta", state: "GA" },
  "752": { lat: 32.7767, lng: -96.797, city: "Dallas", state: "TX" },
  "802": { lat: 39.7392, lng: -104.9903, city: "Denver", state: "CO" },
  "981": { lat: 47.6062, lng: -122.3321, city: "Seattle", state: "WA" },
  "331": { lat: 25.7617, lng: -80.1918, city: "Miami", state: "FL" },
  "191": { lat: 39.9526, lng: -75.1652, city: "Philadelphia", state: "PA" },
  "850": { lat: 33.4484, lng: -112.074, city: "Phoenix", state: "AZ" },
  "554": { lat: 44.9778, lng: -93.265, city: "Minneapolis", state: "MN" },
  "972": { lat: 45.5152, lng: -122.6784, city: "Portland", state: "OR" },
  "200": { lat: 38.9072, lng: -77.0369, city: "Washington", state: "DC" },
  "787": { lat: 30.2672, lng: -97.7431, city: "Austin", state: "TX" },
  "372": { lat: 36.1627, lng: -86.7816, city: "Nashville", state: "TN" },
  "482": { lat: 42.3314, lng: -83.0458, city: "Detroit", state: "MI" },
  "841": { lat: 40.7608, lng: -111.891, city: "Salt Lake City", state: "UT" },
  "701": { lat: 29.9511, lng: -90.0715, city: "New Orleans", state: "LA" },
};

// Exact centers for the DuPage-area ZIP codes the site serves. Without these, every ZIP that
// starts "601" (Wheaton, Glen Ellyn, Lombard…) got the same point and looked 0 miles apart.
export const ZIP5_COORDS: Record<string, { lat: number; lng: number }> = {
  "60101": { lat: 41.932, lng: -88.007 }, // Addison
  "60106": { lat: 41.955, lng: -87.94 }, // Bensenville
  "60108": { lat: 41.958, lng: -88.081 }, // Bloomingdale
  "60126": { lat: 41.9, lng: -87.94 }, // Elmhurst
  "60134": { lat: 41.887, lng: -88.305 }, // Geneva
  "60137": { lat: 41.877, lng: -88.067 }, // Glen Ellyn
  "60139": { lat: 41.92, lng: -88.075 }, // Glendale Heights
  "60143": { lat: 41.975, lng: -88.007 }, // Itasca
  "60148": { lat: 41.876, lng: -88.012 }, // Lombard
  "60172": { lat: 41.985, lng: -88.08 }, // Roselle
  "60181": { lat: 41.89, lng: -87.979 }, // Villa Park
  "60185": { lat: 41.884, lng: -88.204 }, // West Chicago
  "60187": { lat: 41.866, lng: -88.107 }, // Wheaton
  "60188": { lat: 41.913, lng: -88.135 }, // Carol Stream
  "60189": { lat: 41.84, lng: -88.12 }, // Wheaton (south)
  "60190": { lat: 41.865, lng: -88.156 }, // Winfield
  "60191": { lat: 41.963, lng: -87.979 }, // Wood Dale
  "60440": { lat: 41.699, lng: -88.068 }, // Bolingbrook
  "60502": { lat: 41.78, lng: -88.26 }, // Aurora
  "60504": { lat: 41.75, lng: -88.24 }, // Aurora
  "60515": { lat: 41.809, lng: -88.011 }, // Downers Grove
  "60516": { lat: 41.763, lng: -88.02 }, // Downers Grove (south)
  "60517": { lat: 41.745, lng: -88.05 }, // Woodridge
  "60521": { lat: 41.801, lng: -87.937 }, // Hinsdale
  "60523": { lat: 41.836, lng: -87.941 }, // Oak Brook
  "60527": { lat: 41.745, lng: -87.935 }, // Willowbrook / Burr Ridge
  "60532": { lat: 41.801, lng: -88.074 }, // Lisle
  "60540": { lat: 41.766, lng: -88.15 }, // Naperville
  "60555": { lat: 41.817, lng: -88.173 }, // Warrenville
  "60559": { lat: 41.796, lng: -87.975 }, // Westmont
  "60561": { lat: 41.751, lng: -87.974 }, // Darien
  "60563": { lat: 41.802, lng: -88.185 }, // Naperville (north)
  "60564": { lat: 41.708, lng: -88.2 }, // Naperville (south)
  "60565": { lat: 41.73, lng: -88.125 }, // Naperville (southeast)
};

export function getCoordsFromZip(zip: string | null | undefined): { lat: number; lng: number } | null {
  if (!zip) return null;
  // Require a real 5-digit US ZIP
  const cleaned = String(zip).replace(/\D/g, "");
  if (cleaned.length < 5) return null;
  const exact = ZIP5_COORDS[cleaned.slice(0, 5)];
  if (exact) return exact;
  const prefix = cleaned.substring(0, 3);
  const data = ZIP_COORDS[prefix];
  if (data) return { lat: data.lat, lng: data.lng };
  // Unknown ZIP prefix — do NOT invent a location (would show 0 miles incorrectly)
  return null;
}

export function isValidZip(zip: string | null | undefined): boolean {
  if (!zip) return false;
  const cleaned = String(zip).replace(/\D/g, "");
  return cleaned.length === 5;
}

export function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 3958.8; // Earth radius in miles
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/** Optional extra signals from the AI features; the score works without them. */
export interface MatchExtras {
  /** Meaning similarity between profile and listing, already scaled 0-1 for this student (feature 4). */
  semantic?: number | null;
  /** Career skills the listing builds (feature 1 tags). */
  listingCareerSkills?: { skill: string; level: number }[];
}

export function calculateMatch(
  student: StudentProfile,
  opportunity: OpportunityWithRelations,
  extras: MatchExtras = {}
): MatchResult {
  const reasons: string[] = [];
  let totalWeight = 0;
  let earnedScore = 0;
  const breakdown: { label: string; earned: number; weight: number }[] = [];
  let lastE = 0;
  let lastW = 0;
  const snap = (label: string) => {
    breakdown.push({ label, earned: earnedScore - lastE, weight: totalWeight - lastW });
    lastE = earnedScore;
    lastW = totalWeight;
  };

  // 1. Interests / Categories (weight: 25)
  // Both sides use the canonical cause names, so "Sports" and "Recreation" are one thing.
  const studentCauses = new Set(
    canonicalCauses([
      ...parseJsonArray(student.interests),
      ...parseJsonArray(student.preferredCategories),
    ]).map((c) => c.toLowerCase())
  );
  const oppCategories = canonicalCauses(
    opportunity.categories?.map((c) => c.category.name) || []
  );

  const interestWeight = 25;
  totalWeight += interestWeight;
  let catFit = 0.3; // partial if no categories
  if (oppCategories.length > 0) {
    const matchingCats = oppCategories.filter((c) => studentCauses.has(c.toLowerCase()));
    catFit = matchingCats.length / oppCategories.length;
    if (matchingCats.length > 0) {
      reasons.push(`Matches your interest in ${matchingCats.slice(0, 2).join(" & ")}`);
    }
  }
  // Blend in meaning-based similarity when both sides have an embedding (feature 4)
  if (extras.semantic != null) {
    const sem = Math.max(0, Math.min(1, extras.semantic));
    // No causes picked yet: the category half carries no information, so meaning decides
    // (found by the persona evaluation: blending a blank category score diluted good matches)
    earnedScore += interestWeight * (studentCauses.size ? 0.5 * catFit + 0.5 * sem : sem);
    if (sem >= 0.7) reasons.push("Close to what you wrote about yourself");
  } else {
    earnedScore += interestWeight * catFit;
  }

  snap("Interests");
  // 2. Skills (weight: 20)
  const studentSkills = parseJsonArray(student.skills).map((s) =>
    s.toLowerCase()
  );
  const oppSkills = opportunity.requiredSkills || [];
  const skillWeight = 20;
  totalWeight += skillWeight;

  // A student who hasn't listed skills is unknown, not unskilled: same credit for every listing
  if (studentSkills.length === 0) {
    earnedScore += skillWeight * 0.5;
  } else if (oppSkills.length > 0) {
    const required = oppSkills.filter((s) => s.isRequired);
    const preferred = oppSkills.filter((s) => !s.isRequired);

    let skillScore = 0;
    const matchedRequired = required.filter((s) =>
      studentSkills.some(
        (ss) =>
          ss.includes(s.skill.name.toLowerCase()) ||
          s.skill.name.toLowerCase().includes(ss)
      )
    );
    const matchedPreferred = preferred.filter((s) =>
      studentSkills.some(
        (ss) =>
          ss.includes(s.skill.name.toLowerCase()) ||
          s.skill.name.toLowerCase().includes(ss)
      )
    );

    if (required.length > 0) {
      const reqRatio = matchedRequired.length / required.length;
      skillScore += reqRatio * 0.7 * skillWeight;
      if (matchedRequired.length > 0) {
        reasons.push(
          `You have the required ${matchedRequired
            .map((s) => s.skill.name)
            .slice(0, 2)
            .join(", ")} skill${matchedRequired.length > 1 ? "s" : ""}`
        );
      }
    } else {
      skillScore += 0.4 * skillWeight; // no required skills = partial credit
    }

    if (preferred.length > 0 && matchedPreferred.length > 0) {
      skillScore +=
        (matchedPreferred.length / preferred.length) * 0.3 * skillWeight;
      if (matchedRequired.length === 0) {
        reasons.push(
          `You have preferred skills: ${matchedPreferred
            .map((s) => s.skill.name)
            .slice(0, 2)
            .join(", ")}`
        );
      }
    }

    earnedScore += Math.min(skillScore, skillWeight);
  } else if (studentSkills.length > 0 && extras.listingCareerSkills?.length) {
    // No hand-entered skills on the listing: compare the career skills it builds (AI tags)
    // with the career skills behind what the student is already good at.
    const have = new Set(careerSkillsFromHave(studentSkills));
    const tags = extras.listingCareerSkills;
    const total = tags.reduce((t, s) => t + s.level, 0);
    const overlap = tags.filter((s) => have.has(s.skill as never));
    const share = total ? overlap.reduce((t, s) => t + s.level, 0) / total : 0;
    earnedScore += skillWeight * (0.3 + 0.7 * share);
    if (overlap.length) {
      reasons.push(`Uses what you're good at: ${overlap.map((s) => s.skill).slice(0, 2).join(", ")}`);
    }
  } else {
    earnedScore += skillWeight * 0.5;
  }

  snap("Skills");
  // 3. Age requirement (weight: 15)
  const ageWeight = 15;
  totalWeight += ageWeight;
  if (student.age != null) {
    const minOk = opportunity.minAge == null || student.age >= opportunity.minAge;
    const maxOk = opportunity.maxAge == null || student.age <= opportunity.maxAge;
    if (minOk && maxOk) {
      earnedScore += ageWeight;
      if (opportunity.minAge || opportunity.maxAge) {
        reasons.push("You meet the age requirement");
      }
    }
    // Not met: 0 points. Not listed as a reason (reasons show with a ✓); the listing is
    // left out of recommendations instead (recommend.ts, isOutsideAge).
  } else {
    earnedScore += ageWeight * 0.4; // unknown age = partial
  }

  snap("Age");
  // 4. Distance / Travel range (weight: 20)
  const distanceWeight = 20;
  totalWeight += distanceWeight;
  let distanceMiles: number | null = null;

  const studentHasPlace = !!((student.latitude && student.longitude) || getCoordsFromZip(student.zipCode));
  if (!studentHasPlace) {
    // Location unknown: the same credit for every listing, remote or not
    earnedScore += distanceWeight * 0.5;
    if (opportunity.isRemote) reasons.push("Remote opportunity — no travel needed");
  } else if (opportunity.isRemote) {
    earnedScore += distanceWeight;
    reasons.push("Remote opportunity — no travel needed");
  } else {
    const studentCoords =
      student.latitude && student.longitude
        ? { lat: student.latitude, lng: student.longitude }
        : getCoordsFromZip(student.zipCode);
    const oppCoords =
      opportunity.latitude && opportunity.longitude
        ? { lat: opportunity.latitude, lng: opportunity.longitude }
        : getCoordsFromZip(opportunity.zipCode);

    if (studentCoords && oppCoords) {
      distanceMiles = haversineDistance(
        studentCoords.lat,
        studentCoords.lng,
        oppCoords.lat,
        oppCoords.lng
      );
      const maxTravel = student.travelDistance || 15;
      if (distanceMiles <= maxTravel) {
        // Closer = higher score
        const ratio = 1 - distanceMiles / (maxTravel * 1.5);
        earnedScore += Math.max(0.3, ratio) * distanceWeight;
        reasons.push(formatMiles(distanceMiles, true));
      } else if (distanceMiles <= maxTravel * 1.5) {
        earnedScore += 0.3 * distanceWeight;
        reasons.push(`Slightly outside preferred range (${formatMiles(distanceMiles)})`);
      } else {
        // Still some points but low
        earnedScore += 0.1 * distanceWeight;
        reasons.push(`Outside your travel range (${distanceMiles} mi)`);
      }
    } else {
      earnedScore += distanceWeight * 0.4;
    }
  }

  snap("Distance");
  // 5. Available days (weight: 12)
  const dayWeight = 12;
  totalWeight += dayWeight;
  const studentDays = parseJsonArray(student.availableDays).map((d) =>
    d.toLowerCase()
  );
  const oppDays = parseJsonArray(opportunity.daysOfWeek).map((d) =>
    d.toLowerCase()
  );

  if (oppDays.length > 0 && studentDays.length > 0) {
    const matchingDays = oppDays.filter((d) => studentDays.includes(d));
    if (matchingDays.length > 0) {
      earnedScore +=
        (matchingDays.length / oppDays.length) * dayWeight;
      reasons.push(`Available on ${formatDayList(matchingDays)}`);
    }
  } else if (studentDays.length === 0) {
    // They haven't said when they're free: unknown, so every listing gets the same credit
    // (it used to penalize listings for stating their days)
    earnedScore += dayWeight * 0.5;
  } else if (oppDays.length === 0) {
    earnedScore += dayWeight * 0.6;
  } else {
    earnedScore += dayWeight * 0.2;
  }

  snap("Days");
  // 6. Available times (weight: 8)
  const timeWeight = 8;
  totalWeight += timeWeight;
  const studentTimes = parseJsonObject(student.availableTimes);
  // Simplified: if any overlapping day has times, give credit
  if (Object.keys(studentTimes).length > 0 && oppDays.length > 0) {
    const hasOverlap = oppDays.some((d) => {
      const dayKey = d.charAt(0).toUpperCase() + d.slice(1);
      return studentTimes[dayKey]?.length > 0 || studentTimes[d]?.length > 0;
    });
    if (hasOverlap) {
      earnedScore += timeWeight;
      reasons.push("Fits your available times");
    } else {
      earnedScore += timeWeight * 0.3;
    }
  } else {
    earnedScore += timeWeight * 0.5;
  }

  // Normalize to 0-100
  snap("Times");
  const rawScore = totalWeight > 0 ? (earnedScore / totalWeight) * 100 : 50;
  const score = Math.round(Math.min(99, Math.max(15, rawScore)));

  // Ensure at least a couple of reasons
  if (reasons.length === 0) {
    reasons.push("General match based on your profile");
  }

  return { score, reasons: reasons.slice(0, 5), breakdown };
}

export function sortByMatch(
  items: { matchScore?: number | null; [key: string]: any }[]
) {
  return [...items].sort(
    (a, b) => (b.matchScore || 0) - (a.matchScore || 0)
  );
}
