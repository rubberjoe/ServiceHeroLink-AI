"use client";

import type { ReactNode } from "react";

/** A print button for server-rendered pages. */
export function PrintButton({ className, children }: { className?: string; children: ReactNode }) {
  return <button type="button" onClick={() => window.print()} className={className}>{children}</button>;
}
