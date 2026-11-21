import { Navbar } from "@/components/Navbar";
import { SectionTabs } from "@/components/SectionTabs";

// Shifts, check-in codes, the day-of roster, repeat shifts and thank-you notes: one section.
const TABS = [
  { href: "/org-dashboard/schedule", label: "Shifts" },
  { href: "/org-dashboard/schedule/checkin", label: "Check-in codes" },
  { href: "/org-dashboard/schedule/dayof", label: "Day-of roster" },
  { href: "/org-dashboard/schedule/repeat", label: "Repeat shifts" },
  { href: "/org-dashboard/schedule/thanks", label: "AI thank-you notes", ai: true },
];

export default function ScheduleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <div className="print:hidden">
        <Navbar />
      </div>
      <SectionTabs title="Schedule" tabs={TABS} width="max-w-7xl" />
      {children}
    </div>
  );
}
