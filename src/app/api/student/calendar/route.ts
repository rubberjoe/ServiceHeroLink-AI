import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// .ics file of the student's upcoming shifts and their own plans, importable into Google/Apple/Outlook calendars.
export async function GET() {
  const session = await getServerSession(authOptions);
  const studentId = session?.user?.studentProfileId;
  if (!studentId) return new Response("Students only", { status: 401 });
  const rows = await prisma.shiftAssignment.findMany({
    where: { studentId, status: { in: ["ASSIGNED", "CONFIRMED"] }, shift: { date: { gte: new Date(Date.now() - 86400000) } } },
    include: { shift: { include: { opportunity: { include: { organization: { select: { name: true } } } } } } },
  });
  const stamp = (d: Date, t: string) => d.toISOString().slice(0, 10).replace(/-/g, "") + "T" + t.replace(":", "") + "00";
  const ev = rows.map((r) =>
    ["BEGIN:VEVENT", `UID:${r.id}@volunteermatch`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`,
     `DTSTART:${stamp(r.shift.date, r.shift.startTime)}`, `DTEND:${stamp(r.shift.date, r.shift.endTime)}`,
     `SUMMARY:Volunteer: ${r.shift.opportunity.title}`, `LOCATION:${r.shift.opportunity.organization.name}`, "END:VEVENT"].join("\r\n"));
  // The student's own plans (from flyers they found) that have a date and times
  const plans = await prisma.personalPlan.findMany({
    where: { studentId, status: "PLANNED", date: { gte: new Date(Date.now() - 86400000) }, startTime: { not: null }, endTime: { not: null } },
  });
  const esc = (t: string) => t.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, " ");
  for (const p of plans) {
    ev.push(
      ["BEGIN:VEVENT", `UID:plan-${p.id}@volunteermatch`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`,
       `DTSTART:${stamp(p.date!, p.startTime!)}`, `DTEND:${stamp(p.date!, p.endTime!)}`,
       `SUMMARY:Volunteer: ${esc(p.title)}`, `LOCATION:${esc([p.organizationName, p.address, p.city].filter(Boolean).join(", "))}`, "END:VEVENT"].join("\r\n"));
  }
  const body = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ServiceHeroLink//EN", ...ev, "END:VCALENDAR"].join("\r\n");
  return new Response(body, { headers: { "Content-Type": "text/calendar", "Content-Disposition": 'attachment; filename="volunteer-shifts.ics"' } });
}
