"use client";

import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AlertTriangle, X } from "lucide-react";
import { motionDuration, motionSpring } from "../motion/motion-tokens";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  reasonRequired?: boolean;
  requiresComplimentary?: boolean;
  onCancel: () => void;
  onConfirm: (reason: string, note: string, complimentary: boolean) => void;
};

const reasons = [
  { value: "CUSTOMER_REQUEST", label: "Customer request" },
  { value: "STAFF_UNAVAILABLE", label: "Staff unavailable" },
  { value: "DUPLICATE_BOOKING", label: "Duplicate booking" },
  { value: "OTHER", label: "Other" },
];

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  destructive = false,
  reasonRequired = false,
  requiresComplimentary = false,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  const reducedMotion = useReducedMotion();
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [complimentary, setComplimentary] = useState(false);
  const [busy, setBusy] = useState(false);

  async function confirm() {
    if (reasonRequired && !reason) {
      setError("Choose a reason to continue.");
      return;
    }
    if (note.length > 300) {
      setError("Keep the note to 300 characters or fewer.");
      return;
    }
    if (requiresComplimentary && !complimentary) {
      setError("Confirm that this appointment is complimentary.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onConfirm(reason, note.trim(), complimentary);
    } finally {
      setBusy(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: motionDuration.micro }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onCancel();
          }}
        >
          <motion.section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="admin-confirm-title"
            aria-describedby="admin-confirm-message"
            initial={{ opacity: 0, scale: reducedMotion ? 1 : 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: reducedMotion ? 1 : 0.98 }}
            transition={reducedMotion ? { duration: motionDuration.micro } : motionSpring}
            className="w-full max-w-md border border-[#c9a227]/25 bg-[#141414] p-6 text-[#f2eee4] shadow-[0_24px_80px_rgba(0,0,0,.55)]"
          >
            <div className="flex items-start gap-4">
              <span className="mt-1 text-[#e6c568]"><AlertTriangle size={19} /></span>
              <div className="min-w-0 flex-1">
                <h2 id="admin-confirm-title" className="font-serif text-xl">{title}</h2>
                <p id="admin-confirm-message" className="mt-2 text-sm leading-6 text-[#aaa391]">{message}</p>
              </div>
              <button type="button" onClick={onCancel} aria-label="Close dialog" className="text-[#aaa391] transition hover:text-[#e6c568]">
                <X size={18} />
              </button>
            </div>
            {reasonRequired && (
              <div className="mt-5 space-y-3">
                <label className="block text-xs font-medium text-[#d3ccba]">
                  Reason
                  <select value={reason} onChange={(event) => setReason(event.target.value)} className="mt-2 min-h-11 w-full border border-[#c9a227]/25 bg-[#0d0d0d] px-3 text-sm text-[#f2eee4]">
                    <option value="">Select a reason</option>
                    {reasons.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                  </select>
                </label>
                <label className="block text-xs font-medium text-[#d3ccba]">
                  Optional note
                  <textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={300} rows={2} className="mt-2 w-full resize-y border border-[#c9a227]/25 bg-[#0d0d0d] p-3 text-sm text-[#f2eee4]" />
                </label>
              </div>
            )}
            {requiresComplimentary && (
              <label className="mt-5 flex items-center gap-2 text-sm text-[#d3ccba]">
                <input type="checkbox" checked={complimentary} onChange={(event) => setComplimentary(event.target.checked)} />
                Confirm this is a complimentary service
              </label>
            )}
            {error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
            <div className="mt-6 flex justify-end gap-3">
              <button type="button" onClick={onCancel} disabled={busy} className="min-h-10 px-4 text-sm text-[#aaa391] transition hover:text-[#f2eee4] disabled:opacity-40">
                Keep current state
              </button>
              <button
                type="button"
                onClick={() => void confirm()}
                disabled={busy}
                className={`min-h-10 px-4 text-sm font-semibold transition active:scale-[0.97] ${
                  destructive
                    ? "bg-red-900/70 text-red-100 hover:bg-red-800"
                    : "bg-gradient-to-r from-[#c9a227] to-[#e6c568] text-[#171715] hover:brightness-105"
                } disabled:cursor-not-allowed disabled:opacity-50`}
              >
                {busy ? "Working…" : confirmLabel}
              </button>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
