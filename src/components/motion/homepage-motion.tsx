"use client";

import { useEffect, useRef, type ReactNode } from "react";

export const desktopMotionQuery = "(min-width: 1024px) and (pointer: fine) and (prefers-reduced-motion: no-preference)";

export function HomepageMotion({ children }: { children: ReactNode }) {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = container.current;
    if (!root) return;
    const media = window.matchMedia(desktopMotionQuery);
    let stop: (() => void) | undefined;
    let timer: number | undefined;
    let revision = 0;

    function sync() {
      const current = ++revision;
      window.clearTimeout(timer);
      stop?.();
      stop = undefined;
      if (!media.matches) return;
      timer = window.setTimeout(() => {
        void import("./start-homepage-motion").then(({ startHomepageMotion }) => {
          if (root && revision === current) stop = startHomepageMotion(root);
        }).catch(() => {
          // Native scrolling and CSS parallax remain available.
        });
      }, 240);
    }

    sync();
    media.addEventListener("change", sync);
    return () => {
      revision++;
      window.clearTimeout(timer);
      stop?.();
      media.removeEventListener("change", sync);
    };
  }, []);

  return <div ref={container} className="housing-public">{children}</div>;
}
