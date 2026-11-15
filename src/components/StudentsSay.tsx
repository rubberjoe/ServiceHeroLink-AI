export type RatingSummary = { count: number; positivePct: number | null; tags: { key: string; label: string; count: number }[] };

/** "Students say" badges from post-shift ratings. Hidden until there's at least one rating. */
export function StudentsSay({ summary, className = "" }: { summary?: RatingSummary | null; className?: string }) {
  if (!summary || summary.count === 0) return null;
  return (
    <div className={`flex flex-wrap items-center gap-2 text-sm ${className}`}>
      <span className="font-medium text-slate-700">Students say:</span>
      {summary.positivePct != null && (
        <span className="rounded-full bg-brand-50 px-2.5 py-0.5 font-medium text-brand-800">
          👍 {summary.positivePct}% <span className="font-normal text-brand-700">({summary.count} rating{summary.count === 1 ? "" : "s"})</span>
        </span>
      )}
      {summary.tags.map((t) => (
        <span key={t.key} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">{t.label}</span>
      ))}
    </div>
  );
}
