// Shared by the server-side safety check and the admin page (no server imports here).
export const FLAG_TYPES = ["money", "personal_info", "unsafe_for_minors", "private_location"] as const;
export type FlagType = (typeof FLAG_TYPES)[number];
export type SafetyFlag = { type: FlagType; evidence: string; why: string; by: "rules" | "ai" };

export const FLAG_LABELS: Record<FlagType, string> = {
  money: "Asks volunteers for money",
  personal_info: "Asks for personal information",
  unsafe_for_minors: "May not be safe for minors",
  private_location: "Meeting place isn't public",
};
