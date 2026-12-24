"use client";

import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { useReducedMotion } from "../hooks/useReducedMotion";

/**
 * Hero entrance: eyebrow and copy rise in, title words bounce in one by one,
 * then the CTA pops in and its arrow starts a gentle idle bob.
 * Transform/opacity only; no-op under prefers-reduced-motion.
 */
export function HeroIntro({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();

  useGSAP(
    () => {
      if (reduceMotion || !ref.current) return;
      const ctx = gsap.context(() => {
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .from("[data-hero]", { y: 24, opacity: 0, duration: 0.7, stagger: 0.12 })
          .from(
            "[data-bounce]",
            {
              y: 42,
              scale: 0.4,
              rotate: -10,
              opacity: 0,
              duration: 0.85,
              ease: "back.out(2.4)",
              stagger: 0.1,
            },
            0.1,
          )
          .from("[data-cta]", { scale: 0, duration: 0.6, ease: "back.out(2.2)" }, ">-0.15");
        gsap.to("[data-cta-icon]", {
          y: 4,
          duration: 0.6,
          yoyo: true,
          repeat: -1,
          ease: "sine.inOut",
          delay: 1.2,
        });
      }, ref);
      return () => ctx.revert();
    },
    { scope: ref, dependencies: [reduceMotion] },
  );

  return (
    <section ref={ref} className="relative overflow-hidden">
      {children}
    </section>
  );
}
