"use client";

import { motion, useReducedMotion } from "motion/react";
import { Mail, Phone, UserRound, X } from "lucide-react";
import type { Appointment, Customer, Payment } from "../types";
import StatusPill from "../motion/status-pill";
import { motionDuration, motionSpring } from "../motion/motion-tokens";

type CustomerProfileProps = {
  customer: Customer | null;
  appointments: Appointment[];
  payments: Payment[];
  open: boolean;
  onClose: () => void;
  onOpenAppointment: (appointmentId: number) => void;
};

export default function CustomerProfile({
  customer,
  appointments,
  payments,
  open,
  onClose,
  onOpenAppointment,
}: CustomerProfileProps) {
  const reducedMotion = useReducedMotion();
  if (!open || !customer) return null;
  const history = appointments.filter((item) => item.customerId === customer.id);
  const spent = payments
    .filter((payment) => payment.customerId === customer.id && payment.status === "PAID")
    .reduce((sum, payment) => sum + payment.amount, 0);

  return (
    <motion.div
      className="fixed inset-0 z-[75] flex justify-end bg-black/60 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: motionDuration.micro }}
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="customer-profile-title"
        initial={{ opacity: 0, x: reducedMotion ? 0 : 18 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: reducedMotion ? 0 : 18 }}
        transition={reducedMotion ? { duration: motionDuration.micro } : motionSpring}
        className="h-full w-full max-w-lg overflow-y-auto border-l border-[#c9a227]/25 bg-[#0d0d0d] p-6 text-[#f2eee4] sm:p-8"
      >
        <header className="flex items-start justify-between border-b border-[#c9a227]/15 pb-5">
          <div className="flex gap-3">
            <UserRound className="mt-1 text-[#e6c568]" />
            <div>
              <p className="text-[10px] tracking-[0.18em] text-[#e6c568] uppercase">Customer profile</p>
              <h2 id="customer-profile-title" className="mt-1 font-serif text-2xl">{customer.name}</h2>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close customer profile"><X /></button>
        </header>
        <div className="mt-5 space-y-3 text-sm text-[#d3ccba]">
          <p className="flex items-center gap-2"><Phone size={15} className="text-[#e6c568]" />{customer.phone || "No phone on file"}</p>
          <p className="flex items-center gap-2"><Mail size={15} className="text-[#e6c568]" />{customer.email || "No email on file"}</p>
          <p className="border border-[#c9a227]/15 bg-[#141414] p-4">Total spent <strong className="float-right text-[#e6c568]">₱{spent.toLocaleString("en-PH")}</strong></p>
        </div>
        <section className="mt-7">
          <h3 className="font-serif text-lg">Appointment history</h3>
          {history.length ? (
            <ul className="mt-3 divide-y divide-[#c9a227]/10">
              {history.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 py-3">
                  <button type="button" onClick={() => onOpenAppointment(item.id)} className="text-left">
                    <span className="block text-sm text-[#f2eee4]">{item.service} · {item.date} {item.time}</span>
                    <span className="mt-1 block text-xs text-[#8f8b80]">{item.reservationId}</span>
                  </button>
                  <StatusPill status={item.status} />
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-[#8f8b80]">No appointment history.</p>}
        </section>
      </motion.aside>
    </motion.div>
  );
}
