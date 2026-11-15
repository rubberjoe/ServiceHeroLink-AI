import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Roster for one shift. Add &format=csv to download it.
export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  const organizationId = session?.user?.organizationId;
  if (!organizationId) return Response.json({ error: "Organizations only" }, { status: 401 });
  const url = new URL(req.url);
  const shiftId = url.searchParams.get("shiftId");
  if (!shiftId) return Response.json({ error: "Missing shift" }, { status: 400 });

  const rows = await prisma.shiftAssignment.findMany({
    where: { shiftId, status: { not: "CANCELLED" }, shift: { opportunity: { organizationId } } },
    include: { student: { select: { user: { select: { name: true, email: true } } } }, role: { select: { name: true } } },
  });
  const label = (s: string) => (s === "CHECKED_IN" ? "Checked in" : s === "COMPLETED" ? "Done" : "Not arrived");
  const items = rows.map((r) => ({ name: r.student.user.name || "", email: r.student.user.email, role: r.role.name, status: label(r.status) }));

  if (url.searchParams.get("format") === "csv") {
    const q = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const csv = ["Name,Email,Role,Status", ...items.map((i) => [i.name, i.email, i.role, i.status].map(q).join(","))].join("\n");
    return new Response(csv, { headers: { "Content-Type": "text/csv", "Content-Disposition": 'attachment; filename="roster.csv"' } });
  }
  return Response.json({ items });
}
