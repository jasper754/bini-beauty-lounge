"use client";

import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { motionDuration, motionEase, motionStagger } from "./motion-tokens";

type ListItemRevealProps = {
  children: ReactNode;
  index: number;
  className?: string;
  highlight?: boolean;
};

export default function ListItemReveal({
  children,
  index,
  className = "",
  highlight = false,
}: ListItemRevealProps) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={{ opacity: 0, y: reducedMotion ? 0 : highlight ? -10 : 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: motionDuration.standard,
        delay: Math.min(index, 4) * motionStagger,
        ease: motionEase.entrance,
      }}
      className={`${className}${highlight ? " admin-payment-new" : ""}`}
    >
      {children}
    </motion.div>
  );
}

type SkeletonShimmerProps = {
  className?: string;
};

export function SkeletonShimmer({ className = "" }: SkeletonShimmerProps) {
  return (
    <div
      aria-hidden="true"
      className={`admin-skeleton relative overflow-hidden bg-[#c9a227]/[0.06] ${className}`}
    />
  );
}
