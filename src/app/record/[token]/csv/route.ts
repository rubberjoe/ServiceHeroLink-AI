import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { completedShifts } from "@/lib/impact";

export const dynamic = "force-dynamic";

const cell = (v: string | number) => {
  const s = String(v);
  // Quote, and defuse spreadsheet formulas in names typed by users
  return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`;
};

// Spreadsheet export of the shared record (same access rule as the page: whoever holds the link).
export async function GET(_: Request, { params }: { params: { token: string } }) {
  const p = await prisma.studentProfile.findUnique({ where: { recordToken: params.token }, select: { id: true, user: { select: { name: true, status: true } } } });
  if (!p || p.user.status !== "ACTIVE") return NextResponse.json({ error: "Not found" }, { status: 404 });
  const rows = await completedShifts(p.id);
  const lines = [
    ["Volunteer", "Date", "Organization", "Opportunity", "Shift", "Verified hours"].map(cell).join(","),
    ...rows.map((r) => [p.user.name, r.date.toISOString().slice(0, 10), r.organization, r.opportunity, r.shift, r.hours].map(cell).join(",")),
  ];
  const file = `${p.user.name.replace(/[^\w]+/g, "-")}-volunteer-hours.csv`;
  return new NextResponse(lines.join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${file}"`, "Cache-Control": "no-store" },
  });
}
