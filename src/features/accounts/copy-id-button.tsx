"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

/** Copies a synthetic identifier to the clipboard with a status confirmation fallback. */
export function CopyIdButton({
  value,
  label = "Copy ID",
}: {
  value: string;
  label?: string;
}) {
  const [status, setStatus] = useState<"idle" | "copied" | "unavailable">("idle");

  async function handleCopy() {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        setStatus("copied");
        return;
      }
      setStatus("unavailable");
    } catch {
      setStatus("unavailable");
    }
  }

  return (
    <span className="copy-id-wrap">
      <button type="button" className="button secondary compact" onClick={handleCopy}>
        {status === "copied" ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
        {status === "copied" ? "Copied ID" : label}
      </button>
      {status === "unavailable" && (
        <small className="field-hint" role="status">
          Select and copy the ID text manually in this browser.
        </small>
      )}
    </span>
  );
}
