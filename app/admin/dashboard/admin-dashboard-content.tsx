"use client";

import { useCallback, useEffect, useReducer, useState, type CSSProperties } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  Scissors,
  UserRound,
  Wallet,
  Plus,
  Search,
  Menu,
  X,
  Clock,
  TrendingUp,
  PhilippinePeso,
  LogOut,
  ArrowUpRight,
  type LucideIcon,
} from "lucide-react";
import AnimatedNumber from "./motion/animated-number";
import ListItemReveal, { SkeletonShimmer } from "./motion/list-item-reveal";
import { PageTransition } from "./motion/page-transition";
import SidebarItem from "./motion/sidebar-item";
import StatCard from "./motion/stat-card";
import StatusPill from "./motion/status-pill";
import { motionDuration, motionEase, motionSpring } from "./motion/motion-tokens";
import type { Appointment, Customer, Payment, Service, Staff, Summary } from "./types";
import ActionMenu from "./components/action-menu";
import AppointmentDialog, { type AppointmentInput } from "./components/appointment-dialog";
import AttendanceWarningDialog, { type AffectedAppointment } from "./components/attendance-warning-dialog";
import ConfirmDialog from "./components/confirm-dialog";
import CustomerProfile from "./components/customer-profile";
import NeedsAttentionPanel from "./components/needs-attention-panel";
import NextStepToast from "./components/next-step-toast";
import PaymentDrawer from "./components/payment-drawer";
import PaymentSummaryCards from "./components/payment-summary-cards";
import StaffProfile from "./components/staff-profile";

type DashboardAction = {
  label: string;
  run: () => void;
};

type Confirmation = {
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  reasonRequired?: boolean;
  requiresComplimentary?: boolean;
  onConfirm: (reason: string, note: string, complimentary: boolean) => Promise<void>;
};

type PaymentIdsState = {
  known: Set<number> | null;
  added: number[];
};

function paymentIdsReducer(state: PaymentIdsState, action: { type: "received"; ids: number[] } | { type: "clear" }): PaymentIdsState {
  if (action.type === "clear") return { ...state, added: [] };
  const added = state.known
    ? action.ids.filter((id) => !state.known?.has(id))
    : [];
  return { known: new Set(action.ids), added };
}

function isWithinNextHour(date: string, time: string) {
  const appointmentTime = new Date(`${date}T${time}:00+08:00`).getTime();
  const difference = appointmentTime - Date.now();
  return difference >= 0 && difference <= 60 * 60 * 1000;
}

export default function AdminDashboardContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const reducedMotion = useReducedMotion();
  const requestedModule = searchParams.get("module");
  const initialModule = ["Dashboard", "Appointments", "Customers", "Services", "Staff", "Payments"].includes(requestedModule ?? "")
    ? requestedModule!
    : "Dashboard";
  const [active, setActive] = useState(initialModule);
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const [reservationDateFilter, setReservationDateFilter] = useState(searchParams.get("date") ?? "");
  const [reservationStatusFilter, setReservationStatusFilter] = useState(searchParams.get("status") ?? "");
  const [paymentStatusFilter, setPaymentStatusFilter] = useState(searchParams.get("paymentStatus") ?? "");
  const [paymentMethodFilter, setPaymentMethodFilter] = useState(searchParams.get("method") ?? "");
  const [paymentDateFilter, setPaymentDateFilter] = useState(searchParams.get("paymentDate") ?? "");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [currentDate, setCurrentDate] = useState("");
  const [today, setToday] = useState("");
  const [databaseError, setDatabaseError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [paymentIds, dispatchPaymentIds] = useReducer(paymentIdsReducer, { known: null, added: [] });
  const [toast, setToast] = useState<{
    id: number;
    message: string;
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);
  const [summary, setSummary] = useState<Summary>({ collected: 0, pending: 0, todaySales: 0 });
  const [appointmentDialog, setAppointmentDialog] = useState<{
    open: boolean;
    mode: "create" | "reschedule";
    appointment: Appointment | null;
  }>({ open: false, mode: "create", appointment: null });
  const [paymentDrawer, setPaymentDrawer] = useState<{
    open: boolean;
    paymentId: number | null;
    appointmentId: number | null;
  }>({ open: false, paymentId: null, appointmentId: null });
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const [staffProfileId, setStaffProfileId] = useState<number | null>(null);
  const [customerProfileId, setCustomerProfileId] = useState<number | null>(null);
  const [attendanceWarning, setAttendanceWarning] = useState<{
    staffId: number;
    appointments: AffectedAppointment[];
  } | null>(null);

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  async function refreshDatabase() {
    const response = await fetch("/api/admin/dashboard", { cache: "no-store" });
    if (!response.ok) throw new Error("Unable to load database records");
    const data = await response.json();
    const incomingPayments = data.payments as Payment[];
    dispatchPaymentIds({ type: "received", ids: incomingPayments.map((payment) => payment.id) });
    setCustomers(data.customers);
    setServices(data.services);
    setStaff(data.staff);
    setAppointments(data.appointments as Appointment[]);
    setPayments(incomingPayments);
    setSummary(data.summaries as Summary);
    setToday(data.today);
    setCurrentDate(data.currentDate);
    setDatabaseError("");
    setIsLoading(false);
  }

  async function runDatabaseAction(action: string, payload: Record<string, unknown>) {
    const response = await fetch("/api/dashboard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, payload }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Database operation failed");
    await refreshDatabase();
    return data as Record<string, unknown>;
  }

  useEffect(() => {
    const refresh = () => refreshDatabase().catch((error) => {
      setDatabaseError(error.message);
      setIsLoading(false);
    });
    refresh();
    const interval = window.setInterval(refresh, 10000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (active !== "Dashboard") params.set("module", active);
    if (search) params.set("q", search);
    if (reservationDateFilter) params.set("date", reservationDateFilter);
    if (reservationStatusFilter) params.set("status", reservationStatusFilter);
    if (paymentStatusFilter) params.set("paymentStatus", paymentStatusFilter);
    if (paymentMethodFilter) params.set("method", paymentMethodFilter);
    if (paymentDateFilter) params.set("paymentDate", paymentDateFilter);
    const query = params.toString();
    const target = query ? `${pathname}?${query}` : pathname;
    if (`${window.location.pathname}${window.location.search}` !== target) {
      router.replace(target, { scroll: false });
    }
  }, [
    active,
    paymentDateFilter,
    paymentMethodFilter,
    paymentStatusFilter,
    pathname,
    reservationDateFilter,
    reservationStatusFilter,
    router,
    search,
  ]);

  useEffect(() => {
    if (!paymentIds.added.length) return;
    const timer = window.setTimeout(() => dispatchPaymentIds({ type: "clear" }), 2000);
    return () => window.clearTimeout(timer);
  }, [paymentIds.added]);

  const dismissToast = useCallback(() => setToast(null), []);

  const showToast = useCallback((message: string, action?: DashboardAction) => {
    setToast((current) => ({
      id: (current?.id ?? 0) + 1,
      message,
      actionLabel: action?.label,
      onAction: action?.run,
    }));
  }, []);

  const motionStyle: CSSProperties & Record<string, string> = {
    "--motion-micro": `${motionDuration.micro}s`,
    "--motion-standard": `${motionDuration.standard}s`,
    "--motion-ambient": `${motionDuration.ambient}s`,
    "--motion-shimmer": `${motionDuration.shimmer}s`,
    "--motion-entrance": `cubic-bezier(${motionEase.entrance.join(", ")})`,
  };

  const todayAppointments = appointments.filter(
    (a) => a.date === today
  );

  const navigation = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Appointments", icon: CalendarDays, badge: appointments.filter((item) => item.status === "PENDING").length },
    { name: "Customers", icon: Users },
    { name: "Services", icon: Scissors },
    { name: "Staff", icon: UserRound, badge: staff.filter((item) => item.attendance === "Absent").length },
    { name: "Payments", icon: Wallet, badge: payments.filter((item) => ["UNPAID", "PENDING", "FAILED"].includes(item.status)).length },
  ];
  const needsAttention = [
    ...appointments
      .filter((appointment) => appointment.status === "PENDING")
      .map((appointment) => ({
        id: `pending-${appointment.id}`,
        title: `Confirm ${appointment.customer}`,
        detail: `${appointment.service} · ${appointment.date} at ${appointment.time}`,
        actionLabel: "Confirm",
        onAction: () => askAppointmentStatus(appointment, "CONFIRMED"),
      })),
    ...appointments
      .filter((appointment) => appointment.status === "COMPLETED" && appointment.paymentStatus !== "PAID")
      .map((appointment) => ({
        id: `unpaid-${appointment.id}`,
        title: `${appointment.customer} has an unpaid service`,
        detail: `${appointment.service} · ₱${(appointment.paymentAmount || 0).toLocaleString("en-PH")}`,
        actionLabel: "Collect now",
        onAction: () => openPayment(appointment.paymentId, appointment.id),
      })),
    ...appointments
      .filter((appointment) =>
        appointment.status === "CONFIRMED" &&
        appointment.date === today &&
        isWithinNextHour(appointment.date, appointment.time)
      )
      .map((appointment) => ({
        id: `soon-${appointment.id}`,
        title: `${appointment.customer} is due soon`,
        detail: `${appointment.service} · ${appointment.time}`,
        actionLabel: "Start service",
        onAction: () => askAppointmentStatus(appointment, "IN_SERVICE"),
      })),
    ...appointments
      .filter((appointment) =>
        appointment.date >= today &&
        appointment.staffId !== null &&
        staff.find((member) => member.id === appointment.staffId)?.attendance === "Absent" &&
        ["PENDING", "CONFIRMED", "IN_SERVICE"].includes(appointment.status)
      )
      .map((appointment) => ({
        id: `staff-${appointment.id}`,
        title: `Staff unavailable for ${appointment.customer}`,
        detail: `${appointment.staff} · ${appointment.date} at ${appointment.time}`,
        actionLabel: "Review staff",
        onAction: () => setStaffProfileId(appointment.staffId),
      })),
  ];

  function selectModule(name: string) {
    setActive(name);
    setSearch("");
  }

  function addCustomer() {
    const name = window.prompt("Enter customer full name:");
    if (!name?.trim()) return;

    const phone = window.prompt("Enter contact number:");
    if (!phone?.trim()) return;

    runDatabaseAction("addCustomer", { name: name.trim(), phone: phone.trim() })
      .catch((error) => window.alert(error.message));
  }

  function addService() {
    const name = window.prompt("Enter service name:");
    if (!name?.trim()) return;

    const price = Number(window.prompt("Enter service price:"));
    if (!Number.isFinite(price) || price <= 0) {
      window.alert("Enter a valid price.");
      return;
    }

    const duration = Number(window.prompt("Enter duration in minutes:"));
    if (!Number.isInteger(duration) || duration <= 0) {
      window.alert("Enter a valid duration.");
      return;
    }

    runDatabaseAction("addService", { name: name.trim(), price, duration })
      .catch((error) => window.alert(error.message));
  }

  function addStaff() {
    const name = window.prompt("Enter staff full name:");
    if (!name?.trim()) return;

    const position = window.prompt("Enter staff position:");
    if (!position?.trim()) return;

    runDatabaseAction("addStaff", { name: name.trim(), position: position.trim() })
      .catch((error) => window.alert(error.message));
  }

  function addAppointment() {
    if (!customers.length || !services.length) {
      showToast("Add at least one customer and service before booking.");
      return;
    }
    setAppointmentDialog({ open: true, mode: "create", appointment: null });
  }

  function openPayment(paymentId: number | null, appointmentId: number | null) {
    setPaymentDrawer({ open: true, paymentId, appointmentId });
  }

  async function saveAppointment(input: AppointmentInput) {
    if (appointmentDialog.mode === "create") {
      await       await runDatabaseAction("addAppointment", { ...input });
      showToast("Appointment created. Confirm it to create the linked invoice.");
      return;
    }
    if (!appointmentDialog.appointment) return;
    await runDatabaseAction("rescheduleAppointment", {
      id: appointmentDialog.appointment.id,
      date: input.date,
      time: input.time,
      ...(input.staffId ? { staffId: input.staffId } : {}),
    });
    showToast("Appointment rescheduled.");
  }

  async function commitAppointmentStatus(
    appointment: Appointment,
    status: string,
    reason = "",
    note = "",
    complimentary = false,
  ) {
    const result = await runDatabaseAction("updateAppointmentStatus", {
      id: appointment.id,
      status,
      reason,
      note,
      complimentary,
    });
    setConfirmation(null);
    if (status === "CONFIRMED") {
      const paymentId = typeof result.paymentId === "number" ? result.paymentId : appointment.paymentId;
      showToast("Appointment confirmed. The linked invoice is ready.", {
        label: "Collect payment",
        run: () => openPayment(paymentId, appointment.id),
      });
    } else if (status === "CANCELLED" && result.needsRefund === true) {
      showToast("Appointment cancelled. Its paid payment needs review.", {
        label: "Issue refund",
        run: () => askRefund(appointment.paymentId),
      });
    } else {
      showToast(`Appointment marked ${status.toLowerCase().replace(/_/g, " ")}.`);
    }
  }

  function askAppointmentStatus(appointment: Appointment, status: string) {
    if (status === "CANCELLED" || status === "NO_SHOW") {
      setConfirmation({
        title: status === "CANCELLED" ? "Cancel appointment?" : "Mark as no-show?",
        message: status === "CANCELLED"
          ? "This will release the appointment slot and keep its linked payment record for review."
          : "This records that the customer did not arrive and releases the appointment slot.",
        confirmLabel: status === "CANCELLED" ? "Cancel appointment" : "Mark no-show",
        destructive: true,
        reasonRequired: true,
        onConfirm: (reason, note) => commitAppointmentStatus(appointment, status, reason, note),
      });
      return;
    }
    if (status === "CONFIRMED" && appointment.servicePrice === 0) {
      setConfirmation({
        title: "Confirm complimentary appointment?",
        message: "The service has a ₱0 price. Confirming it will create a linked complimentary invoice.",
        confirmLabel: "Confirm appointment",
        requiresComplimentary: true,
        onConfirm: (_reason, _note, complimentary) =>
          commitAppointmentStatus(appointment, status, "", "", complimentary),
      });
      return;
    }
    void commitAppointmentStatus(appointment, status).catch((error) =>
      showToast(error instanceof Error ? error.message : "Could not update appointment."),
    );
  }

  function askRefund(paymentId: number | null) {
    if (!paymentId) return;
    setConfirmation({
      title: "Issue refund?",
      message: "This marks the original payment as refunded and removes it from collected sales.",
      confirmLabel: "Issue refund",
      destructive: true,
      reasonRequired: true,
      onConfirm: async (reason) => {
        await runDatabaseAction("refundPayment", { id: paymentId, reason });
        setConfirmation(null);
        showToast("Payment refunded and linked to its original appointment.");
      },
    });
  }

  async function markPaymentPaid(input: { id: number; method: string; amountReceived: number; referenceNo: string }) {
    const payment = payments.find((item) => item.id === input.id);
    await runDatabaseAction("updatePayment", input);
    if (payment?.appointmentId) {
      const appointment = appointments.find((item) => item.id === payment.appointmentId);
      if (appointment?.status === "CONFIRMED") {
        showToast("Payment recorded. The service is ready to begin.", {
          label: "Start service",
          run: () => askAppointmentStatus(appointment, "IN_SERVICE"),
        });
        return;
      }
      if (appointment?.status === "IN_SERVICE") {
        showToast("Payment recorded. Mark the service complete when finished.", {
          label: "Complete service",
          run: () => askAppointmentStatus(appointment, "COMPLETED"),
        });
        return;
      }
    }
    showToast("Payment recorded and included in sales.");
  }

  async function createInvoice(appointmentId: number, complimentary: boolean) {
    const result = await runDatabaseAction("createPayment", { appointmentId, complimentary });
    setPaymentDrawer({ open: true, appointmentId, paymentId: Number(result.paymentId) });
  }

  async function createWalkIn(input: { customerId: number; serviceId: number; staffId?: number; complimentary: boolean }) {
    const result = await runDatabaseAction("addWalkInPayment", input);
    showToast("Walk-in appointment and linked invoice created.");
    return Number(result.appointmentId);
  }

  function addPayment() {
    openPayment(null, null);
  }

  async function archiveItem(id: number, type: "customer" | "service" | "staff") {
    await runDatabaseAction("archive", { id, type });
    showToast(`${type[0].toUpperCase()}${type.slice(1)} archived.`);
  }

  async function updateAttendance(id: number, attendance: string) {
    if (attendance === "Absent") {
      const response = await fetch("/api/dashboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "previewAttendance", payload: { id } }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not check upcoming appointments.");
      if (!Array.isArray(result.appointments)) throw new Error("Could not check upcoming appointments.");
      if (result.appointments.length) {
        setAttendanceWarning({ staffId: id, appointments: result.appointments as AffectedAppointment[] });
        return;
      }
    }
    await runDatabaseAction("updateAttendance", { id, attendance });
    showToast(`Attendance recorded as ${attendance}.`);
  }

  async function confirmStaffAbsent() {
    if (!attendanceWarning) return;
    await runDatabaseAction("updateAttendance", {
      id: attendanceWarning.staffId,
      attendance: "Absent",
    });
    setAttendanceWarning(null);
    showToast("Staff member marked absent for today.");
  }

  async function logout() {
    const response = await fetch("/api/auth/logout", { method: "POST" });
    if (!response.ok) throw new Error("Unable to log out. Please try again.");
    router.push("/");
  }

  function handleLogout() {
    void logout().catch((error) => window.alert(error.message));
  }

  const filtered = <T extends object>(items: T[]) =>
    items.filter((item) =>
      Object.values(item).some((value) =>
        String(value).toLowerCase().includes(search.toLowerCase())
      )
    );

  const filteredAppointments = filtered(appointments).filter((appointment) =>
    (!reservationDateFilter || appointment.date === (reservationDateFilter === "today" ? today : reservationDateFilter)) &&
    (!reservationStatusFilter || appointment.status === reservationStatusFilter)
  );
  const filteredPayments = filtered(payments).filter((payment) =>
    (!paymentStatusFilter ||
      (paymentStatusFilter === "OUTSTANDING"
        ? ["UNPAID", "PENDING", "FAILED"].includes(payment.status)
        : payment.status === paymentStatusFilter)) &&
    (!paymentMethodFilter || payment.method.toUpperCase() === paymentMethodFilter) &&
    (!paymentDateFilter || (payment.paidAt ?? payment.createdAt).slice(0, 10) === paymentDateFilter)
  );

  function appointmentActions(appointment: Appointment) {
    const actions: { label: string; onSelect: () => void; danger?: boolean }[] = [];
    if (appointment.status === "PENDING" || appointment.status === "CONFIRMED") {
      actions.push({
        label: "Reschedule",
        onSelect: () => setAppointmentDialog({ open: true, mode: "reschedule", appointment }),
      });
      actions.push({
        label: "Cancel appointment",
        danger: true,
        onSelect: () => askAppointmentStatus(appointment, "CANCELLED"),
      });
      actions.push({
        label: "Mark no-show",
        danger: true,
        onSelect: () => askAppointmentStatus(appointment, "NO_SHOW"),
      });
    }
    if (["CONFIRMED", "IN_SERVICE"].includes(appointment.status) && appointment.paymentStatus !== "PAID") {
      actions.push({
        label: "Collect payment",
        onSelect: () => openPayment(appointment.paymentId, appointment.id),
      });
    }

    if (appointment.status === "PENDING") {
      return (
        <ActionMenu
          primaryLabel="Confirm"
          onPrimary={() => askAppointmentStatus(appointment, "CONFIRMED")}
          actions={actions}
        />
      );
    }
    if (appointment.status === "CONFIRMED") {
      return (
        <ActionMenu
          primaryLabel="Start Service"
          onPrimary={() => askAppointmentStatus(appointment, "IN_SERVICE")}
          actions={actions}
        />
      );
    }
    if (appointment.status === "IN_SERVICE") {
      return (
        <ActionMenu
          primaryLabel="Complete Service"
          onPrimary={() => askAppointmentStatus(appointment, "COMPLETED")}
          actions={actions}
        />
      );
    }
    if (appointment.status === "COMPLETED" && appointment.paymentStatus !== "PAID") {
      return (
        <ActionMenu
          primaryLabel="Collect Payment"
          onPrimary={() => openPayment(appointment.paymentId, appointment.id)}
          actions={actions}
        />
      );
    }
    if (appointment.status === "COMPLETED" && appointment.paymentStatus === "PAID") {
      return (
        <ActionMenu
          primaryLabel="View Receipt"
          onPrimary={() => openPayment(appointment.paymentId, appointment.id)}
          actions={actions}
        />
      );
    }
    if (appointment.status === "CANCELLED" && appointment.paymentStatus === "PAID") {
      return (
        <ActionMenu
          primaryLabel="Issue Refund"
          onPrimary={() => askRefund(appointment.paymentId)}
          actions={actions}
        />
      );
    }
    return <span className="text-xs text-[#8f8b80]">No action available</span>;
  }

  function renderTable(
    headers: string[],
    rows: React.ReactNode[][]
  ) {
    if (isLoading) {
      return (
        <>
          <div className="space-y-3 xl:hidden" role="status" aria-live="polite" aria-label="Loading records">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="border border-[#b9a24c]/20 bg-[#141414] p-4">
                <SkeletonShimmer className="mb-4 h-4 w-1/3" />
                <SkeletonShimmer className="mb-3 h-3 w-full" />
                <SkeletonShimmer className="h-3 w-2/3" />
              </div>
            ))}
          </div>
          <div className="hidden border border-[#b9a24c]/20 bg-[#141414] p-4 xl:block" aria-hidden="true">
            {Array.from({ length: 5 }, (_, index) => (
              <SkeletonShimmer key={index} className="mb-4 h-10 w-full last:mb-0" />
            ))}
          </div>
        </>
      );
    }

    return (
      <>
        <div className="space-y-3 xl:hidden">
          {rows.length ? rows.map((row, index) => (
            <article key={`record-card-${index}`} className="border border-[#b9a24c]/20 bg-[#171715] p-4">
              <dl className="divide-y divide-[#b9a24c]/15">
                {row.map((cell, cellIndex) => (
                  <div key={`${index}-${cellIndex}`} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                    <dt className="w-24 shrink-0 pt-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8f8b80]">
                      {headers[cellIndex]}
                    </dt>
                    <dd className="m-0 min-w-0 flex-1 break-words text-xs text-[#f2eee4]">
                      {cell}
                    </dd>
                  </div>
                ))}
              </dl>
            </article>
          )) : (
            <p className="border border-[#b9a24c]/20 bg-[#171715] px-4 py-10 text-center text-sm text-[#8f8b80]">
              No records found.
            </p>
          )}
        </div>

        <div className="hidden overflow-x-auto border border-[#b9a24c]/20 bg-[#171715] xl:block">
          <table className="w-full min-w-max text-left text-sm text-[#f2eee4]">
            <thead>
              <tr className="border-b border-[#b9a24c]/20 bg-[#201f1b] text-[#8f8b80]">
                {headers.map((header) => (
                  <th key={header} className="whitespace-nowrap px-4 py-4 text-[11px] font-semibold tracking-[0.08em] uppercase">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length ? rows.map((row, index) => (
                <tr key={index} className="border-b border-[#b9a24c]/15 transition-colors hover:bg-[#b9a24c]/[0.04]">
                  {row.map((cell, i) => (
                    <td key={i} className="whitespace-nowrap px-4 py-4">
                      {cell}
                    </td>
                  ))}
                </tr>
              )) : (
                <tr>
                  <td colSpan={headers.length} className="py-10 text-center text-[#8f8b80]">
                    No records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  function renderContent() {
    switch (active) {
      case "Appointments":
        return (
          <>
            <PageHeader
              title="Appointments"
              subtitle="Confirm, schedule, and complete each service with its linked payment."
              button="New Appointment"
              onClick={addAppointment}
            />
            <div className="mb-5 grid gap-3 sm:grid-cols-3">
              <select value={reservationDateFilter} onChange={(event) => setReservationDateFilter(event.target.value)} className="border border-[#b9a24c]/25 bg-[#171715] px-4 py-3 text-sm text-[#f2eee4] outline-none focus:border-[#d0b442]" aria-label="Filter by appointment date">
                <option value="">All dates</option>
                <option value="today">Today</option>
                {reservationDateFilter && reservationDateFilter !== "today" && <option value={reservationDateFilter}>{reservationDateFilter}</option>}
              </select>
              <select value={reservationStatusFilter} onChange={(event) => setReservationStatusFilter(event.target.value)} className="border border-[#b9a24c]/25 bg-[#171715] px-4 py-3 text-sm text-[#f2eee4] outline-none focus:border-[#d0b442]" aria-label="Filter by status">
                <option value="">All statuses</option>
                <option value="OUTSTANDING">Pending / failed</option>
                {["PENDING", "CONFIRMED", "IN_SERVICE", "COMPLETED", "CANCELLED", "NO_SHOW"].map((status) => <option key={status} value={status}>{status.replace("_", " ")}</option>)}
              </select>
              <button type="button" onClick={() => { setReservationDateFilter(""); setReservationStatusFilter(""); }} className="min-h-11 border border-[#b9a24c]/20 px-4 text-sm text-[#d3ccba] hover:border-[#c9a227]/50">Clear filters</button>
            </div>
            {renderTable(
              ["Appointment", "Customer", "Service / Staff", "Date & time", "Appointment · Payment", "Next action"],
              filteredAppointments.map((a) => [
                <span key={`appointment-code-${a.id}`} className="font-mono text-xs">{a.reservationId || `#${a.id}`}{a.isWalkIn ? <span className="ml-2 text-[#e6c568]">Walk-in</span> : null}</span>,
                <button key={`appointment-customer-${a.id}`} type="button" onClick={() => setCustomerProfileId(a.customerId)} className="text-left font-medium hover:text-[#e6c568]">{a.customer}</button>,
                <div key={`appointment-service-staff-${a.id}`}>
                  <button type="button" onClick={() => { setActive("Appointments"); setSearch(a.service); }} className="block text-left hover:text-[#e6c568]">{a.service}</button>
                  {a.staffId ? <button type="button" onClick={() => setStaffProfileId(a.staffId)} className="mt-1 block text-xs text-[#8f8b80] hover:text-[#e6c568]">{a.staff}</button> : <span className="mt-1 block text-xs text-[#8f8b80]">Unassigned</span>}
                </div>,
                <span key={`appointment-date-${a.id}`}>{a.date}<br /><span className="text-xs text-[#8f8b80]">{a.time}</span></span>,
                <div key={`appointment-state-${a.id}`} className="space-y-2">
                  <div className="flex flex-wrap gap-1.5"><StatusPill status={a.status} /><StatusPill status={a.paymentStatus} /></div>
                  {a.status === "COMPLETED" && a.paymentStatus !== "PAID" && (
                    <p className="border-l-2 border-amber-300 bg-amber-300/[0.06] px-2 py-1 text-[11px] text-amber-200">Service done, payment pending</p>
                  )}
                </div>,
                appointmentActions(a),
              ])
            )}
          </>
        );

      case "Customers":
        return (
          <>
            <PageHeader title="Customers" subtitle="Manage customer information and records." button="Add Customer" onClick={addCustomer} />
            {renderTable(
              ["Customer ID", "Full Name", "Email", "Contact Number", "Registered", "Account Status", "Action"],
              filtered(customers).map((c) => [
                c.id,
                <button key={`customer-name-${c.id}`} type="button" onClick={() => setCustomerProfileId(c.id)} className="font-medium hover:text-[#e6c568]">{c.name}</button>,
                c.email || "—",
                c.phone,
                c.registeredAt ? new Date(c.registeredAt).toLocaleDateString() : "—",
                c.accountStatus || "No account",
                <button key={`archive-customer-${c.id}`} onClick={() => void archiveItem(c.id, "customer").catch((error) => showToast(error.message))} className="min-h-9 border border-[#c9a227]/20 px-3 text-xs text-[#d3ccba] hover:border-[#c9a227]/50" title="Archive customer">Archive</button>,
              ])
            )}
          </>
        );

      case "Services":
        return (
          <>
            <PageHeader title="Beauty Services" subtitle="Manage services, prices, and durations." button="Add Service" onClick={addService} />
            {renderTable(
              ["Service ID", "Service Name", "Price", "Duration", "Availability", "Action"],
              filtered(services).map((s) => [
                s.id,
                <button key={`service-name-${s.id}`} type="button" onClick={() => { setActive("Appointments"); setSearch(s.name); }} className="font-medium hover:text-[#e6c568]">{s.name}</button>,
                `₱${s.price.toLocaleString("en-PH")}`,
                `${s.duration} minutes`,
                <StatusPill key={`service-status-${s.id}`} status={s.isAvailable ? "Available" : "Unavailable"} />,
                <button key={`archive-service-${s.id}`} onClick={() => void archiveItem(s.id, "service").catch((error) => showToast(error.message))} className="min-h-9 border border-[#c9a227]/20 px-3 text-xs text-[#d3ccba] hover:border-[#c9a227]/50">Archive</button>,
              ])
            )}
          </>
        );

      case "Staff":
        return (
          <>
            <PageHeader title="Staff Management" subtitle="Monitor staff information and attendance." button="Add Staff" onClick={addStaff} />
            {renderTable(
              ["Staff", "Position", "Services offered", "Today's appointments", "Next appointment", "Shift", "Attendance", "Update"],
              filtered(staff).map((s) => [
                <button key={`staff-profile-${s.id}`} type="button" onClick={() => setStaffProfileId(s.id)} className="text-left font-medium hover:text-[#e6c568]">{s.name}<span className="mt-1 block text-xs text-[#8f8b80]">View profile</span></button>,
                s.position,
                s.servicesOffered.length ? s.servicesOffered.map((serviceName) => <button key={serviceName} type="button" onClick={() => { setActive("Appointments"); setSearch(serviceName); }} className="mr-1 text-left text-xs text-[#d3ccba] hover:text-[#e6c568]">{serviceName}</button>) : "All services",
                s.todaysAppointmentsCount,
                s.nextAppointment ? <span>{s.nextAppointment.customer}<span className="block text-xs text-[#8f8b80]">{s.nextAppointment.date} {s.nextAppointment.time}</span></span> : "—",
                `${s.shiftStart}–${s.shiftEnd}`,
                <StatusPill key={`staff-attendance-${s.id}`} status={s.attendance} />,
                <select key={`staff-update-${s.id}`} value={s.attendance} onChange={(e) => void updateAttendance(s.id, e.target.value).catch((error) => showToast(error.message))} className="min-h-10 border border-[#b9a24c]/25 bg-[#171715] px-3 text-xs text-[#f2eee4]">
                  <option>Present</option>
                  <option>Absent</option>
                </select>,
              ])
            )}
          </>
        );

      case "Payments":
        return (
          <>
            <PageHeader title="Payments" subtitle="Every invoice belongs to an appointment. Only paid payments count as sales." button="Add Payment" onClick={addPayment} />
            <PaymentSummaryCards
              collected={summary.collected}
              pending={summary.pending}
              todaySales={summary.todaySales}
              onSelect={(status, todayOnly) => {
                setPaymentStatusFilter(status === "PAID" ? "PAID" : "OUTSTANDING");
                setPaymentDateFilter(todayOnly ? today : "");
              }}
            />
            <div className="mb-5 grid gap-3 sm:grid-cols-3">
              <select value={paymentStatusFilter} onChange={(event) => setPaymentStatusFilter(event.target.value)} className="border border-[#b9a24c]/25 bg-[#171715] px-4 py-3 text-sm text-[#f2eee4]" aria-label="Filter payments by status">
                <option value="">All statuses</option>
                {["UNPAID", "PENDING", "PAID", "FAILED", "REFUNDED"].map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
              <select value={paymentMethodFilter} onChange={(event) => setPaymentMethodFilter(event.target.value)} className="border border-[#b9a24c]/25 bg-[#171715] px-4 py-3 text-sm text-[#f2eee4]" aria-label="Filter payments by method">
                <option value="">All methods</option>
                {["CASH", "GCASH", "CARD"].map((method) => <option key={method} value={method}>{method}</option>)}
              </select>
              <input type="date" value={paymentDateFilter} onChange={(event) => setPaymentDateFilter(event.target.value)} className="border border-[#b9a24c]/25 bg-[#171715] px-4 py-3 text-sm text-[#f2eee4]" aria-label="Filter payments by date" />
            </div>
            {renderTable(
              ["Payment ID", "Customer", "Service", "Appointment", "Amount", "Method", "Status", "Action"],
              filteredPayments.map((p) => [
                <span key={`payment-id-${p.id}`} className="font-mono text-xs">#{p.id}</span>,
                <button key={`payment-customer-${p.id}`} type="button" onClick={() => setCustomerProfileId(p.customerId)} className="text-left hover:text-[#e6c568]">{p.customer}</button>,
                <button key={`payment-service-${p.id}`} type="button" onClick={() => { setActive("Appointments"); setSearch(p.service); }} className="text-left hover:text-[#e6c568]">{p.service}</button>,
                p.appointmentId ? (
                  <button key={`payment-appointment-${p.id}`} type="button" onClick={() => { setActive("Appointments"); setReservationDateFilter(p.appointmentDate ?? ""); setSearch(String(p.appointmentId)); }} className="text-left text-[#d3ccba] hover:text-[#e6c568]">
                    {p.appointmentDate} {p.appointmentTime}<span className="block text-xs text-[#8f8b80]">Appointment #{p.appointmentId}</span>
                  </button>
                ) : <span className="text-amber-200">Needs manual link</span>,
                <span key={`payment-amount-${p.id}`}>
                  {p.amount > 0 || p.complimentary
                    ? `₱${p.amount.toLocaleString("en-PH")}`
                    : <span className="text-amber-200">Price needs review</span>}
                  {p.amountNeedsRepair && <span className="mt-1 block text-[10px] text-amber-200">Restored from service price</span>}
                  {p.complimentary && <span className="mt-1 block text-[10px] text-[#8f8b80]">Complimentary</span>}
                </span>,
                p.method || "Not collected",
                <StatusPill key={`payment-status-${p.id}`} status={p.status} />,
                p.status === "PAID" ? (
                  <button key={`payment-receipt-${p.id}`} type="button" onClick={() => openPayment(p.id, p.appointmentId)} className="min-h-9 border border-[#c9a227]/25 px-3 text-xs text-[#e6c568] hover:bg-[#c9a227]/[0.06]">View Receipt</button>
                ) : ["UNPAID", "PENDING", "FAILED"].includes(p.status) && p.appointmentId ? (
                  <button key={`payment-collect-${p.id}`} type="button" onClick={() => openPayment(p.id, p.appointmentId)} className="admin-primary-button min-h-9 bg-gradient-to-r from-[#c9a227] to-[#e6c568] px-3 text-xs font-semibold text-[#171715]">Mark as Paid</button>
                ) : <span className="text-xs text-[#8f8b80]">Review link</span>,
              ])
            )}
          </>
        );

      default:
        return (
          <>
            <div className="mb-8">
              <p className="mb-2 text-[10px] font-semibold tracking-[0.24em] text-[#e6c568] uppercase">BINI Beauty Lounge</p>
              <div className="overflow-hidden">
                <motion.h2
                  initial={{ opacity: 0, y: reducedMotion ? 0 : 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: motionDuration.standard, ease: motionEase.entrance }}
                  className="font-serif text-4xl font-normal text-[#f2eee4]"
                >
                  Dashboard
                </motion.h2>
              </div>
              <motion.p
                initial={{ opacity: 0, y: reducedMotion ? 0 : 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: motionDuration.standard,
                  delay: 0.08,
                  ease: motionEase.entrance,
                }}
                className="mt-2 text-sm text-[#8f8b80]"
              >
                Your appointment, staff, and payment action center.
              </motion.p>
            </div>

            <NeedsAttentionPanel items={needsAttention} />

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {isLoading ? Array.from({ length: 4 }, (_, index) => (
                <div key={index} className="border border-[#c9a227]/20 bg-[#141414] p-5 sm:p-6">
                  <SkeletonShimmer className="mb-5 h-11 w-11" />
                  <SkeletonShimmer className="mb-3 h-3 w-2/3" />
                  <SkeletonShimmer className="h-8 w-1/2" />
                </div>
              )) : [
                { title: "Today's Appointments", value: todayAppointments.length, icon: CalendarDays, action: () => { selectModule("Appointments"); setReservationDateFilter("today"); setReservationStatusFilter(""); } },
                { title: "Total Customers", value: customers.length, icon: Users, action: () => selectModule("Customers") },
                { title: "Available Services", value: services.filter((service) => service.isAvailable !== false).length, icon: Scissors, action: () => selectModule("Services") },
                { title: "Total Sales", value: summary.collected, icon: PhilippinePeso, prefix: "₱", action: () => { selectModule("Payments"); setPaymentStatusFilter("PAID"); setPaymentDateFilter(""); } },
              ].map((stat, index) => (
                <StatCard
                  key={stat.title}
                  index={index}
                  label={stat.title}
                  icon={<stat.icon size={21} />}
                  value={<AnimatedNumber value={stat.value} prefix={"prefix" in stat ? stat.prefix : ""} />}
                  onClick={stat.action}
                />
              ))}
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <div className="border border-[#c9a227]/20 bg-[#141414] p-5 sm:p-6">
                <h3 className="mb-5 flex items-center gap-2 font-serif text-xl font-normal text-[#f2eee4]">
                  <Clock className="admin-icon-draw text-[#e6c568]" size={20} /> Today&apos;s Appointments
                </h3>
                {isLoading ? Array.from({ length: 3 }, (_, index) => (
                  <div key={index} className="border-b border-[#c9a227]/10 py-4">
                    <SkeletonShimmer className="mb-3 h-4 w-1/3" />
                    <SkeletonShimmer className="h-3 w-2/3" />
                  </div>
                )) : todayAppointments.length ? todayAppointments.map((a, index) => (
                  <ListItemReveal
                    key={a.id}
                    index={index}
                    className="admin-today-row flex items-center justify-between gap-3 border-b border-[#c9a227]/10 py-4 pl-4"
                  >
                    <div className="min-w-0 flex-1">
                      <button type="button" onClick={() => setCustomerProfileId(a.customerId)} className="break-words text-left font-semibold text-[#f2eee4] hover:text-[#e6c568]">{a.customer}</button>
                      <p className="mt-1 break-words text-sm text-[#8f8b80]">{a.service} · {a.time}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <StatusPill status={a.status} />
                        <StatusPill status={a.paymentStatus} />
                      </div>
                    </div>
                    {a.status === "COMPLETED" && a.paymentStatus !== "PAID" && (
                      <button type="button" onClick={() => openPayment(a.paymentId, a.id)} className="shrink-0 text-xs font-semibold text-[#e6c568] hover:text-[#f3df9e]">Collect now</button>
                    )}
                  </ListItemReveal>
                )) : (
                  <motion.div
                    animate={reducedMotion ? { opacity: 1 } : { y: [0, -4, 0], opacity: [0.82, 1, 0.82] }}
                    transition={{ duration: 5, repeat: reducedMotion ? 0 : Infinity, ease: "easeInOut" }}
                    className="flex flex-col items-center py-7 text-center text-[#8f8b80]"
                  >
                    <Scissors aria-hidden="true" size={26} strokeWidth={1.2} className="mb-3 text-[#c9a227]/70" />
                    <p className="text-sm">No more appointments today.</p>
                    <button type="button" onClick={addAppointment} className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#e6c568] hover:text-[#f3df9e]">Create appointment <ArrowUpRight size={13} /></button>
                  </motion.div>
                )}
              </div>

              <div className="border border-[#c9a227]/20 bg-[#141414] p-5 sm:p-6">
                <h3 className="mb-5 flex items-center gap-2 font-serif text-xl font-normal text-[#f2eee4]">
                  <TrendingUp className="admin-icon-draw text-[#e6c568]" size={20} /> Recent Payments
                </h3>
                {isLoading ? Array.from({ length: 3 }, (_, index) => (
                  <div key={index} className="border-b border-[#c9a227]/10 py-4">
                    <SkeletonShimmer className="mb-3 h-4 w-1/3" />
                    <SkeletonShimmer className="h-3 w-2/3" />
                  </div>
                )) : payments.slice(-5).reverse().map((p, index) => (
                  <ListItemReveal
                    key={p.id}
                    index={index}
                    highlight={paymentIds.added.includes(p.id)}
                    className="flex items-center justify-between gap-3 border-b border-[#c9a227]/10 py-4"
                  >
                    <div className="min-w-0 flex-1">
                      <button type="button" onClick={() => setCustomerProfileId(p.customerId)} className="break-words text-left font-semibold text-[#f2eee4] hover:text-[#e6c568]">{p.customer}</button>
                      <p className="mt-1 break-words text-sm text-[#8f8b80]">
                        {p.appointmentId ? <button type="button" onClick={() => { setActive("Appointments"); setSearch(String(p.appointmentId)); }} className="hover:text-[#e6c568]">{p.service} · {p.appointmentDate} {p.appointmentTime}</button> : p.service}
                      </p>
                      <div className="mt-2 flex gap-1.5"><StatusPill status={p.status} />{p.method && <span className="text-xs text-[#8f8b80]">{p.method}</span>}</div>
                    </div>
                    <span className={`shrink-0 font-serif text-lg font-bold text-[#e6c568] ${paymentIds.added.includes(p.id) ? "admin-amount-highlight" : ""}`}>
                      <AnimatedNumber value={p.amount} prefix="₱" />
                    </span>
                  </ListItemReveal>
                ))}
                {!isLoading && !payments.length && (
                  <p className="py-8 text-center text-sm text-[#8f8b80]">No payments recorded yet.</p>
                )}
              </div>
            </div>
          </>
        );
    }
  }

  return (
    <div
      className="admin-motion relative isolate min-h-screen min-w-0 overflow-x-hidden bg-[#0d0d0d] text-[#f2eee4]"
      style={motionStyle}
    >
      <AnimatePresence>
        {toast && (
          <NextStepToast
            key={toast.id}
            message={toast.message}
            actionLabel={toast.actionLabel}
            onAction={toast.onAction ? () => { toast.onAction?.(); dismissToast(); } : undefined}
            onDismiss={dismissToast}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {mobileMenu && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: motionDuration.micro }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm md:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Admin navigation"
            onClick={() => setMobileMenu(false)}
          >
            <motion.aside
              initial={{ opacity: 0, scale: reducedMotion ? 1 : 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: reducedMotion ? 1 : 0.96 }}
              transition={reducedMotion ? { duration: motionDuration.micro } : motionSpring}
              className="h-full w-72 max-w-[85vw] overflow-y-auto border-r border-[#c9a227]/20 bg-[#0d0d0d] p-5 sm:p-6"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                className="mb-6 inline-flex h-11 w-11 items-center justify-center text-[#e6c568] transition-colors hover:bg-white/5"
                onClick={() => setMobileMenu(false)}
                aria-label="Close admin navigation"
              >
                <X />
              </button>
              <Sidebar
                navigation={navigation}
                active={active}
                layoutId="admin-nav-mobile"
                setActive={(name) => {
                  selectModule(name);
                  setMobileMenu(false);
                }}
              />
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      <aside className="fixed left-0 top-0 z-10 hidden h-screen w-64 flex-col overflow-y-auto border-r border-[#c9a227]/20 bg-[#0d0d0d] p-6 md:flex">
        <Brand />
        <Sidebar navigation={navigation} active={active} layoutId="admin-nav-desktop" setActive={selectModule} />
        <div className="mt-auto border-t border-[#c9a227]/20 pt-5 text-xs text-[#8f8b80]">BINI Beauty Lounge © 2026</div>
      </aside>

      <main className="relative z-10 min-h-screen min-w-0 p-4 sm:p-6 md:ml-64 lg:p-10">
        <header className="mb-6 flex items-center justify-between gap-3 sm:mb-8 sm:gap-4">
          <button className="inline-flex h-11 w-11 shrink-0 items-center justify-center text-[#e6c568] transition-colors hover:bg-white/5 md:hidden" onClick={() => setMobileMenu(true)} aria-label="Open admin navigation" aria-expanded={mobileMenu}>
            <Menu />
          </button>
          <div className="hidden sm:block">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#8f8b80] uppercase">BINI Beauty Lounge / Management</p>
          </div>
          <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
            <motion.div
              aria-hidden="true"
              whileHover={reducedMotion ? undefined : { boxShadow: "0 0 0 5px rgb(201 162 39 / 10%), 0 0 22px rgb(201 162 39 / 22%)" }}
              whileTap={reducedMotion ? undefined : { scale: 0.96 }}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#c9a227]/50 bg-[#c9a227]/10 font-serif font-bold text-[#e6c568]"
            >
              A
            </motion.div>
            <div>
              <p className="text-sm font-bold text-[#f2eee4]">Administrator</p>
              <p className="text-xs text-[#8f8b80]">System Admin</p>
            </div>
            <button type="button" onClick={handleLogout} title="Sign out" aria-label="Sign out" className="ml-1 inline-flex h-10 w-10 shrink-0 items-center justify-center text-[#8f8b80] transition-colors hover:bg-red-500/10 hover:text-red-300 sm:ml-2">
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <div className="mb-3 flex items-center justify-between gap-3">
          <nav aria-label="Breadcrumb" className="text-xs text-[#8f8b80]">
            <button type="button" onClick={() => selectModule("Dashboard")} className="hover:text-[#e6c568]">Dashboard</button>
            {active !== "Dashboard" && <><span className="mx-2">/</span><span className="text-[#d3ccba]">{active}</span></>}
          </nav>
          {active !== "Dashboard" && (
            <button type="button" onClick={() => selectModule("Dashboard")} className="text-xs text-[#aaa391] underline decoration-[#aaa391]/40 underline-offset-4 hover:text-[#e6c568]">Back to dashboard</button>
          )}
        </div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          {active !== "Dashboard" && (
            <div className="flex w-full min-w-0 items-center gap-2 border border-[#c9a227]/25 bg-[#141414] px-3 py-3 sm:w-80 sm:px-4">
              <Search size={18} className="shrink-0 text-[#8f8b80]" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={`Search ${active.toLowerCase()}...`} aria-label={`Search ${active.toLowerCase()}`} className="min-w-0 w-full bg-transparent text-sm text-[#f2eee4] outline-none placeholder:text-[#8f8b80]" />
            </div>
          )}
          {active === "Dashboard" && (
            <span className="max-w-full break-words text-sm text-[#b9b4a5]">{currentDate}</span>
          )}
        </div>
        {databaseError && (
          <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            <span>Dashboard data could not refresh: {databaseError}</span>
            <button type="button" onClick={() => { setIsLoading(true); void refreshDatabase().catch((error) => { setDatabaseError(error.message); setIsLoading(false); }); }} className="underline underline-offset-4">Retry</button>
          </div>
        )}

        <section aria-busy={isLoading}>
          <PageTransition pageKey={active}>{renderContent()}</PageTransition>
        </section>
      </main>
      {appointmentDialog.open && (
        <AppointmentDialog
          key={`${appointmentDialog.mode}-${appointmentDialog.appointment?.id ?? "new"}`}
          open
          mode={appointmentDialog.mode}
          appointment={appointmentDialog.appointment}
          customers={customers}
          services={services}
          staff={staff}
          today={today}
          onClose={() => setAppointmentDialog((current) => ({ ...current, open: false }))}
          onSubmit={saveAppointment}
        />
      )}
      {paymentDrawer.open && (
        <PaymentDrawer
          key={`${paymentDrawer.paymentId ?? "new"}-${paymentDrawer.appointmentId ?? "choose"}`}
          open
          paymentId={paymentDrawer.paymentId}
          appointmentId={paymentDrawer.appointmentId}
          appointments={appointments}
          payments={payments}
          customers={customers}
          services={services}
          staff={staff}
          onClose={() => setPaymentDrawer({ open: false, paymentId: null, appointmentId: null })}
          onCreateInvoice={createInvoice}
          onCreateWalkIn={createWalkIn}
          onMarkPaid={markPaymentPaid}
        />
      )}
      {confirmation && (
        <ConfirmDialog
          key={confirmation.title}
          open
          title={confirmation.title}
          message={confirmation.message}
          confirmLabel={confirmation.confirmLabel}
          destructive={confirmation.destructive}
          reasonRequired={confirmation.reasonRequired}
          requiresComplimentary={confirmation.requiresComplimentary}
          onCancel={() => setConfirmation(null)}
          onConfirm={async (reason, note, complimentary) => {
            try {
              await confirmation.onConfirm(reason, note, complimentary);
            } catch (error) {
              showToast(error instanceof Error ? error.message : "The action could not be completed.");
            }
          }}
        />
      )}
      {attendanceWarning && (
        <AttendanceWarningDialog
          open
          staffMember={staff.find((member) => member.id === attendanceWarning.staffId) ?? null}
          appointments={attendanceWarning.appointments}
          staff={staff}
          today={today}
          onCancel={() => setAttendanceWarning(null)}
          onConfirmAbsent={confirmStaffAbsent}
          onReassign={async (appointmentId, staffId) => {
            await runDatabaseAction("reassignAppointment", { id: appointmentId, staffId });
            showToast("Appointment reassigned.");
          }}
          onReschedule={async (appointmentId, date, time) => {
            await runDatabaseAction("rescheduleAppointment", { id: appointmentId, date, time });
            showToast("Appointment rescheduled.");
          }}
        />
      )}
      <StaffProfile
        open={staffProfileId !== null}
        staffMember={staff.find((member) => member.id === staffProfileId) ?? null}
        onClose={() => setStaffProfileId(null)}
        onAttendanceChange={(status) => {
          if (staffProfileId) void updateAttendance(staffProfileId, status).catch((error) => showToast(error.message));
        }}
        onTimeOut={() => {
          if (staffProfileId) void runDatabaseAction("updateTimeOut", { id: staffProfileId }).then(() => showToast("Clock-out time recorded.")).catch((error) => showToast(error.message));
        }}
      />
      <CustomerProfile
        open={customerProfileId !== null}
        customer={customers.find((customer) => customer.id === customerProfileId) ?? null}
        appointments={appointments}
        payments={payments}
        onClose={() => setCustomerProfileId(null)}
        onOpenAppointment={(appointmentId) => {
          setCustomerProfileId(null);
          setActive("Appointments");
          setSearch(String(appointmentId));
        }}
      />
    </div>
  );
}

function Brand() {
  const reducedMotion = useReducedMotion();

  return (
    <div className="mb-10 border-b border-[#c9a227]/20 pb-6">
      <motion.div
        animate={reducedMotion ? { opacity: 1 } : {
          opacity: [0.72, 1, 0.72],
          boxShadow: [
            "0 0 0 rgb(201 162 39 / 0%)",
            "0 0 18px rgb(201 162 39 / 18%)",
            "0 0 0 rgb(201 162 39 / 0%)",
          ],
        }}
        transition={{ duration: motionDuration.ambient, repeat: reducedMotion ? 0 : Infinity, ease: "easeInOut" }}
        className="mb-2 flex h-10 w-10 items-center justify-center rounded-full border border-[#c9a227]/50 font-serif text-sm text-[#e6c568]"
      >
        B
      </motion.div>
      <h1 className="font-serif text-xl font-bold tracking-[0.12em] text-[#e6c568]">BINI&apos;S</h1>
      <p className="mt-1 text-[9px] tracking-[0.28em] text-[#8f8b80]">BEAUTY LOUNGE</p>
    </div>
  );
}

function Sidebar({
  navigation,
  active,
  layoutId,
  setActive,
}: {
  navigation: { name: string; icon: LucideIcon; badge?: number }[];
  active: string;
  layoutId: string;
  setActive: (name: string) => void;
}) {
  return (
    <nav aria-label="Admin sections" className="space-y-2">
      {navigation.map((item, index) => (
        <SidebarItem
          key={item.name}
          name={item.name}
          icon={item.icon}
          active={active === item.name}
          index={index}
          layoutId={layoutId}
          badge={item.badge}
          onSelect={setActive}
        />
      ))}
    </nav>
  );
}

function PageHeader({
  title,
  subtitle,
  button,
  onClick,
}: {
  title: string;
  subtitle: string;
  button: string;
  onClick: () => void;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
      <div>
        <p className="mb-2 text-[10px] font-semibold tracking-[0.24em] text-[#d0b442] uppercase">BINI Beauty Lounge</p>
        <h2 className="font-serif text-3xl font-normal text-[#f2eee4]">{title}</h2>
        <p className="mt-2 text-sm text-[#8f8b80]">{subtitle}</p>
      </div>
      <button onClick={onClick} className="admin-primary-button flex items-center gap-2 bg-gradient-to-r from-[#c9a227] to-[#e6c568] px-4 py-3 text-sm font-bold text-[#171715] hover:brightness-105 active:scale-[0.97]">
        <Plus size={18} /> {button}
      </button>
    </div>
  );
}
