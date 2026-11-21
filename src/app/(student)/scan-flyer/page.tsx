import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { aiEnabled } from "@/lib/ai";
import { Navbar } from "@/components/Navbar";
import { AiBadge } from "@/components/AiBadge";
import { ScanFlyer } from "./ScanFlyer";

export const dynamic = "force-dynamic";

export default async function ScanFlyerPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  if (!session.user.studentProfileId) redirect("/dashboard");

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <AiBadge label="AI vision" className="mb-2" />
        <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Found a flyer?</h1>
        <p className="mt-1 text-slate-600">
          Scan a volunteer flyer you saw at school, a store or a library. We&apos;ll check whether it&apos;s already on
          ServiceHeroLink. If it isn&apos;t, you can save it as your own plan. Only you will see it.
        </p>
        <ScanFlyer aiOn={aiEnabled()} />
      </main>
    </div>
  );
}
