"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-bold text-slate-900">Something went wrong</h1>
      <p className="text-slate-600">That page hit a problem. You can try again, or head back home.</p>
      <div className="flex gap-3">
        <button className="btn-primary" onClick={reset}>Try again</button>
        <a className="btn-secondary" href="/">Home</a>
      </div>
    </main>
  );
}
