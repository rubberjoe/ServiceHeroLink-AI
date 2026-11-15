import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { aiEnabled } from "@/lib/ai";
import { Navbar } from "@/components/Navbar";
import { HeroChat } from "@/components/HeroChat";

export const dynamic = "force-dynamic";

export default async function HeroPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user) redirect("/login");
  if (!session.user.studentProfileId) redirect("/dashboard");
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <Suspense fallback={null}>
        <HeroChat aiOn={aiEnabled()} firstName={session.user.name?.split(" ")[0] ?? ""} />
      </Suspense>
    </div>
  );
}
