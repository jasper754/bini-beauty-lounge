"use client";

import { useEffect } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check, X } from "lucide-react";
import { motionDuration, motionEase } from "../motion/motion-tokens";

type NextStepToastProps = {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  undoLabel?: string;
  onUndo?: () => void;
  onDismiss: () => void;
};

export default function NextStepToast({
  message,
  actionLabel,
  onAction,
  undoLabel,
  onUndo,
  onDismiss,
}: NextStepToastProps) {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const timer = window.setTimeout(onDismiss, 10000);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss]);

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: reducedMotion ? 0 : -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: reducedMotion ? 0 : -5 }}
      transition={{ duration: motionDuration.micro, ease: motionEase.entrance }}
      className="admin-toast fixed right-4 top-4 z-[70] flex max-w-lg items-center gap-4 border border-[#c9a227]/30 bg-[#141414] px-5 py-4 text-sm text-[#f2eee4] shadow-[0_16px_50px_rgba(0,0,0,.45)] sm:right-8 sm:top-8"
    >
      <Check size={17} className="shrink-0 text-[#e6c568]" aria-hidden="true" />
      <span className="min-w-0 flex-1">{message}</span>
      {actionLabel && onAction && (
        <button type="button" onClick={onAction} className="shrink-0 border-b border-[#e6c568]/60 pb-1 text-xs font-semibold text-[#e6c568] hover:text-[#f3df9e]">
          {actionLabel}
        </button>
      )}
      {undoLabel && onUndo && (
        <button type="button" onClick={onUndo} className="shrink-0 text-xs text-[#aaa391] underline decoration-[#aaa391]/40 underline-offset-4 hover:text-[#f2eee4]">
          {undoLabel}
        </button>
      )}
      <button type="button" onClick={onDismiss} aria-label="Dismiss notification" className="shrink-0 text-[#8f8b80] transition hover:text-[#f2eee4]">
        <X size={15} />
      </button>
      {!reducedMotion && (
        <motion.span
          aria-hidden="true"
          className="absolute bottom-0 left-0 h-px w-full origin-left bg-gradient-to-r from-[#c9a227] to-[#e6c568]"
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: 10, ease: "linear" }}
        />
      )}
    </motion.div>
  );
}
