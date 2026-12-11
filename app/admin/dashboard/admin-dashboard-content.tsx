"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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
  Trash2,
  CheckCircle,
  Clock,
  TrendingUp,
  PhilippinePeso,
  LogOut,
  Pencil,
  type LucideIcon,
} from "lucide-react";

type Customer = {
  id: number;
  name: string;
  phone: string;
  email?: string | null;
  registeredAt?: string | null;
  accountStatus?: string;
};

type Service = {
  id: number;
  name: string;
  price: number;
  duration: number;
};

type Staff = {
  id: number;
  name: string;
  position: string;
  attendance: string;
};

type Appointment = {
  id: number;
  reservationId?: string;
  customer: string;
  email?: string | null;
  phone?: string;
  service: string;
  staff: string;
  date: string;
  time: string;
  guests?: number;
  tablePreference?: string | null;
  notes?: string | null;
  submittedAt?: string;
  status: string;
};

type Payment = {
  id: number;
  customer: string;
  amount: number;
  method: string;
  status: string;
};

export default function AdminDashboardContent() {
  const router = useRouter();
  const [active, setActive] = useState("Dashboard");
  const [search, setSearch] = useState("");
  const [reservationDateFilter, setReservationDateFilter] = useState("");
  const [reservationStatusFilter, setReservationStatusFilter] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [currentDate, setCurrentDate] = useState("");
  const [today, setToday] = useState("");
  const [databaseError, setDatabaseError] = useState("");

  const [customers, setCustomers] = useState<Customer[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  async function refreshDatabase() {
    const response = await fetch("/api/admin/dashboard", { cache: "no-store" });
    if (!response.ok) throw new Error("Unable to load database records");
    const data = await response.json();
    setCustomers(data.customers);
    setServices(data.services);
    setStaff(data.staff);
    setAppointments(data.appointments);
    setPayments(data.payments);
    setToday(data.today);
    setCurrentDate(data.currentDate);
    setDatabaseError("");
  }

  async function runDatabaseAction(action: string, payload: Record<string, unknown>) {
    const response = await fetch("/api/dashboard", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, payload }),
    });
    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || "Database operation failed");
    }
    await refreshDatabase();
  }

  useEffect(() => {
    const refresh = () => refreshDatabase().catch((error) => {
      setDatabaseError(error.message);
    });
    refresh();
    const interval = window.setInterval(refresh, 10000);
    return () => window.clearInterval(interval);
  }, []);

  const todayAppointments = appointments.filter(
    (a) => a.date === today
  );

  const totalSales = payments
    .filter((p) => p.status === "Paid")
    .reduce((sum, p) => sum + p.amount, 0);

  const navigation = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Appointments", icon: CalendarDays },
    { name: "Customers", icon: Users },
    { name: "Services", icon: Scissors },
    { name: "Staff", icon: UserRound },
    { name: "Payments", icon: Wallet },
  ];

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
    if (!customers.length || !services.length || !staff.length) {
      window.alert("Add customers, services, and staff first.");
      return;
    }

    const customer = window.prompt(
      "Customer name:\n" + customers.map((c) => c.name).join("\n")
    );
    if (!customer || !customers.some((c) => c.name === customer)) {
      window.alert("Select a valid customer name.");
      return;
    }

    const service = window.prompt(
      "Service name:\n" + services.map((s) => s.name).join("\n")
    );
    if (!service || !services.some((s) => s.name === service)) {
      window.alert("Select a valid service.");
      return;
    }

    const staffName = window.prompt(
      "Staff name:\n" + staff.map((s) => s.name).join("\n")
    );
    if (!staffName || !staff.some((s) => s.name === staffName)) {
      window.alert("Select a valid staff member.");
      return;
    }

    const date = window.prompt("Appointment date (YYYY-MM-DD):", today);
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return;

    const time = window.prompt("Appointment time (HH:MM):", "09:00");
    if (!time || !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return;

    runDatabaseAction("addAppointment", { customer, service, staff: staffName, date, time })
      .catch((error) => window.alert(error.message));
  }

  function completeAppointment(appointment: Appointment) {
    if (appointment.status !== "PENDING" && appointment.status !== "CONFIRMED") return;

    runDatabaseAction("completeAppointment", { id: appointment.id })
      .catch((error) => window.alert(error.message));
  }

  function addPayment() {
    const customer = window.prompt(
      "Enter customer name:\n" + customers.map((c) => c.name).join("\n")
    );
    if (!customer || !customers.some((c) => c.name === customer)) return;

    const amount = Number(window.prompt("Enter payment amount:"));
    if (!Number.isFinite(amount) || amount <= 0) return;

    const method = window.prompt("Payment method: Cash or GCash");
    if (!method || !["cash", "gcash"].includes(method.toLowerCase())) {
      window.alert("Choose Cash or GCash.");
      return;
    }

    runDatabaseAction("addPayment", {
      customer,
      amount,
      method: method.toLowerCase() === "cash" ? "Cash" : "GCash",
    }).catch((error) => window.alert(error.message));
  }

  function removeItem(id: number, type: "customer" | "service" | "staff" | "appointment") {
    if (window.confirm("Are you sure you want to delete this record?")) {
      runDatabaseAction("remove", { id, type })
        .catch((error) => window.alert(error.message));
    }
  }

  function updatePayment(id: number) {
    runDatabaseAction("updatePayment", { id })
      .catch((error) => window.alert(error.message));
  }

  function updateAttendance(id: number, attendance: string) {
    runDatabaseAction("updateAttendance", { id, attendance })
      .catch((error) => window.alert(error.message));
  }

  function updateAppointmentStatus(id: number, status: "CONFIRMED" | "REJECTED" | "CANCELLED" | "COMPLETED") {
    runDatabaseAction("updateAppointmentStatus", { id, status })
      .catch((error) => window.alert(error.message));
  }

  function editReservation(appointment: Appointment) {
    const date = window.prompt("Reservation date (YYYY-MM-DD):", appointment.date);
    if (!date) return;
    const time = window.prompt("Reservation time (HH:MM):", appointment.time);
    if (!time) return;
    const guests = Number(window.prompt("Number of guests:", String(appointment.guests ?? 1)));
    if (!Number.isInteger(guests) || guests < 1 || guests > 6) {
      window.alert("Enter a guest count from 1 to 6.");
      return;
    }
    const tablePreference = window.prompt("Table preference:", appointment.tablePreference ?? "");
    if (tablePreference === null) return;
    const notes = window.prompt("Special requests:", appointment.notes ?? "");
    if (notes === null) return;
    runDatabaseAction("updateReservationDetails", {
      id: appointment.id,
      date,
      time,
      guests,
      tablePreference,
      notes,
    }).catch((error) => window.alert(error.message));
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
    (!reservationDateFilter || appointment.date === reservationDateFilter) &&
    (!reservationStatusFilter || appointment.status === reservationStatusFilter)
  );

  const cardClass =
    "rounded-2xl border border-[#1d2a3a] bg-[#111a27] p-4 shadow-[0_18px_45px_rgba(0,0,0,.18)] sm:p-6";

  const statusClass = (status: string) => {
    if (status === "COMPLETED" || status === "CONFIRMED" || status === "Paid" || status === "Present")
      return "bg-green-100 text-green-700";

    if (status === "Absent" || status === "CANCELLED" || status === "REJECTED")
      return "bg-red-100 text-red-700";

    return "bg-yellow-100 text-yellow-700";
  };

  function renderTable(
    headers: string[],
    rows: React.ReactNode[][]
  ) {
    return (
      <>
        <div className="space-y-3 xl:hidden">
          {rows.length ? rows.map((row, index) => (
            <article key={`record-card-${index}`} className="rounded-xl border border-[#263449] bg-[#111a27] p-4">
              <dl className="divide-y divide-[#263449]">
                {row.map((cell, cellIndex) => (
                  <div key={`${index}-${cellIndex}`} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                    <dt className="w-24 shrink-0 pt-0.5 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8994a4]">
                      {headers[cellIndex]}
                    </dt>
                    <dd className="m-0 min-w-0 flex-1 break-words text-xs text-[#dfe5ec]">
                      {cell}
                    </dd>
                  </div>
                ))}
              </dl>
            </article>
          )) : (
            <p className="rounded-xl border border-[#263449] bg-[#111a27] px-4 py-10 text-center text-sm text-gray-400">
              No records found.
            </p>
          )}
        </div>

        <div className="hidden overflow-x-auto rounded-xl border border-[#263449] bg-[#111a27] xl:block">
          <table className="w-full min-w-max text-left text-sm text-[#dfe5ec]">
            <thead>
              <tr className="border-b border-[#263449] bg-[#151f2d] text-[#8994a4]">
                {headers.map((header) => (
                  <th key={header} className="whitespace-nowrap px-4 py-4 text-[11px] font-semibold tracking-[0.08em] uppercase">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length ? rows.map((row, index) => (
                <tr key={index} className="border-b border-[#263449] transition hover:bg-[#c9a64e]/[0.04]">
                  {row.map((cell, i) => (
                    <td key={i} className="whitespace-nowrap px-4 py-4">
                      {cell}
                    </td>
                  ))}
                </tr>
              )) : (
                <tr>
                  <td colSpan={headers.length} className="py-10 text-center text-gray-400">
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
              title="Reservations"
              subtitle="Live reservations from the shared database. Updates refresh automatically."
              button="New Appointment"
              onClick={addAppointment}
            />
            <div className="mb-5 grid gap-3 sm:grid-cols-2">
              <input type="date" value={reservationDateFilter} onChange={(event) => setReservationDateFilter(event.target.value)} className="rounded-lg border border-[#263449] bg-[#111a27] px-4 py-3 text-sm text-white outline-none focus:border-[#c9a64e]" aria-label="Filter by reservation date" />
              <select value={reservationStatusFilter} onChange={(event) => setReservationStatusFilter(event.target.value)} className="rounded-lg border border-[#263449] bg-[#111a27] px-4 py-3 text-sm text-white outline-none focus:border-[#c9a64e]" aria-label="Filter by status">
                <option value="">All statuses</option>
                {["PENDING", "CONFIRMED", "REJECTED", "CANCELLED", "COMPLETED"].map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </div>
            {renderTable(
              ["Reservation ID", "Customer", "Email", "Contact", "Date", "Time", "Guests", "Table", "Requests", "Submitted", "Status", "Actions"],
              filteredAppointments.map((a) => [
                a.reservationId || `#${a.id}`,
                <div key={`reservation-customer-${a.id}`}><p>{a.customer}</p><p className="mt-1 text-[10px] text-[#8994a4]">{a.service}</p></div>,
                a.email || "—",
                a.phone || "—",
                a.date,
                a.time,
                a.guests ?? 1,
                a.tablePreference || "No preference",
                a.notes || "—",
                a.submittedAt ? new Date(a.submittedAt).toLocaleString() : "—",
                <span key={`reservation-status-${a.id}`} className={`rounded-full px-3 py-1 text-xs ${statusClass(a.status)}`}>{a.status}</span>,
                <div key={`reservation-actions-${a.id}`} className="flex min-w-24 flex-wrap gap-1">
                  {a.status === "PENDING" && (
                    <>
                      <button key="confirm" onClick={() => updateAppointmentStatus(a.id, "CONFIRMED")} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-green-400 transition hover:bg-green-500/10" title="Confirm reservation" aria-label="Confirm reservation">
                        <CheckCircle size={18} />
                      </button>
                      <button key="reject" onClick={() => updateAppointmentStatus(a.id, "REJECTED")} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-red-400 transition hover:bg-red-500/10" title="Reject reservation" aria-label="Reject reservation">
                        <X size={18} />
                      </button>
                    </>
                  )}
                  {a.status === "CONFIRMED" && (
                    <>
                    <button key="cancel" onClick={() => updateAppointmentStatus(a.id, "CANCELLED")} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-orange-300 transition hover:bg-orange-500/10" title="Cancel reservation" aria-label="Cancel reservation">
                      <X size={18} />
                    </button>
                    <button key="complete" onClick={() => completeAppointment(a)} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-green-400 transition hover:bg-green-500/10" title="Mark completed" aria-label="Mark appointment completed">
                      <CheckCircle size={18} />
                    </button>
                    </>
                  )}
                  {a.status === "PENDING" || a.status === "CONFIRMED" ? (
                    <button key="edit" onClick={() => editReservation(a)} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[#d0b442] transition hover:bg-[#c9a64e]/10" title="Edit reservation details" aria-label="Edit reservation details">
                      <Pencil size={18} />
                    </button>
                  ) : null}
                </div>,
              ])
            )}
          </>
        );

      case "Customers":
        return (
          <>
            <PageHeader title="Customers" subtitle="Manage customer information and records." button="Add Customer" onClick={addCustomer} />
            {renderTable(
              ["Customer ID", "Full Name", "Gmail Address", "Contact Number", "Registered", "Account Status", "Action"],
              filtered(customers).map((c) => [
                c.id,
                c.name,
                c.email || "—",
                c.phone,
                c.registeredAt ? new Date(c.registeredAt).toLocaleDateString() : "—",
                c.accountStatus || "No account",
                <button key={`remove-customer-${c.id}`} onClick={() => removeItem(c.id, "customer")} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-red-400 transition hover:bg-red-500/10" title="Delete customer" aria-label={`Delete ${c.name}`}><Trash2 size={18} /></button>,
              ])
            )}
          </>
        );

      case "Services":
        return (
          <>
            <PageHeader title="Beauty Services" subtitle="Manage services, prices, and durations." button="Add Service" onClick={addService} />
            {renderTable(
              ["Service ID", "Service Name", "Price", "Duration", "Action"],
              filtered(services).map((s) => [
                s.id,
                s.name,
                `₱${s.price.toLocaleString("en-PH")}`,
                `${s.duration} minutes`,
                <button key={`remove-service-${s.id}`} onClick={() => removeItem(s.id, "service")} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-red-400 transition hover:bg-red-500/10" title="Delete service" aria-label={`Delete ${s.name}`}><Trash2 size={18} /></button>,
              ])
            )}
          </>
        );

      case "Staff":
        return (
          <>
            <PageHeader title="Staff Management" subtitle="Monitor staff information and attendance." button="Add Staff" onClick={addStaff} />
            {renderTable(
              ["Staff ID", "Staff Name", "Position", "Attendance", "Update"],
              filtered(staff).map((s) => [
                s.id,
                s.name,
                s.position,
                <span key={`staff-attendance-${s.id}`} className={`rounded-full px-3 py-1 text-xs ${statusClass(s.attendance)}`}>{s.attendance}</span>,
                <select key={`staff-update-${s.id}`} value={s.attendance} onChange={(e) => updateAttendance(s.id, e.target.value)} className="min-h-10 rounded-lg border border-[#263449] bg-[#111a27] px-3 text-xs text-white">
                  <option>Present</option>
                  <option>Absent</option>
                  <option>Leave</option>
                </select>,
              ])
            )}
          </>
        );

      case "Payments":
        return (
          <>
            <PageHeader title="Payments" subtitle="Monitor cash and GCash transactions." button="Add Payment" onClick={addPayment} />
            {renderTable(
              ["Payment ID", "Customer", "Amount", "Method", "Status", "Action"],
              filtered(payments).map((p) => [
                p.id,
                p.customer,
                `₱${p.amount.toLocaleString("en-PH")}`,
                p.method,
                <span key={`payment-status-${p.id}`} className={`rounded-full px-3 py-1 text-xs ${statusClass(p.status)}`}>{p.status}</span>,
                p.status === "Pending" ? (
                  <button key={`payment-update-${p.id}`} onClick={() => updatePayment(p.id)} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-green-400 transition hover:bg-green-500/10" title="Mark as paid" aria-label={`Mark payment ${p.id} as paid`}><CheckCircle size={19} /></button>
                ) : "Paid",
              ])
            )}
          </>
        );

      default:
        return (
          <>
            <div className="mb-8">
              <p className="mb-2 text-[10px] font-semibold tracking-[0.24em] text-[#c9a64e] uppercase">BINI Beauty Lounge</p>
              <h2 className="font-serif text-4xl font-normal text-white">Dashboard</h2>
              <p className="mt-2 text-sm text-[#8994a4]">Welcome to BINI Beauty Lounge Management System.</p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
              {[
                { title: "Today's Appointments", value: todayAppointments.length, icon: CalendarDays },
                { title: "Total Customers", value: customers.length, icon: Users },
                { title: "Available Services", value: services.length, icon: Scissors },
                { title: "Total Sales", value: `₱${totalSales.toLocaleString("en-PH")}`, icon: PhilippinePeso },
              ].map((stat) => (
                <div key={stat.title} className={cardClass}>
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-lg border border-[#c9a64e]/30 bg-[#c9a64e]/10 text-[#d6b85e]">
                    <stat.icon size={21} />
                  </div>
                  <p className="text-[11px] font-semibold tracking-[0.12em] text-[#8994a4] uppercase">{stat.title}</p>
                  <h3 className="mt-2 break-words font-serif text-2xl font-normal text-white sm:text-3xl">{stat.value}</h3>
                </div>
              ))}
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
              <div className={cardClass}>
                <h3 className="mb-5 flex items-center gap-2 font-serif text-xl font-normal text-white">
                  <Clock className="text-[#c9a64e]" size={20} /> Today&apos;s Appointments
                </h3>
                {todayAppointments.length ? todayAppointments.map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-3 border-b border-[#263449] py-4">
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-semibold text-white">{a.customer}</p>
                      <p className="mt-1 break-words text-sm text-[#8994a4]">{a.service} · {a.time}</p>
                    </div>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-xs ${statusClass(a.status)}`}>{a.status}</span>
                  </div>
                )) : <p className="py-8 text-center text-[#8994a4]">No appointments today.</p>}
              </div>

              <div className={cardClass}>
                <h3 className="mb-5 flex items-center gap-2 font-serif text-xl font-normal text-white">
                  <TrendingUp className="text-[#c9a64e]" size={20} /> Recent Payments
                </h3>
                {payments.slice(-5).reverse().map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 border-b border-[#263449] py-4">
                    <div className="min-w-0 flex-1">
                      <p className="break-words font-semibold text-white">{p.customer}</p>
                      <p className="mt-1 break-words text-sm text-[#8994a4]">{p.method} · {p.status}</p>
                    </div>
                    <span className="shrink-0 font-serif text-lg font-bold text-[#d6b85e]">₱{p.amount.toLocaleString("en-PH")}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        );
    }
  }

  return (
    <div className="min-h-screen min-w-0 overflow-x-hidden bg-[#0d1520] text-[#eef1f5]">

      {mobileMenu && (
        <div className="fixed inset-0 z-50 bg-black/60 md:hidden" role="dialog" aria-modal="true" aria-label="Admin navigation" onClick={() => setMobileMenu(false)}>
          <aside className="h-full w-72 max-w-[85vw] overflow-y-auto border-r border-[#263449] bg-[#101924] p-5 sm:p-6" onClick={(e) => e.stopPropagation()}>
            <button className="mb-6 inline-flex h-11 w-11 items-center justify-center rounded-lg text-[#c9a64e] hover:bg-white/5" onClick={() => setMobileMenu(false)} aria-label="Close admin navigation"><X /></button>
            <Sidebar navigation={navigation} active={active} setActive={(name) => {
              setActive(name);
              setMobileMenu(false);
            }} />
          </aside>
        </div>
      )}

      <aside className="fixed left-0 top-0 hidden h-screen w-64 flex-col overflow-y-auto border-r border-[#263449] bg-[#101924] p-6 md:flex">
        <Brand />
        <Sidebar navigation={navigation} active={active} setActive={setActive} />
        <div className="mt-auto border-t border-[#263449] pt-5 text-xs text-[#6e7a8b]">BINI Beauty Lounge © 2026</div>
      </aside>

      <main className="min-h-screen min-w-0 p-4 sm:p-6 md:ml-64 lg:p-10">
        <header className="mb-6 flex items-center justify-between gap-3 sm:mb-8 sm:gap-4">
          <button className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[#c9a64e] transition hover:bg-white/5 md:hidden" onClick={() => setMobileMenu(true)} aria-label="Open admin navigation" aria-expanded={mobileMenu}>
            <Menu />
          </button>
          <div className="hidden sm:block">
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#7f8998] uppercase">BINI Beauty Lounge / Management</p>
          </div>
          <div className="ml-auto flex min-w-0 items-center gap-2 sm:gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#c9a64e] bg-[#c9a64e]/10 font-serif font-bold text-[#d6b85e]">A</div>
            <div>
              <p className="text-sm font-bold text-white">Administrator</p>
              <p className="text-xs text-[#7f8998]">System Admin</p>
            </div>
            <button type="button" onClick={handleLogout} title="Sign out" aria-label="Sign out" className="ml-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[#8994a4] transition hover:bg-red-500/10 hover:text-red-300 sm:ml-2">
              <LogOut size={18} />
            </button>
          </div>
        </header>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex w-full min-w-0 items-center gap-2 rounded-lg border border-[#263449] bg-[#111a27] px-3 py-3 sm:w-80 sm:px-4">
            <Search size={18} className="shrink-0 text-[#7f8998]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={active === "Appointments" ? "Search by customer or reservation ID..." : "Search records..."} className="min-w-0 w-full bg-transparent text-sm text-white outline-none placeholder:text-[#69758a]" />
          </div>
          {active === "Dashboard" && (
            <span className="max-w-full break-words text-sm text-[#9aa5b5]">{currentDate}</span>
          )}
        </div>
        {databaseError && (
          <p role="alert" className="mb-5 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            Reservation data could not refresh: {databaseError}
          </p>
        )}

        <section className="min-h-[320px] md:min-h-[500px]">
          {renderContent()}
        </section>
      </main>
    </div>
  );
}

function Brand() {
  return (
    <div className="mb-12 border-b border-[#263449] pb-6">
      <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-full border border-[#c9a64e] font-serif text-sm text-[#d6b85e]">B</div>
      <h1 className="font-serif text-xl font-bold tracking-[0.12em] text-[#d6b85e]">BINI&apos;S</h1>
      <p className="mt-1 text-[9px] tracking-[0.28em] text-[#7f8998]">BEAUTY LOUNGE</p>
    </div>
  );
}

function Sidebar({
  navigation,
  active,
  setActive,
}: {
  navigation: { name: string; icon: LucideIcon }[];
  active: string;
  setActive: (name: string) => void;
}) {
  return (
    <nav className="space-y-2">
      {navigation.map((item) => {
        const Icon = item.icon;
        return (
          <button
            key={item.name}
            type="button"
            onClick={() => setActive(item.name)}
            aria-current={active === item.name ? "page" : undefined}
            className={`flex w-full items-center gap-3 border-l-2 px-4 py-3 text-left text-sm font-semibold transition ${
              active === item.name
                ? "border-[#c9a64e] bg-[#c9a64e]/10 text-[#d6b85e]"
                : "border-transparent text-[#8894a5] hover:border-[#5f6b7b] hover:bg-white/[0.03] hover:text-white"
            }`}
          >
            <Icon size={19} />
            {item.name}
          </button>
        );
      })}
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
        <p className="mb-2 text-[10px] font-semibold tracking-[0.24em] text-[#c9a64e] uppercase">BINI Beauty Lounge</p>
        <h2 className="font-serif text-3xl font-normal text-white">{title}</h2>
        <p className="mt-2 text-sm text-[#8994a4]">{subtitle}</p>
      </div>
      <button onClick={onClick} className="flex items-center gap-2 rounded-lg bg-[#c9a64e] px-4 py-3 text-sm font-bold text-[#101821] hover:bg-[#dabd70]">
        <Plus size={18} /> {button}
      </button>
    </div>
  );
}
