import type { Transition, Variants } from "motion/react";

export const motionDuration = {
  micro: 0.18,
  standard: 0.32,
  emphasis: 0.6,
  ambient: 8,
  shimmer: 1.6,
  toast: 4,
} as const;

export const motionEase = {
  entrance: [0.22, 1, 0.36, 1] as const,
  exit: [0.4, 0, 1, 1] as const,
  count: "easeOut" as const,
};

export const motionSpring: Transition = {
  type: "spring",
  stiffness: 260,
  damping: 26,
};

export const motionStagger = 0.06;

export function fadeUpVariants(reduced: boolean): Variants {
  return {
    hidden: { opacity: 0, y: reduced ? 0 : 12 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: motionDuration.standard,
        ease: motionEase.entrance,
      },
    },
    exit: {
      opacity: 0,
      y: reduced ? 0 : -6,
      transition: {
        duration: motionDuration.micro,
        ease: motionEase.exit,
      },
    },
  };
}
