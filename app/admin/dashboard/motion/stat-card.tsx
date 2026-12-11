"use client";

import type { CSSProperties, PointerEvent, ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { motionDuration, motionEase, motionStagger } from "./motion-tokens";

type StatCardProps = {
  index: number;
  label: string;
  value: ReactNode;
  icon: ReactNode;
  onClick: () => void;
};

export default function StatCard({ index, label, value, icon, onClick }: StatCardProps) {
  const reducedMotion = useReducedMotion();

  function trackPointer(event: PointerEvent<HTMLElement>) {
    if (event.pointerType === "touch") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--spot-x", `${event.clientX - bounds.left}px`);
    event.currentTarget.style.setProperty("--spot-y", `${event.clientY - bounds.top}px`);
  }

  return (
    <motion.button
      type="button"
      onClick={onClick}
      className="admin-stat-card relative isolate block w-full overflow-hidden border border-[#c9a227]/20 bg-[#141414] p-5 text-left shadow-[0_18px_45px_rgba(0,0,0,.18)] focus-visible:outline-2 focus-visible:outline-[#e6c568] sm:p-6"
      initial={{ opacity: 0, y: reducedMotion ? 0 : 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: motionDuration.standard,
        delay: index * motionStagger,
        ease: motionEase.entrance,
      }}
      whileHover={reducedMotion ? undefined : { y: -4 }}
      whileTap={reducedMotion ? undefined : { scale: 0.99 }}
      onPointerMove={trackPointer}
      style={{ "--spot-x": "50%", "--spot-y": "50%" } as CSSProperties}
    >
      <div className="admin-stat-icon relative mb-4 flex h-11 w-11 items-center justify-center border border-[#c9a227]/30 bg-[#c9a227]/10 text-[#e6c568]">
        <motion.span
          aria-hidden="true"
          className="admin-stat-icon-glow absolute inset-0"
          animate={reducedMotion ? { opacity: 0.4 } : { opacity: [0.4, 0.8, 0.4] }}
          transition={{ duration: 4, repeat: reducedMotion ? 0 : Infinity, ease: "easeInOut" }}
        />
        <span className="relative">{icon}</span>
      </div>
      <p className="text-[11px] font-semibold tracking-[0.12em] text-[#aaa391] uppercase">
        {label}
      </p>
      <h3 className="mt-2 break-words font-serif text-2xl font-normal text-[#f2eee4] sm:text-3xl">
        {value}
      </h3>
    </motion.button>
  );
}
