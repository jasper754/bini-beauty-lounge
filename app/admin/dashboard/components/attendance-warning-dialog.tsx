"use client";

import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { CalendarClock, UserRound, X } from "lucide-react";
import type { Staff } from "../types";
import { motionDuration, motionSpring } from "../motion/motion-tokens";

export type AffectedAppointment = {
  id: number;
  customer: string;
  service: string;
  serviceId: number | null;
  serviceIds?: number[];
  date: string;
  time: string;
  status: string;
};

type AttendanceWarningDialogProps = {
  open: boolean;
  staffMember: Staff | null;
  appointments: AffectedAppointment[];
  staff: Staff[];
  today: string;
  busy?: boolean;
  onCancel: () => void;
  onConfirmAbsent: () => Promise<void>;
  onReassign: (appointmentId: number, staffId: number) => Promise<void>;
  onReschedule: (appointmentId: number, date: string, time: string) => Promise<void>;
};

export default function AttendanceWarningDialog({
  open,
  staffMember,
  appointments,
  staff,
  today,
  busy = false,
  onCancel,
  onConfirmAbsent,
  onReassign,
  onReschedule,
}: AttendanceWarningDialogProps) {
  const reducedMotion = useReducedMotion();
  const [selectedStaff, setSelectedStaff] = useState<Record<number, number | "">>({});
  const [schedules, setSchedules] = useState<Record<number, { date: string; time: string }>>({});
  const [resolved, setResolved] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [savingAbsent, setSavingAbsent] = useState(false);

  async function reassign(appointmentId: number) {
    const newStaffId = selectedStaff[appointmentId];
    if (!newStaffId) {
      setError("Choose an available staff member first.");
      return;
    }
    setError("");
    try {
      await onReassign(appointmentId, newStaffId);
      setResolved((current) => [...new Set([...current, appointmentId])]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not reassign the appointment.");
    }
  }

  async function reschedule(appointmentId: number) {
    const schedule = schedules[appointmentId];
    if (!schedule?.date || !schedule.time) {
      setError("Choose a new date and time.");
      return;
    }
    setError("");
    try {
      await onReschedule(appointmentId, schedule.date, schedule.time);
      setResolved((current) => [...new Set([...current, appointmentId])]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not reschedule the appointment.");
    }
  }

  async function confirmAbsent() {
    if (unresolved.length) return;
    setSavingAbsent(true);
    setError("");
    try {
      await onConfirmAbsent();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update attendance.");
    } finally {
      setSavingAbsent(false);
    }
  }

  if (!open || !staffMember) return null;

  const unresolved = appointments.filter((appointment) => !resolved.includes(appointment.id));

  return (
    <motion.div
      className="fixed inset-0 z-[85] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: motionDuration.micro }}
    >
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-labelledby="attendance-warning-title"
        initial={{ opacity: 0, scale: reducedMotion ? 1 : 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: reducedMotion ? 1 : 0.98 }}
        transition={reducedMotion ? { duration: motionDuration.micro } : motionSpring}
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto border border-amber-400/25 bg-[#141414] p-5 text-[#f2eee4] shadow-2xl sm:p-7"
      >
        <header className="flex items-start justify-between gap-4">
          <div className="flex gap-3">
            <CalendarClock className="mt-1 shrink-0 text-amber-300" size={20} />
            <div>
              <p className="text-[10px] font-semibold tracking-[0.18em] text-amber-300 uppercase">Schedule conflict</p>
              <h2 id="attendance-warning-title" className="mt-1 font-serif text-2xl">Upcoming appointments need coverage</h2>
              <p className="mt-2 text-sm text-[#aaa391]">
                Resolve each appointment assigned to {staffMember.name} before marking them absent.
              </p>
            </div>
          </div>
          <button type="button" onClick={onCancel} aria-label="Close attendance warning" className="text-[#aaa391] hover:text-[#e6c568]"><X /></button>
        </header>

        <ul className="mt-6 divide-y divide-[#c9a227]/10">
          {appointments.map((appointment) => {
            const resolvedItem = resolved.includes(appointment.id);
              const requiredServiceIds = appointment.serviceIds?.length
                ? appointment.serviceIds
                : appointment.serviceId ? [appointment.serviceId] : [];
            const itemStaff = staff.filter((member) =>
              member.id !== staffMember.id &&
              !member.archivedAt &&
              (appointment.date !== today || member.attendance === "Present") &&
              appointment.time >= member.shiftStart &&
              appointment.time < member.shiftEnd &&
              (!member.serviceIds.length || requiredServiceIds.every((serviceId) => member.serviceIds.includes(serviceId)))
            );
            const schedule = schedules[appointment.id] ?? { date: "", time: "" };
            return (
              <li key={appointment.id} className="py-4 first:pt-0">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-medium">{appointment.customer} · {appointment.service}</p>
                    <p className="mt-1 text-xs text-[#8f8b80]">{appointment.date} at {appointment.time}</p>
                  </div>
                  {resolvedItem && <span className="text-xs text-green-300">Resolved</span>}
                </div>
                {!resolvedItem && (
                  <div className="mt-3 grid gap-3 md:grid-cols-2">
                    <div className="flex gap-2">
                      <select
                        value={selectedStaff[appointment.id] ?? ""}
                        onChange={(event) => setSelectedStaff((current) => ({
                          ...current,
                          [appointment.id]: event.target.value ? Number(event.target.value) : "",
                        }))}
                        className="min-h-10 min-w-0 flex-1 border border-[#c9a227]/20 bg-[#0d0d0d] px-3 text-xs"
                      >
                        <option value="">Choose replacement</option>
                        {itemStaff.map((member) => <option key={member.id} value={member.id}>{member.name}</option>)}
                      </select>
                      <button type="button" disabled={busy || !itemStaff.length} onClick={() => void reassign(appointment.id)} className="inline-flex min-h-10 items-center gap-1 border border-[#c9a227]/25 px-3 text-xs text-[#e6c568] disabled:opacity-40">
                        <UserRound size={14} /> Reassign
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <input type="date" value={schedule.date} onChange={(event) => setSchedules((current) => ({
                        ...current,
                        [appointment.id]: { ...schedule, date: event.target.value },
                      }))} className="min-h-10 min-w-0 flex-1 border border-[#c9a227]/20 bg-[#0d0d0d] px-2 text-xs" aria-label="New appointment date" />
                      <select value={schedule.time} onChange={(event) => setSchedules((current) => ({
                        ...current,
                        [appointment.id]: { ...schedule, time: event.target.value },
                      }))} className="min-h-10 min-w-0 flex-1 border border-[#c9a227]/20 bg-[#0d0d0d] px-2 text-xs" aria-label="New appointment time">
                        <option value="">Time</option>
                        {["09:00", "10:30", "12:00", "13:30", "15:00", "16:30"].map((time) => <option key={time}>{time}</option>)}
                      </select>
                      <button type="button" disabled={busy} onClick={() => void reschedule(appointment.id)} className="min-h-10 border border-[#c9a227]/25 px-3 text-xs text-[#e6c568] disabled:opacity-40">Reschedule</button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {error && <p role="alert" className="mt-4 text-sm text-red-300">{error}</p>}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#c9a227]/15 pt-5">
          <p className="text-xs text-[#8f8b80]">{unresolved.length} appointment(s) still need coverage.</p>
          <div className="flex gap-2">
            <button type="button" onClick={onCancel} disabled={busy || savingAbsent} className="min-h-10 px-4 text-sm text-[#aaa391] hover:text-[#f2eee4]">Cancel</button>
            <button type="button" onClick={() => void confirmAbsent()} disabled={busy || savingAbsent || unresolved.length > 0} className="min-h-10 bg-amber-400 px-4 text-sm font-semibold text-[#171715] disabled:opacity-40">
              {savingAbsent ? "Updating…" : "Mark absent"}
            </button>
          </div>
        </div>
      </motion.section>
    </motion.div>
  );
}
