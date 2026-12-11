"use client";

import { useMemo, useState, type FormEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowDownLeft, CreditCard, X } from "lucide-react";
import type { Appointment, Customer, Payment, Service, Staff } from "../types";
import { motionDuration, motionSpring } from "../motion/motion-tokens";

type WalkInInput = {
  customerId: number;
  serviceId: number;
  staffId?: number;
  complimentary: boolean;
};

type PaidInput = {
  id: number;
  method: string;
  amountReceived: number;
  referenceNo: string;
};

type PaymentDrawerProps = {
  open: boolean;
  paymentId?: number | null;
  appointmentId?: number | null;
  appointments: Appointment[];
  payments: Payment[];
  customers: Customer[];
  services: Service[];
  staff: Staff[];
  onClose: () => void;
  onCreateInvoice: (appointmentId: number, complimentary: boolean) => Promise<void>;
  onCreateWalkIn: (input: WalkInInput) => Promise<number>;
  onMarkPaid: (input: PaidInput) => Promise<void>;
};

function money(amount: number) {
  return `₱${amount.toLocaleString("en-PH", { maximumFractionDigits: 2 })}`;
}

export default function PaymentDrawer({
  open,
  paymentId,
  appointmentId,
  appointments,
  payments,
  customers,
  services,
  staff,
  onClose,
  onCreateInvoice,
  onCreateWalkIn,
  onMarkPaid,
}: PaymentDrawerProps) {
  const reducedMotion = useReducedMotion();
  const [selectedAppointmentId, setSelectedAppointmentId] = useState<number | "">(appointmentId ?? "");
  const [selectedPaymentId, setSelectedPaymentId] = useState<number | null>(paymentId ?? null);
  const [walkIn, setWalkIn] = useState(false);
  const [customerId, setCustomerId] = useState<number | "">("");
  const [serviceId, setServiceId] = useState<number | "">("");
  const [staffId, setStaffId] = useState<number | "">("");
  const [complimentary, setComplimentary] = useState(false);
  const [method, setMethod] = useState("CASH");
  const [amountReceived, setAmountReceived] = useState("");
  const [referenceNo, setReferenceNo] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const selectedAppointment = appointments.find((item) => item.id === selectedAppointmentId);
  const payment = payments.find((item) =>
    item.id === selectedPaymentId ||
    (selectedAppointmentId !== "" && item.appointmentId === selectedAppointmentId)
  ) ?? null;
  const service = services.find((item) => item.id === (walkIn ? serviceId : selectedAppointment?.serviceId));
  const total = payment?.amount ?? selectedAppointment?.paymentAmount ?? service?.price ?? 0;
  const received = Number(amountReceived) || 0;
  const changeDue = method === "CASH" ? Math.max(0, received - total) : 0;
  const openAppointments = useMemo(() =>
    appointments.filter((item) =>
      ["CONFIRMED", "IN_SERVICE", "COMPLETED"].includes(item.status) &&
      item.paymentStatus !== "PAID" &&
      !["CANCELLED", "NO_SHOW"].includes(item.status)
    ), [appointments]);

  async function createInvoice() {
    if (!selectedAppointment) {
      setError("Choose an existing appointment first.");
      return;
    }
    if (total <= 0 && !complimentary) {
      setError("A ₱0 invoice must be explicitly marked complimentary.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onCreateInvoice(selectedAppointment.id, complimentary);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create the invoice.");
    } finally {
      setBusy(false);
    }
  }

  async function createWalkIn() {
    if (!customerId || !serviceId) {
      setError("Choose a customer and service for this walk-in.");
      return;
    }
    const selectedService = services.find((item) => item.id === serviceId);
    if (selectedService?.price === 0 && !complimentary) {
      setError("A ₱0 service must be explicitly marked complimentary.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const newAppointmentId = await onCreateWalkIn({
        customerId,
        serviceId,
        staffId: staffId || undefined,
        complimentary,
      });
      setWalkIn(false);
      setSelectedAppointmentId(newAppointmentId);
      setSelectedPaymentId(null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not create the walk-in.");
    } finally {
      setBusy(false);
    }
  }

  async function markPaid(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!payment || payment.status === "PAID") return;
    if (total <= 0 && !payment.complimentary) {
      setError("This payment has no valid service price. Review the invoice before collecting.");
      return;
    }
    if (!Number.isFinite(received) || received < total) {
      setError("Amount received is less than the total.");
      return;
    }
    if (method === "GCASH" && !referenceNo.trim()) {
      setError("Enter the GCash reference number.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await onMarkPaid({
        id: payment.id,
        method,
        amountReceived: received,
        referenceNo: referenceNo.trim(),
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not record payment.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[75] flex justify-end bg-black/60 backdrop-blur-sm"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: motionDuration.micro }}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onClose();
          }}
        >
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-drawer-title"
            initial={{ opacity: 0, x: reducedMotion ? 0 : 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: reducedMotion ? 0 : 20 }}
            transition={reducedMotion ? { duration: motionDuration.micro } : motionSpring}
            className="h-full w-full max-w-xl overflow-y-auto border-l border-[#c9a227]/25 bg-[#0d0d0d] p-5 text-[#f2eee4] shadow-2xl sm:p-8"
          >
            <header className="flex items-start justify-between gap-4 border-b border-[#c9a227]/15 pb-5">
              <div>
                <p className="text-[10px] font-semibold tracking-[0.2em] text-[#e6c568] uppercase">Payment workflow</p>
                <h2 id="payment-drawer-title" className="mt-2 font-serif text-2xl">
                  {payment?.status === "PAID" ? "Receipt" : "Collect payment"}
                </h2>
                <p className="mt-1 text-sm text-[#8f8b80]">Every payment stays linked to its appointment.</p>
              </div>
              <button type="button" onClick={onClose} aria-label="Close payment drawer" className="flex h-10 w-10 items-center justify-center text-[#aaa391] hover:text-[#e6c568]">
                <X size={19} />
              </button>
            </header>

            {!payment && !walkIn && (
              <div className="mt-6 space-y-4">
                <label className="block text-xs font-medium text-[#d3ccba]">
                  Existing appointment
                  <select
                    value={selectedAppointmentId}
                    onChange={(event) => {
                      setSelectedAppointmentId(event.target.value ? Number(event.target.value) : "");
                      setError("");
                    }}
                    className="mt-2 min-h-11 w-full border border-[#c9a227]/25 bg-[#141414] px-3 text-sm text-[#f2eee4]"
                  >
                    <option value="">Choose an appointment</option>
                    {openAppointments.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.customer} · {item.service} · {item.date} {item.time}
                      </option>
                    ))}
                  </select>
                </label>
                {selectedAppointment && (
                  <div className="border border-[#c9a227]/15 bg-[#141414] p-4 text-sm">
                    <p className="font-medium">{selectedAppointment.customer}</p>
                    <p className="mt-1 text-[#aaa391]">{selectedAppointment.service} · {selectedAppointment.date} {selectedAppointment.time}</p>
                    <p className="mt-3 font-serif text-xl text-[#e6c568]">{money(total)}</p>
                  </div>
                )}
                {selectedAppointment?.servicePrice === 0 && (
                  <label className="flex items-center gap-2 text-sm text-[#d3ccba]">
                    <input type="checkbox" checked={complimentary} onChange={(event) => setComplimentary(event.target.checked)} />
                    Mark as complimentary
                  </label>
                )}
                <button type="button" onClick={createInvoice} disabled={!selectedAppointment || busy} className="admin-primary-button min-h-11 w-full bg-gradient-to-r from-[#c9a227] to-[#e6c568] px-4 font-semibold text-[#171715] disabled:opacity-45">
                  {busy ? "Creating invoice…" : "Create invoice & continue"}
                </button>
                <button type="button" onClick={() => setWalkIn(true)} className="min-h-10 w-full border border-[#c9a227]/20 text-sm text-[#e6c568] hover:bg-[#c9a227]/[0.06]">
                  Create a walk-in appointment
                </button>
              </div>
            )}

            {walkIn && !payment && (
              <div className="mt-6 space-y-4">
                <p className="text-sm text-[#aaa391]">A walk-in creates a linked in-service appointment and invoice.</p>
                <label className="block text-xs font-medium text-[#d3ccba]">
                  Customer
                  <select value={customerId} onChange={(event) => setCustomerId(event.target.value ? Number(event.target.value) : "")} className="mt-2 min-h-11 w-full border border-[#c9a227]/25 bg-[#141414] px-3 text-sm">
                    <option value="">Choose customer</option>
                    {customers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                </label>
                <label className="block text-xs font-medium text-[#d3ccba]">
                  Service
                  <select value={serviceId} onChange={(event) => setServiceId(event.target.value ? Number(event.target.value) : "")} className="mt-2 min-h-11 w-full border border-[#c9a227]/25 bg-[#141414] px-3 text-sm">
                    <option value="">Choose service</option>
                    {services.filter((item) => item.isAvailable !== false).map((item) => <option key={item.id} value={item.id}>{item.name} · {money(item.price)}</option>)}
                  </select>
                </label>
                <label className="block text-xs font-medium text-[#d3ccba]">
                  Staff (optional)
                  <select value={staffId} onChange={(event) => setStaffId(event.target.value ? Number(event.target.value) : "")} className="mt-2 min-h-11 w-full border border-[#c9a227]/25 bg-[#141414] px-3 text-sm">
                    <option value="">Auto-assign / no staff</option>
                    {staff.filter((item) => !item.archivedAt).map((item) => (
                      <option key={item.id} value={item.id} disabled={item.attendance !== "Present" || item.isOnShift === false}>
                        {item.name} · {item.attendance !== "Present" ? `Not available: ${item.attendance.toLowerCase()}` : item.isOnShift === false ? "Outside shift hours" : `${item.shiftStart}–${item.shiftEnd}`}
                      </option>
                    ))}
                  </select>
                </label>
                {services.find((item) => item.id === serviceId)?.price === 0 && (
                  <label className="flex items-center gap-2 text-sm text-[#d3ccba]">
                    <input type="checkbox" checked={complimentary} onChange={(event) => setComplimentary(event.target.checked)} />
                    Mark as complimentary
                  </label>
                )}
                <button type="button" onClick={createWalkIn} disabled={busy} className="admin-primary-button min-h-11 w-full bg-gradient-to-r from-[#c9a227] to-[#e6c568] px-4 font-semibold text-[#171715] disabled:opacity-45">
                  {busy ? "Creating walk-in…" : "Create walk-in & invoice"}
                </button>
                <button type="button" onClick={() => setWalkIn(false)} className="min-h-10 w-full text-sm text-[#aaa391] hover:text-[#f2eee4]">Back to appointment payments</button>
              </div>
            )}

            {payment && (
              <div className="mt-6 space-y-5">
                <div className="border border-[#c9a227]/15 bg-[#141414] p-4">
                  <p className="text-sm font-medium">{payment.customer}</p>
                  <p className="mt-1 text-sm text-[#aaa391]">{payment.service}</p>
                  <p className="mt-1 text-xs text-[#8f8b80]">
                    {payment.appointmentDate} {payment.appointmentTime} · Appointment #{payment.appointmentId}
                  </p>
                  <div className="mt-4 flex items-end justify-between border-t border-[#c9a227]/10 pt-4">
                    <span className="text-[10px] tracking-[0.14em] text-[#aaa391] uppercase">Total due</span>
                    <strong className="font-serif text-2xl text-[#e6c568]">{money(payment.amount)}</strong>
                  </div>
                </div>
                {payment.status === "PAID" ? (
                  <div className="border border-green-400/20 bg-green-400/[0.04] p-4 text-sm">
                    <p className="font-semibold text-green-200">Paid · {payment.method}</p>
                    <p className="mt-2 text-[#aaa391]">Receipt: {payment.receiptCode ?? `Payment ${payment.id}`}</p>
                    {payment.method === "CASH" && (
                      <p className="mt-1 text-[#aaa391]">Change due: {money(Math.max(0, payment.amountReceived - payment.amount))}</p>
                    )}
                    {payment.referenceNo && <p className="mt-1 text-[#aaa391]">Reference: {payment.referenceNo}</p>}
                  </div>
                ) : (
                  <form onSubmit={markPaid} className="space-y-4">
                    {payment.amount <= 0 && !payment.complimentary && (
                      <p role="alert" className="border border-amber-400/20 bg-amber-400/[0.06] p-3 text-sm text-amber-200">
                        This invoice has no service price. Repair or mark it complimentary before collecting.
                      </p>
                    )}
                    <label className="block text-xs font-medium text-[#d3ccba]">
                      Payment method
                      <select value={method} onChange={(event) => setMethod(event.target.value)} className="mt-2 min-h-11 w-full border border-[#c9a227]/25 bg-[#141414] px-3 text-sm">
                        <option value="CASH">Cash</option>
                        <option value="GCASH">GCash</option>
                        <option value="CARD">Card</option>
                      </select>
                    </label>
                    <label className="block text-xs font-medium text-[#d3ccba]">
                      Amount received
                      <input type="number" min="0" step="0.01" value={amountReceived} onChange={(event) => setAmountReceived(event.target.value)} className="mt-2 min-h-11 w-full border border-[#c9a227]/25 bg-[#141414] px-3 text-sm" />
                    </label>
                    {method === "CASH" && (
                      <p className="flex items-center justify-between border border-[#c9a227]/15 bg-[#141414] px-3 py-3 text-sm">
                        <span className="flex items-center gap-2 text-[#aaa391]"><ArrowDownLeft size={15} />Change due</span>
                        <strong className="text-[#e6c568]">{money(changeDue)}</strong>
                      </p>
                    )}
                    {method === "GCASH" && (
                      <label className="block text-xs font-medium text-[#d3ccba]">
                        GCash reference number
                        <input value={referenceNo} onChange={(event) => setReferenceNo(event.target.value)} maxLength={100} className="mt-2 min-h-11 w-full border border-[#c9a227]/25 bg-[#141414] px-3 text-sm" />
                      </label>
                    )}
                    {method === "CARD" && <p className="text-xs text-[#8f8b80]"><CreditCard size={14} className="mr-2 inline" />Record the full card amount received.</p>}
                    {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
                    <button type="submit" disabled={busy || (payment.amount <= 0 && !payment.complimentary)} className="admin-primary-button min-h-11 w-full bg-gradient-to-r from-[#c9a227] to-[#e6c568] px-4 font-semibold text-[#171715] disabled:opacity-45">
                      {busy ? "Recording payment…" : "Mark as Paid"}
                    </button>
                  </form>
                )}
                {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
