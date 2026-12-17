import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function spread(fan: HTMLDivElement) {
  gsap.registerPlugin(ScrollTrigger);
  const context = gsap.context(() => {
    gsap.to(fan, {
      "--arc": "0deg",
      "--drop": "0%",
      "--spacing": "104%",
      "--depth": "0px",
      ease: "none",
      scrollTrigger: {
        trigger: fan,
        start: "top 48%",
        end: "center 38%",
        scrub: 0.35,
        invalidateOnRefresh: true,
      },
    });
  }, fan);
  return () => context.revert();
}
