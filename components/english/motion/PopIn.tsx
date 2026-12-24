"use client";

import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import { useReducedMotion } from "../hooks/useReducedMotion";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

type PopInProps = {
  children: React.ReactNode;
  className?: string;
  /** Stagger offset in seconds, e.g. (index % columns) * 0.08. */
  delay?: number;
};

/**
 * Playful pop-in: the block springs up from a slightly smaller, tilted state
 * with an overshoot ease, played once when it scrolls into view. Transform and
 * opacity only. Disabled under prefers-reduced-motion; the markup stays
 * visible without JS.
 */
export function PopIn({ children, className, delay = 0 }: PopInProps) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();

  useGSAP(
    () => {
      if (reduceMotion || !ref.current) return;
      gsap.from(ref.current, {
        y: 36,
        scale: 0.86,
        rotate: -2,
        opacity: 0,
        duration: 0.75,
        delay,
        ease: "back.out(1.8)",
        scrollTrigger: {
          trigger: ref.current,
          start: "top 88%",
          once: true,
        },
      });
    },
    { scope: ref, dependencies: [reduceMotion, delay] },
  );

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
