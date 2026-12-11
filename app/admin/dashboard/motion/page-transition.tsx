"use client";

import type { ReactNode } from "react";
import { useEffect } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { fadeUpVariants, motionDuration, motionEase } from "./motion-tokens";

type PageTransitionProps = {
  pageKey: string;
  children: ReactNode;
};

export function PageTransition({ pageKey, children }: PageTransitionProps) {
  const reducedMotion = useReducedMotion();
  const variants = fadeUpVariants(Boolean(reducedMotion));

  return (
    <div className="relative">
      <AnimatePresence mode="sync" initial={false}>
        <motion.span
          key={`progress-${pageKey}`}
          aria-hidden="true"
          className="absolute -top-2 left-0 z-10 h-px w-full origin-left bg-gradient-to-r from-[#c9a227] to-[#e6c568]"
          initial={{ scaleX: reducedMotion ? 1 : 0, opacity: 0.8 }}
          animate={{ scaleX: 1, opacity: 0 }}
          transition={{ duration: motionDuration.standard, ease: motionEase.entrance }}
        />
        <motion.div
          key={pageKey}
          variants={variants}
          initial="hidden"
          animate="visible"
          exit="exit"
          className="min-h-[320px] md:min-h-[500px]"
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

type FeedbackToastProps = {
  message: string;
  onDismiss: () => void;
};

export function FeedbackToast({ message, onDismiss }: FeedbackToastProps) {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const timer = window.setTimeout(onDismiss, motionDuration.toast * 1000);
    return () => window.clearTimeout(timer);
  }, [message, onDismiss]);

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: reducedMotion ? 0 : -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: reducedMotion ? 0 : -6 }}
      transition={{ duration: motionDuration.micro, ease: motionEase.entrance }}
      className="admin-toast fixed right-4 top-4 z-[70] max-w-sm overflow-hidden border border-[#c9a227]/30 bg-[#141414] px-5 py-4 text-sm text-[#f2eee4] shadow-[0_16px_50px_rgba(0,0,0,.45)] sm:right-8 sm:top-8"
    >
      {message}
      {!reducedMotion && (
        <motion.span
          aria-hidden="true"
          className="absolute bottom-0 left-0 h-px w-full origin-left bg-gradient-to-r from-[#c9a227] to-[#e6c568]"
          initial={{ scaleX: 1 }}
          animate={{ scaleX: 0 }}
          transition={{ duration: motionDuration.toast, ease: "linear" }}
        />
      )}
    </motion.div>
  );
}
