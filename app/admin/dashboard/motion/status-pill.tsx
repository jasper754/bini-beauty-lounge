"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Check, Clock3, X } from "lucide-react";
import { motionDuration } from "./motion-tokens";

type StatusPillProps = {
  status: string;
  className?: string;
};

function getStatusStyle(status: string) {
  const normalized = status.toUpperCase();
  if (["COMPLETED", "CONFIRMED", "PAID", "PRESENT"].includes(normalized)) {
    return "border-green-400/20 bg-green-400/10 text-green-300";
  }
  if (["ABSENT", "CANCELLED", "REJECTED", "NO_SHOW", "FAILED"].includes(normalized)) {
    return "border-red-400/20 bg-red-400/10 text-red-300";
  }
  return "border-[#c9a227]/25 bg-[#c9a227]/10 text-[#e6c568]";
}

export default function StatusPill({ status, className = "" }: StatusPillProps) {
  const reducedMotion = useReducedMotion();
  const normalized = status.toUpperCase();
  const pending = ["PENDING", "UNPAID"].includes(normalized);
  const label = status === "NO_SHOW" ? "No-show" : status.replace(/_/g, " ");
  const Icon = ["COMPLETED", "CONFIRMED", "PAID", "PRESENT", "AVAILABLE"].includes(normalized)
    ? Check
    : ["CANCELLED", "REJECTED", "NO_SHOW", "FAILED", "ABSENT", "UNAVAILABLE"].includes(normalized)
      ? X
      : Clock3;

  return (
    <AnimatePresence mode="popLayout" initial={false}>
      <motion.span
        key={status}
        role="status"
        aria-label={`Status: ${status}`}
        initial={{ opacity: 0, scale: reducedMotion ? 1 : 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: reducedMotion ? 1 : 0.96 }}
        transition={{ duration: motionDuration.micro }}
        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs ${getStatusStyle(status)} ${className}`}
      >
        <Icon size={12} aria-hidden="true" />
        {pending && (
          <motion.span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-current"
            animate={reducedMotion ? { opacity: 1 } : { opacity: [0.55, 1, 0.55] }}
            transition={{ duration: 2, repeat: reducedMotion ? 0 : Infinity, ease: "easeInOut" }}
          />
        )}
        {label}
      </motion.span>
    </AnimatePresence>
  );
}

export { StatusPill as StatusBadge };
