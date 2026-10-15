"use client";

import { useReducedMotion, type Target, type TargetAndTransition, type Transition } from "motion/react";

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

// Reduced motion keeps only a short fade: no movement, no scale, no growing height.
const FADE: Transition = { duration: 0.12, ease: "linear" };

// Props for a motion element that animates in on mount, and back out when AnimatePresence removes it.
export function useEntrance(from: Target, to: TargetAndTransition, transition: Transition) {
  return useReducedMotion()
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: FADE }
    : { initial: from, animate: to, exit: from, transition };
}
