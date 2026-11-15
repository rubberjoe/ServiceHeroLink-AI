import fs from "fs";

/** Minimal CSV reader/writer (handles quoted fields with commas, quotes and newlines). */
export function readCsv(path: string): Record<string, string>[] {
  const text = fs.readFileSync(path, "utf8").replace(/^﻿/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else field += ch;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  const [head, ...body] = rows.filter((r) => r.some((c) => c.trim()));
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? "").trim()])));
}

export function writeCsv(path: string, rows: Record<string, string>[]) {
  const cols = Object.keys(rows[0] ?? {});
  const esc = (v: string) => (/[",\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
  fs.writeFileSync(path, [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c] ?? "")).join(","))].join("\n") + "\n");
}

/** "Communication; Teamwork" → ["Communication", "Teamwork"] (exact list spelling, case-insensitive). */
export function skillList(cell: string, allowed: readonly string[]): string[] {
  return cell
    .split(/[;|]/)
    .map((s) => allowed.find((a) => a.toLowerCase() === s.trim().toLowerCase()))
    .filter((s): s is string => !!s);
}

/** Micro-averaged precision and recall over all rows. */
export function precisionRecall(pairs: { gold: string[]; got: string[] }[]) {
  let tp = 0, fp = 0, fn = 0;
  for (const { gold, got } of pairs) {
    for (const g of got) (gold.includes(g) ? tp++ : fp++);
    for (const g of gold) if (!got.includes(g)) fn++;
  }
  return { precision: tp + fp ? tp / (tp + fp) : 0, recall: tp + fn ? tp / (tp + fn) : 0, tp, fp, fn };
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;
