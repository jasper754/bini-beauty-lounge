"use client";

import { useState, type FormEvent } from "react";
import { motion, useReducedMotion } from "motion/react";
import { CalendarClock, X } from "lucide-react";
import type { Appointment, Customer, Service, Staff } from "../types";
import { motionDuration, motionSpring } from "../motion/motion-tokens";

export type AppointmentInput = {
  customerId?: number;
  serviceId?: number;
  staffId?: number;
  date: string;
  time: string;
};

type AppointmentDialogProps = {
  open: boolean;
  mode: "create" | "reschedule";
  appointment?: Appointment | null;
  customers: Customer[];
  services: Service[];
  staff: Staff[];
  today: string;
  onClose: () => void;
  onSubmit: (input: AppointmentInput) => Promise<void>;
};

const availableTimes = ["09:00", "10:30", "12:00", "13:30", "15:00", "16:30"];

export default function AppointmentDialog({
  open,
  mode,
  appointment,
  customers,
  services,
  staff,
  today,
  onClose,
  onSubmit,
}: AppointmentDialogProps) {
  const reducedMotion = useReducedMotion();
  const [customerId, setCustomerId] = useState<number | "">(appointment?.customerId ?? "");
  const [serviceId, setServiceId] = useState<number | "">(appointment?.serviceId ?? "");
  const [staffId, setStaffId] = useState<number | "">(appointment?.staffId ?? "");
  const [date, setDate] = useState(appointment?.date ?? "");
  const [time, setTime] = useState(appointment?.time ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function staffUnavailableReason(member: Staff) {
    if (date === today && member.attendance !== "Present") return `Not available: ${member.attendance.toLowerCase()} today`;
    const requiredServiceIds = mode === "create"
      ? serviceId ? [Number(serviceId)] : []
      : appointment?.serviceIds?.length
        ? appointment.serviceIds
        : appointment?.serviceId ? [appointment.serviceId] : [];
    if (requiredServiceIds.length && member.serviceIds.length &&
      requiredServiceIds.some((requiredServiceId) => !member.serviceIds.includes(requiredServiceId))) {
      return "Does not offer all selected services";
    }
    if (time && (time < member.shiftStart || time >= member.shiftEnd)) return "Outside shift hours";
    return "";
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!date || !time || (mode === "create" && (!customerId || !serviceId))) {
      setError("Choose a customer, service, date, and time.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onSubmit({
        ...(mode === "create" ? { customerId: Number(customerId), serviceId: Number(serviceId) } : {}),
        ...(staffId ? { staffId: Number(staffId) } : {}),
        date,
        time,
      });
      onClose();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save this appointment.");
    } finally {
      setBusy(false);
    }
  }

  if (!open) return null;

  return (
    <motion.div
      className="fixed inset-0 z-[80] flex justify-end bg-black/60 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: motionDuration.micro }}
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="appointment-dialog-title"
        initial={{ opacity: 0, x: reducedMotion ? 0 : 20 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: reducedMotion ? 0 : 20 }}
        transition={reducedMotion ? { duration: motionDuration.micro } : motionSpring}
        className="h-full w-full max-w-lg overflow-y-auto border-l border-[#c9a227]/25 bg-[#0d0d0d] p-6 text-[#f2eee4] sm:p-8"
      >
        <header className="flex items-start justify-between border-b border-[#c9a227]/15 pb-5">
          <div className="flex gap-3">
            <CalendarClock className="mt-1 text-[#e6c568]" size={19} />
            <div>
              <p className="text-[10px] tracking-[0.18em] text-[#e6c568] uppercase">Appointment workflow</p>
              <h2 id="appointment-dialog-title" className="mt-1 font-serif text-2xl">
                {mode === "create" ? "Create appointment" : "Reschedule appointment"}
              </h2>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close appointment form"><X /></button>
        </header>
        <form onSubmit={submit} className="mt-6 space-y-4">
          {mode === "create" && (
            <>
              <label className="block text-xs text-[#d3ccba]">
                Customer
                <select value={customerId} onChange={(event) => setCustomerId(event.target.value ? Number(event.target.value) : "")} className="mt-2 min-h-11 w-full border border-[#c9a227]/25 bg-[#141414] px-3 text-sm">
                  <option value="">Choose customer</option>
                  {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
                </select>
              </label>
              <label className="block text-xs text-[#d3ccba]">
                Service
                <select value={serviceId} onChange={(event) => setServiceId(event.target.value ? Number(event.target.value) : "")} className="mt-2 min-h-11 w-full border border-[#c9a227]/25 bg-[#141414] px-3 text-sm">
                  <option value="">Choose service</option>
                  {services.filter((service) => service.isAvailable !== false).map((service) => <option key={service.id} value={service.id}>{service.name} · ₱{service.price.toLocaleString("en-PH")}</option>)}
                </select>
              </label>
            </>
          )}
          <label className="block text-xs text-[#d3ccba]">
            Staff member
            <select value={staffId} onChange={(event) => setStaffId(event.target.value ? Number(event.target.value) : "")} className="mt-2 min-h-11 w-full border border-[#c9a227]/25 bg-[#141414] px-3 text-sm">
              <option value="">Auto-assign when confirmed</option>
              {staff.filter((member) => !member.archivedAt).map((member) => {
                const unavailableReason = staffUnavailableReason(member);
                return (
                  <option key={member.id} value={member.id} disabled={Boolean(unavailableReason)}>
                    {member.name} · {unavailableReason || `${member.shiftStart}–${member.shiftEnd}`}
                  </option>
                );
              })}
            </select>
            <span className="mt-1 block text-[11px] text-[#8f8b80]">Unavailable staff are disabled with the reason. Final availability is checked when saved.</span>
          </label>
          <label className="block text-xs text-[#d3ccba]">
            Date
            <input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="mt-2 min-h-11 w-full border border-[#c9a227]/25 bg-[#141414] px-3 text-sm" />
          </label>
          <label className="block text-xs text-[#d3ccba]">
            Time
            <select value={time} onChange={(event) => setTime(event.target.value)} className="mt-2 min-h-11 w-full border border-[#c9a227]/25 bg-[#141414] px-3 text-sm">
              <option value="">Choose time</option>
              {availableTimes.map((slot) => <option key={slot}>{slot}</option>)}
            </select>
          </label>
          {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
          <button type="submit" disabled={busy} className="admin-primary-button min-h-11 w-full bg-gradient-to-r from-[#c9a227] to-[#e6c568] px-4 font-semibold text-[#171715] disabled:opacity-45">
            {busy ? "Saving…" : mode === "create" ? "Create appointment" : "Save new schedule"}
          </button>
        </form>
      </motion.aside>
    </motion.div>
  );
}
