"use client";

import { motion, useReducedMotion } from "motion/react";
import { Clock3, Scissors, UserRound, X } from "lucide-react";
import type { Staff } from "../types";
import StatusPill from "../motion/status-pill";
import { motionDuration, motionSpring } from "../motion/motion-tokens";

type StaffProfileProps = {
  staffMember: Staff | null;
  open: boolean;
  onClose: () => void;
  onAttendanceChange: (status: string) => void;
  onTimeOut: () => void;
};

export default function StaffProfile({
  staffMember,
  open,
  onClose,
  onAttendanceChange,
  onTimeOut,
}: StaffProfileProps) {
  const reducedMotion = useReducedMotion();
  if (!open || !staffMember) return null;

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
        aria-labelledby="staff-profile-title"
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
              <p className="text-[10px] tracking-[0.18em] text-[#e6c568] uppercase">Staff profile</p>
              <h2 id="staff-profile-title" className="mt-1 font-serif text-2xl">{staffMember.name}</h2>
              <p className="mt-1 text-sm text-[#8f8b80]">{staffMember.position}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close staff profile"><X /></button>
        </header>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <StatusPill status={staffMember.attendance} />
          <div className="flex gap-2">
            <button type="button" onClick={() => onAttendanceChange("Present")} className="min-h-9 border border-[#c9a227]/20 px-3 text-xs text-[#e6c568]">Clock in</button>
            <button type="button" onClick={onTimeOut} className="min-h-9 border border-[#c9a227]/20 px-3 text-xs text-[#aaa391]">Clock out</button>
            <button type="button" onClick={() => onAttendanceChange("Absent")} className="min-h-9 border border-red-400/20 px-3 text-xs text-red-300">Mark absent</button>
          </div>
        </div>
        <section className="mt-6 border border-[#c9a227]/15 bg-[#141414] p-4">
          <h3 className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.16em] text-[#e6c568] uppercase"><Clock3 size={15} />Shift hours</h3>
          <p className="mt-3 text-sm">{staffMember.shiftStart}–{staffMember.shiftEnd}</p>
        </section>
        <section className="mt-4 border border-[#c9a227]/15 bg-[#141414] p-4">
          <h3 className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.16em] text-[#e6c568] uppercase"><Scissors size={15} />Services offered</h3>
          <p className="mt-3 text-sm text-[#d3ccba]">{staffMember.servicesOffered.length ? staffMember.servicesOffered.join(" · ") : "All services"}</p>
        </section>
        <section className="mt-4">
          <h3 className="font-serif text-lg">Upcoming appointments</h3>
          {staffMember.upcomingAppointments.length ? (
            <ul className="mt-3 divide-y divide-[#c9a227]/10">
              {staffMember.upcomingAppointments.map((appointment) => (
                <li key={appointment.id} className="py-3">
                  <p className="text-sm">{appointment.customer} · {appointment.service}</p>
                  <p className="mt-1 text-xs text-[#8f8b80]">{appointment.date} at {appointment.time}</p>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-[#8f8b80]">No upcoming appointments.</p>}
        </section>
        <section className="mt-6">
          <h3 className="font-serif text-lg">Attendance history</h3>
          {staffMember.attendanceHistory.length ? (
            <ul className="mt-3 divide-y divide-[#c9a227]/10">
              {staffMember.attendanceHistory.map((record) => (
                <li key={record.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <span>{record.date} · {record.status}</span>
                  <span className="text-xs text-[#8f8b80]">{record.timeIn ?? "—"} – {record.timeOut ?? "—"}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-[#8f8b80]">No attendance records yet.</p>}
        </section>
      </motion.aside>
    </motion.div>
  );
}
