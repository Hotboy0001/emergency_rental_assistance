"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { isPublicChatPath, type TawkSettings } from "@/lib/support-chat";

declare global {
  interface Window {
    Tawk_API?: {
      onLoad?: () => void;
      showWidget?: () => void;
      hideWidget?: () => void;
    };
    Tawk_LoadStart?: Date;
  }
}

const scriptId = "housingbridge-tawk";

export function CustomerSupport({ settings }: { settings: TawkSettings | null }) {
  const pathname = usePathname();
  const allowed = isPublicChatPath(pathname);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!allowed) {
      // Next navigation retains third-party scripts. Start a fresh document
      // before the visitor continues into an account or application flow.
      if (document.getElementById(scriptId)) window.location.reload();
      return;
    }
    if (!settings) {
      return;
    }
    if (document.getElementById(scriptId)) {
      window.Tawk_API?.showWidget?.();
      return;
    }
    const api = window.Tawk_API ?? {};
    window.Tawk_API = api;
    const previousOnLoad = api.onLoad;
    api.onLoad = () => {
      previousOnLoad?.();
      setReady(true);
      if (!isPublicChatPath(window.location.pathname)) api.hideWidget?.();
    };
    window.Tawk_LoadStart = new Date();
    const script = document.createElement("script");
    script.id = scriptId;
    script.async = true;
    script.src = `https://embed.tawk.to/${settings.propertyId}/${settings.widgetId}`;
    script.charset = "UTF-8";
    script.crossOrigin = "anonymous";
    document.head.appendChild(script);
  }, [allowed, settings]);

  if (!allowed || (settings && ready)) return null;
  return (
    <Link className="customer-support-fallback" href="/contact#housingbridge-support">
      <MessageCircle size={20} aria-hidden /> <span>Customer support</span>
    </Link>
  );
}
