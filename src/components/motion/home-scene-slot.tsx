"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { desktopMotionQuery } from "./homepage-motion";

const HomeScene = dynamic(() => import("./home-scene"), { ssr: false });

class SceneFallback extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function HomeSceneSlot({ children }: { children: ReactNode }) {
  const slot = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!slot.current || !window.IntersectionObserver || !window.WebGL2RenderingContext) return;
    const media = window.matchMedia(desktopMotionQuery);
    const observer = new IntersectionObserver(([entry]) => {
      setVisible(media.matches && entry.isIntersecting);
    }, { rootMargin: "100px" });

    function sync() {
      observer.disconnect();
      if (media.matches && slot.current) observer.observe(slot.current);
      else setVisible(false);
    }

    sync();
    media.addEventListener("change", sync);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", sync);
    };
  }, []);

  return (
    <div ref={slot} className="home-scene-slot" aria-hidden="true">
      {children}
      {visible && <SceneFallback><HomeScene slot={slot} /></SceneFallback>}
    </div>
  );
}
