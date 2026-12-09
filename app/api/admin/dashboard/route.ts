import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [customers, services, staff, appointments, payments] = await Promise.all([
    prisma.customer.findMany({ orderBy: { id: "asc" } }),
    prisma.service.findMany({ orderBy: { id: "asc" } }),
    prisma.staff.findMany({ orderBy: { id: "asc" } }),
    prisma.appointment.findMany({
      include: { customer: true, service: true, staff: true },
      orderBy: [{ date: "asc" }, { time: "asc" }],
    }),
    prisma.payment.findMany({
      include: { customer: true },
      orderBy: { id: "asc" },
    }),
  ]);

  return NextResponse.json({
    today: new Date().toLocaleDateString("en-CA"),
    currentDate: new Date().toLocaleDateString("en-PH", { dateStyle: "full" }),
    customers,
    services,
    staff,
    appointments: appointments.map((appointment) => ({
      id: appointment.id,
      reservationId: appointment.reservationCode ?? `BINI-${appointment.date.slice(0, 4)}-${String(appointment.id).padStart(4, "0")}`,
      customer: appointment.customer.name,
      email: appointment.customer.email,
      phone: appointment.customer.phone,
      service: appointment.service?.name ?? "General Appointment",
      staff: appointment.staff?.name ?? "Unassigned",
      date: appointment.date,
      time: appointment.time,
      guests: appointment.guests,
      tablePreference: appointment.tablePreference,
      notes: appointment.notes,
      submittedAt: appointment.submittedAt.toISOString(),
      status: normalizeStatus(appointment.status),
    })),
    payments: payments.map((payment) => ({
      id: payment.id,
      customer: payment.customer.name,
      amount: payment.amount,
      method: payment.method,
      status: payment.status,
    })),
  });
}

function normalizeStatus(status: string) {
  const normalized = status.toUpperCase();
  if (normalized === "APPROVED") return "CONFIRMED";
  if (normalized === "REJECTED" || normalized === "CANCELLED" || normalized === "COMPLETED" || normalized === "CONFIRMED") return normalized;
  return "PENDING";
}
