import { z } from "zod/v4";
import { aiEnabled, askAI, DATA_RULE, redactForAI, untrusted } from "@/lib/ai";
import { search_opportunities } from "@/lib/hero/tools";
import { routeIntent } from "@/lib/hero/basic";

/**
 * Natural-language search, step 1: turn "STEM volunteering this weekend within 10 miles" into
 * the search tool's own structured criteria. The AI does it when available; keyword rules
 * otherwise. Step 2 (the database search, with hard rules for age, avoid list and full
 * listings) is always our code: runTool("search_opportunities", criteria).
 */

export const NL_SEARCH_SYSTEM =
  "Turn a high-school student's volunteering search into search criteria. Fill only what they actually said; " +
  "leave everything else out. Keep 'query' as the main topic in a few words. 'This weekend' = Saturday and Sunday. " +
  "'No experience' or 'beginner' = beginnerFriendly true.\n" +
  DATA_RULE;

export function rulesCriteria(text: string): Record<string, unknown> {
  const intent = routeIntent(text);
  return intent.tool === "search_opportunities" ? intent.args : { query: text.slice(0, 200) };
}

export async function parseSearch(text: string, useAi = aiEnabled()): Promise<{ criteria: Record<string, unknown>; source: "ai" | "rules" }> {
  if (useAi) {
    try {
      const out = await askAI(search_opportunities.args as z.ZodType, NL_SEARCH_SYSTEM, untrusted("student search", redactForAI(text)), { feature: "nl-search", maxTokens: 800 });
      return { criteria: out as Record<string, unknown>, source: "ai" };
    } catch (err) {
      console.error("NL search parse failed, using rules:", err instanceof Error ? err.message.slice(0, 200) : err);
    }
  }
  return { criteria: rulesCriteria(text), source: "rules" };
}
