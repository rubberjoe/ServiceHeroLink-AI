import { prisma } from "@/lib/prisma";
import { featurize, type DemandEvent } from "@/lib/demand/features";
import { realEvents } from "@/lib/demand/dataset";
import { syntheticEvents } from "@/lib/demand/synthetic";
import { clampSignups, MIN_REAL_EVENTS, trainDemand, type DemandModel, type DemandReport } from "@/lib/demand/train";
import { predict } from "@/lib/ml/models";

/**
 * The volunteer-demand model, end to end: train (on real events when there are enough,
 * otherwise on labeled synthetic ones), store in AppSetting, and predict upcoming events.
 */

const KEY = "demandModel";
const STALE_MS = 7 * 86400000;
let cached: { at: number; m: DemandModel } | null = null;

export async function getDemandModel(): Promise<DemandModel | null> {
  if (cached && Date.now() - cached.at < 10 * 60000) return cached.m;
  const row = await prisma.appSetting.findUnique({ where: { key: KEY } });
  if (!row) return null;
  try {
    const m = JSON.parse(row.value) as DemandModel;
    cached = { at: Date.now(), m };
    return m;
  } catch {
    return null;
  }
}

/** Trains and saves a new model. Real data when there's enough, otherwise synthetic. */
export async function retrainDemandModel(): Promise<DemandReport> {
  const { past } = await realEvents();
  const useReal = past.length >= MIN_REAL_EVENTS;
  const m = trainDemand(useReal ? past : syntheticEvents(), useReal ? "real" : "synthetic", useReal ? [] : past);
  await prisma.appSetting.upsert({ where: { key: KEY }, update: { value: JSON.stringify(m) }, create: { key: KEY, value: JSON.stringify(m) } });
  cached = { at: Date.now(), m };
  return m.report;
}

/** Retrains if there's no model or it's more than a week old (deploy step and weekly job). */
export async function ensureDemandModel(): Promise<{ trained: boolean; report: DemandReport }> {
  const m = await getDemandModel();
  if (m && Date.now() - new Date(m.report.trainedAt).getTime() < STALE_MS) return { trained: false, report: m.report };
  return { trained: true, report: await retrainDemandModel() };
}

export type Prediction = {
  expected: number;
  low: number;
  high: number;
  capacity: number;
  fillPct: number;
  risk: "high" | "medium" | "low";
  /** More volunteers to recruit beyond the expected sign-ups, to fill every spot. */
  shortBy: number;
  /** Expected sign-ups if posted this many days ahead (a what-if from the model). */
  byNotice: { days: number; expected: number }[];
  /** Earliest notice that gets close to the best result, as advice. */
  recommendedNoticeDays: number;
};

export function predictEvent(m: DemandModel, e: DemandEvent): Prediction {
  const expected = clampSignups(predict(m.model, featurize(e)), e.capacity);
  const low = clampSignups(expected + m.report.interval.low, e.capacity);
  const high = clampSignups(expected + m.report.interval.high, e.capacity);
  const fill = e.capacity ? expected / e.capacity : 1;
  // High risk: even the optimistic end of the range leaves 20%+ of spots empty
  const risk = high < 0.8 * e.capacity ? "high" : expected < 0.8 * e.capacity ? "medium" : "low";
  const byNotice = [3, 7, 14, 21, 30].map((days) => ({ days, expected: round1(clampSignups(predict(m.model, featurize({ ...e, leadDays: days })), e.capacity)) }));
  const bestNotice = Math.max(...byNotice.map((b) => b.expected));
  const recommendedNoticeDays = byNotice.find((b) => b.expected >= 0.9 * bestNotice)?.days ?? 14;
  return {
    expected: round1(expected),
    low: round1(low),
    high: round1(high),
    capacity: e.capacity,
    fillPct: Math.round(fill * 100),
    risk,
    shortBy: Math.max(0, Math.ceil(e.capacity - expected)),
    byNotice,
    recommendedNoticeDays,
  };
}

const round1 = (x: number) => Math.round(x * 10) / 10;
