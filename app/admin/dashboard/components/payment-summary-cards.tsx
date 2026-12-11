"use client";

import { motion, useReducedMotion } from "motion/react";
import { CheckCircle, Clock3, TrendingUp } from "lucide-react";
import AnimatedNumber from "../motion/animated-number";
import { motionDuration, motionEase, motionStagger } from "../motion/motion-tokens";

type PaymentSummaryCardsProps = {
  collected: number;
  pending: number;
  todaySales: number;
  onSelect: (status?: string, todayOnly?: boolean) => void;
};

export default function PaymentSummaryCards({
  collected,
  pending,
  todaySales,
  onSelect,
}: PaymentSummaryCardsProps) {
  const reducedMotion = useReducedMotion();
  const summaries = [
    { label: "Total Collected", value: collected, icon: CheckCircle, status: "PAID" },
    { label: "Pending", value: pending, icon: Clock3, status: "OUTSTANDING" },
    { label: "Today's Sales", value: todaySales, icon: TrendingUp, status: "PAID", todayOnly: true },
  ];

  return (
    <div className="mb-6 grid gap-4 sm:grid-cols-3">
      {summaries.map((item, index) => (
        <motion.button
          key={item.label}
          type="button"
          onClick={() => onSelect(item.status, item.todayOnly)}
          initial={{ opacity: 0, y: reducedMotion ? 0 : 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: motionDuration.standard,
            delay: index * motionStagger,
            ease: motionEase.entrance,
          }}
          whileHover={reducedMotion ? undefined : { y: -2 }}
          whileTap={reducedMotion ? undefined : { scale: 0.99 }}
          className="flex items-center gap-4 border border-[#c9a227]/20 bg-[#141414] p-5 text-left transition-colors hover:border-[#c9a227]/50 focus-visible:outline-2 focus-visible:outline-[#e6c568]"
        >
          <span className="flex h-10 w-10 items-center justify-center border border-[#c9a227]/25 bg-[#c9a227]/[0.08] text-[#e6c568]">
            <item.icon size={18} />
          </span>
          <span>
            <span className="block text-[10px] font-semibold tracking-[0.15em] text-[#aaa391] uppercase">{item.label}</span>
            <span className="mt-1 block font-serif text-2xl text-[#f2eee4]">
              <AnimatedNumber value={item.value} prefix="₱" />
            </span>
          </span>
        </motion.button>
      ))}
    </div>
  );
}
