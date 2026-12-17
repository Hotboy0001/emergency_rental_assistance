"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

/** Copies a synthetic identifier to the clipboard with execCommand and manual-select fallbacks. */
export function CopyIdButton({
  value,
  label = "Copy ID",
}: {
  value: string;
  label?: string;
}) {
  const [status, setStatus] = useState<"idle" | "copied" | "unavailable">("idle");
  const fallbackInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (status === "unavailable") {
      fallbackInputRef.current?.focus();
      fallbackInputRef.current?.select();
    }
  }, [status]);

  function tryLegacyCopy(): boolean {
    if (typeof document === "undefined") return false;
    const helper = document.createElement("textarea");
    helper.value = value;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.left = "-9999px";
    document.body.appendChild(helper);
    helper.select();
    helper.setSelectionRange(0, value.length);
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    } finally {
      document.body.removeChild(helper);
    }
    return ok;
  }

  async function handleCopy() {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        setStatus("copied");
        return;
      }
    } catch {
      // Fall through to legacy execCommand / manual selection fallback.
    }

    if (tryLegacyCopy()) {
      setStatus("copied");
      return;
    }

    setStatus("unavailable");
  }

  return (
    <div className="copy-id-wrap">
      <button type="button" className="button secondary compact" onClick={handleCopy}>
        {status === "copied" ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />}
        {status === "copied" ? "Copied ID" : label}
      </button>
      {status === "copied" && (
        <small className="field-hint" role="status">
          Landlord account ID copied to clipboard.
        </small>
      )}
      {status === "unavailable" && (
        <div className="copy-id-fallback" role="status">
          <input
            ref={fallbackInputRef}
            type="text"
            readOnly
            value={value}
            aria-label="Selected landlord account ID for manual copy"
            onFocus={(event) => event.currentTarget.select()}
            onClick={(event) => event.currentTarget.select()}
          />
          <small className="field-hint">
            Automatic clipboard copy is unavailable here. Copy the selected account ID above manually.
          </small>
        </div>
      )}
    </div>
  );
}
