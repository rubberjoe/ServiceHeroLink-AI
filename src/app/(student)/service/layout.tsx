import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { SectionTabs } from "@/components/SectionTabs";

export const metadata: Metadata = { title: "My Service" };

// Hours, applications, shifts and certificates used to be four pages; now they're one section.
const TABS = [
  { href: "/service", label: "Hours" },
  { href: "/service/applications", label: "Applications" },
  { href: "/service/shifts", label: "Shifts" },
  { href: "/service/certificate", label: "Certificates" },
];

export default function ServiceLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <div className="print:hidden">
        <Navbar />
      </div>
      <SectionTabs title="My Service" tabs={TABS} />
      {children}
    </div>
  );
}
