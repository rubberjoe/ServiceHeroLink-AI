import Link from "next/link";
import { HeartHandshake } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-xl bg-brand-600 text-white">
        <HeartHandshake className="h-7 w-7" aria-hidden="true" />
      </div>
      <h1 className="text-3xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 max-w-md text-center text-slate-600">
        That page doesn&apos;t exist or may have been moved. Head back home to find volunteer opportunities.
      </p>
      <Link href="/" className="btn-primary mt-8">
        Back to home
      </Link>
    </div>
  );
}
