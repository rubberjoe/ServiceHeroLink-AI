// Age rules for student accounts, enforced on the server (the form's checkbox alone can be skipped).
// Under 13: no account. Under 18: a parent or guardian must know, and we record when they confirmed it.
export const MIN_AGE = 13;
export const ADULT_AGE = 18;

export const CONSENT_REQUIRED = "Students under 18 need a parent or guardian's OK. Check the box to confirm they know you're signing up.";
export const TOO_YOUNG = `You need to be at least ${MIN_AGE} to use ServiceHeroLink.`;

/** Why an age change on an existing profile isn't allowed, or null when it's fine. */
export function ageChangeError(newAge: number, current: { age: number | null; parentConsentAt: Date | null }): string | null {
  if (!Number.isInteger(newAge) || newAge < MIN_AGE) return TOO_YOUNG;
  // Moving an adult account under 18 needs the same consent a new minor gives at sign-up
  const wasAdult = (current.age ?? ADULT_AGE) >= ADULT_AGE;
  if (newAge < ADULT_AGE && wasAdult && !current.parentConsentAt) return CONSENT_REQUIRED;
  return null;
}
