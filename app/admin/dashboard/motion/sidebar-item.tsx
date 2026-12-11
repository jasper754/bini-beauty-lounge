"use client";

import type { LucideIcon } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { motionDuration, motionEase, motionSpring, motionStagger } from "./motion-tokens";

type SidebarItemProps = {
  name: string;
  icon: LucideIcon;
  active: boolean;
  index: number;
  layoutId: string;
  badge?: number;
  onSelect: (name: string) => void;
};

export default function SidebarItem({
  name,
  icon: Icon,
  active,
  index,
  layoutId,
  badge = 0,
  onSelect,
}: SidebarItemProps) {
  const reducedMotion = useReducedMotion();

  return (
    <motion.button
      type="button"
      onClick={() => onSelect(name)}
      aria-current={active ? "page" : undefined}
      className={`group relative isolate flex w-full items-center gap-3 border-l-2 px-4 py-3 text-left text-sm font-semibold transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e6c568] ${
        active
          ? "border-[#c9a227] text-[#e6c568]"
          : "border-transparent text-[#9b9686] hover:border-[#c9a227]/40 hover:text-[#f2eee4]"
      }`}
      initial={{ opacity: 0, x: reducedMotion ? 0 : -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{
        duration: motionDuration.micro,
        delay: Math.min(index, 5) * motionStagger,
        ease: motionEase.entrance,
      }}
      whileHover={reducedMotion ? undefined : "hover"}
      whileTap={reducedMotion ? undefined : { scale: 0.98 }}
    >
      {active && (
        <motion.span
          aria-hidden="true"
          layoutId={layoutId}
          transition={reducedMotion ? { duration: 0 } : motionSpring}
          className="absolute inset-0 -z-10 bg-[#c9a227]/[0.08]"
        />
      )}
      <motion.span
        aria-hidden="true"
        className="relative"
        variants={{ hover: { x: reducedMotion ? 0 : 2, rotate: reducedMotion ? 0 : 6 } }}
        transition={{ duration: motionDuration.micro, ease: motionEase.entrance }}
      >
        <Icon size={19} />
      </motion.span>
      <motion.span
        variants={{ hover: { x: reducedMotion ? 0 : 4 } }}
        transition={{ duration: motionDuration.micro, ease: motionEase.entrance }}
      >
        {name}
      </motion.span>
      {badge > 0 && (
        <span aria-label={`${badge} need attention`} className="ml-auto min-w-5 rounded-full border border-[#c9a227]/25 bg-[#c9a227]/10 px-1.5 py-0.5 text-center text-[10px] leading-4 text-[#e6c568]">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </motion.button>
  );
}
