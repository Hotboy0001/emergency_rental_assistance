"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

export function PilotProviderButton({ children }: { children: ReactNode }) {
  const { pending } = useFormStatus();
  return <button className="pilot-google" type="submit" disabled={pending} aria-busy={pending}>
    {pending ? "Connecting…" : children}
  </button>;
}
