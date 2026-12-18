import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import s from "./footer.module.css";

export function animateFooter(footer: HTMLElement) {
  gsap.registerPlugin(ScrollTrigger);
  const motion = gsap.matchMedia();
  motion.add("(prefers-reduced-motion: no-preference)", () => {
    const envelope = footer.querySelector("[data-footer-envelope]");
    const letter = envelope?.querySelector("[data-footer-letter]");
    const word = footer.querySelector("." + s.word);
    if (!word || !envelope || !letter) return;
    const arrival = gsap.timeline({
      defaults: { ease: "power3.out" },
      scrollTrigger: { trigger: envelope, start: "top 82%", once: true },
    });
    arrival.from(envelope, { y: 22, rotation: -5, duration: 0.9 }, 0);
    arrival.from(letter, { yPercent: 11, rotation: -5, duration: 0.85 }, 0.12);
    gsap.from(word.children, {
      yPercent: 18,
      rotation: 3,
      stagger: 0.055,
      duration: 0.68,
      ease: "power3.out",
      scrollTrigger: { trigger: word, start: "top 96%", once: true },
    });
  });
  return () => motion.revert();
}
