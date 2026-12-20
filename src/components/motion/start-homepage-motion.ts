import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";

gsap.registerPlugin(ScrollTrigger);

export function startHomepageMotion(root: HTMLDivElement) {
  const hero = root.querySelector(".housing-hero-art");
  if (!hero) return;

  const lenis = new Lenis({
    anchors: false,
    prevent: (element) => Boolean(element.closest("form, [data-lenis-prevent]")),
  });
  const update = (seconds: number) => lenis.raf(seconds * 1000);
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add(update);
  root.dataset.homeMotion = "active";

  const animations = gsap.context(() => {
    gsap.to(hero, {
      y: 8,
      ease: "none",
      scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true },
    });
  }, root);

  return () => {
    animations.revert();
    gsap.ticker.remove(update);
    lenis.off("scroll", ScrollTrigger.update);
    lenis.destroy();
    delete root.dataset.homeMotion;
  };
}
