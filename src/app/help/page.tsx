import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Help" };

const sections: [string, string[]][] = [
  ["For students", [
    "Start with Quick start: pick your causes, the days you're free, and how far you'll travel. Your matches appear right away, each with a percentage and the reasons behind it.",
    "Apply to an opportunity, then watch the status on My Applications. When an organization accepts you, shifts appear under My Shifts.",
    "At your shift, scan the organization's QR code to check in and scan again to check out. Checking out records your hours.",
    "My Hours shows your verified hours, level, and badges. You can print a service certificate or download your upcoming shifts to your calendar.",
  ]],
  ["For organizations", [
    "List an opportunity, then create shifts. Use Repeat shifts to make the same shift every week.",
    "Review new people on the Applicants page. You can accept or decline several at once.",
    "On the day, open Check-in to show QR codes and Day-of to see who has arrived. Print the sign-in sheet as a backup.",
    "Impact shows total hours, volunteers, and shifts, which you can print for donors or your board.",
  ]],
  ["For parents and teachers", [
    "Hours only count after the organization marks a shift completed, so the totals on a certificate come from the organization, not from the student.",
    "Some organizations are listed from public information and show as verification pending until they are checked. Contact an organization directly to confirm details before a student attends.",
  ]],
  ["Accessibility", [
    "Use the Aa button at the bottom of any page for larger text, higher contrast, or less motion. Keyboard users can press Tab at the top of a page for a skip link.",
    "If something is hard to use, tell the site administrator so it can be fixed.",
  ]],
];

export default function HelpPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-10 text-slate-700">
      <h1 className="text-3xl font-bold text-slate-900">Help</h1>
      {sections.map(([title, items]) => (
        <section key={title} className="mt-6">
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          <ul className="mt-2 list-disc space-y-2 pl-5">
            {items.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </section>
      ))}
      <p className="mt-8"><Link href="/" className="font-medium text-brand-700 underline">← Back home</Link></p>
    </main>
  );
}
