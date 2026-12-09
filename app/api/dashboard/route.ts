import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/auth";
import { Prisma } from "@prisma/client";

const AVAILABLE_TIMES = ["09:00", "10:30", "12:00", "13:30", "15:00", "16:30"];
const ACTIVE_RESERVATION_STATUSES = new Set(["PENDING", "CONFIRMED"]);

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
      orderBy: { id: "asc" },
    }),
    prisma.payment.findMany({
      include: { customer: true },
      orderBy: { id: "asc" },
    }),
  ]);

  return NextResponse.json({
    customers,
    services,
    staff,
    appointments: appointments.map((appointment) => ({
      id: appointment.id,
      customer: appointment.customer.name,
      service: appointment.service?.name ?? "General Appointment",
      staff: appointment.staff?.name ?? "Unassigned",
      date: appointment.date,
      time: appointment.time,
      reservationId: appointment.reservationCode ?? `BINI-${appointment.date.slice(0, 4)}-${String(appointment.id).padStart(4, "0")}`,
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

export async function POST(request: Request) {
  if (!(await getAdminSession())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json();
  const { action, payload } = body as {
    action: string;
    payload: Record<string, unknown>;
  };

  try {
    switch (action) {
      case "addCustomer":
        await prisma.customer.create({
          data: { name: String(payload.name), phone: String(payload.phone) },
        });
        break;

      case "addService":
        await prisma.service.create({
          data: {
            name: String(payload.name),
            price: Number(payload.price),
            duration: Number(payload.duration),
          },
        });
        break;

      case "addStaff":
        await prisma.staff.create({
          data: {
            name: String(payload.name),
            position: String(payload.position),
            attendance: "Present",
          },
        });
        break;

      case "addAppointment": {
        const customer = await prisma.customer.findFirst({ where: { name: String(payload.customer) } });
        const service = await prisma.service.findFirst({ where: { name: String(payload.service) } });
        const staff = await prisma.staff.findFirst({ where: { name: String(payload.staff) } });
        if (!customer || !service || !staff) {
          return NextResponse.json({ error: "Invalid customer, service, or staff" }, { status: 400 });
        }
        const date = String(payload.date);
        const time = String(payload.time);
        if (!isValidDate(date) || !AVAILABLE_TIMES.includes(time)) {
          return NextResponse.json({ error: "Invalid appointment date or time." }, { status: 400 });
        }
        await prisma.$transaction(async (transaction) => {
          const appointment = await transaction.appointment.create({
            data: {
              customerId: customer.id,
              serviceId: service.id,
              staffId: staff.id,
              date,
              time,
              status: "PENDING",
            },
          });
          const reservationCode = `BINI-${date.slice(0, 4)}-${String(appointment.id).padStart(4, "0")}`;
          await transaction.appointment.update({
            where: { id: appointment.id },
            data: { reservationCode },
          });
          await transaction.reservationSlot.create({
            data: { appointmentId: appointment.id, date, time },
          });
        });
        break;
      }

      case "completeAppointment": {
        const appointment = await prisma.appointment.findUnique({
          where: { id: Number(payload.id) },
          include: { customer: true, service: true },
        });
        if (!appointment) {
          return NextResponse.json({ error: "Appointment not found" }, { status: 404 });
        }
        await prisma.$transaction(async (transaction) => {
          const updated = await transaction.appointment.updateMany({
            where: { id: appointment.id, status: { in: ["PENDING", "CONFIRMED", "Pending", "Approved"] } },
            data: { status: "COMPLETED" },
          });
          if (updated.count !== 1) throw new Error("Reservation is not awaiting completion.");
          await transaction.reservationSlot.deleteMany({ where: { appointmentId: appointment.id } });
          await transaction.payment.create({
            data: {
              customerId: appointment.customerId,
              amount: appointment.service?.price ?? 0,
              method: "Cash",
              status: "Pending",
            },
          });
        });
        break;
      }

      case "addPayment": {
        const customer = await prisma.customer.findFirst({ where: { name: String(payload.customer) } });
        if (!customer) {
          return NextResponse.json({ error: "Customer not found" }, { status: 400 });
        }
        await prisma.payment.create({
          data: {
            customerId: customer.id,
            amount: Number(payload.amount),
            method: String(payload.method),
            status: "Pending",
          },
        });
        break;
      }

      case "remove":
        if (payload.type === "customer") await prisma.customer.delete({ where: { id: Number(payload.id) } });
        if (payload.type === "service") await prisma.service.delete({ where: { id: Number(payload.id) } });
        if (payload.type === "staff") await prisma.staff.delete({ where: { id: Number(payload.id) } });
        if (payload.type === "appointment") await prisma.appointment.delete({ where: { id: Number(payload.id) } });
        break;

      case "updatePayment":
        await prisma.payment.update({
          where: { id: Number(payload.id) },
          data: { status: "Paid" },
        });
        break;

      case "updateAttendance":
        await prisma.staff.update({
          where: { id: Number(payload.id) },
          data: { attendance: String(payload.attendance) },
        });
        break;

      case "updateAppointmentStatus": {
        const requestedStatus = String(payload.status).toUpperCase();
        const status = requestedStatus === "APPROVED" ? "CONFIRMED" : requestedStatus;
        if (!["PENDING", "CONFIRMED", "REJECTED", "CANCELLED", "COMPLETED"].includes(status)) {
          return NextResponse.json({ error: "Invalid appointment status" }, { status: 400 });
        }
        const id = Number(payload.id);
        const appointment = await prisma.appointment.findUnique({ where: { id } });
        if (!appointment) {
          return NextResponse.json({ error: "Reservation not found." }, { status: 404 });
        }
        await prisma.$transaction(async (transaction) => {
          if (ACTIVE_RESERVATION_STATUSES.has(status)) {
            const claim = await transaction.reservationSlot.findUnique({ where: { appointmentId: id } });
            if (!claim) {
              await transaction.reservationSlot.create({
                data: { appointmentId: id, date: appointment.date, time: appointment.time },
              });
            }
          } else {
            await transaction.reservationSlot.deleteMany({ where: { appointmentId: id } });
          }
          await transaction.appointment.update({ where: { id }, data: { status } });
        });
        break;
      }

      case "updateReservationDetails": {
        const id = Number(payload.id);
        const date = String(payload.date);
        const time = String(payload.time);
        const guests = Number(payload.guests);
        const tablePreference = String(payload.tablePreference ?? "").trim();
        const notes = String(payload.notes ?? "").trim();
        if (!isValidDate(date) || !AVAILABLE_TIMES.includes(time)) {
          return NextResponse.json({ error: "Invalid reservation date or time." }, { status: 400 });
        }
        if (!Number.isInteger(guests) || guests < 1 || guests > 6) {
          return NextResponse.json({ error: "Guest count must be between 1 and 6." }, { status: 400 });
        }
        const current = await prisma.appointment.findUnique({ where: { id } });
        if (!current) {
          return NextResponse.json({ error: "Reservation not found." }, { status: 404 });
        }
        await prisma.$transaction(async (transaction) => {
          await transaction.reservationSlot.deleteMany({ where: { appointmentId: id } });
          await transaction.appointment.update({
            where: { id },
            data: {
              date,
              time,
              guests,
              tablePreference: tablePreference || null,
              notes: notes || null,
            },
          });
          if (ACTIVE_RESERVATION_STATUSES.has(normalizeStatus(current.status))) {
            await transaction.reservationSlot.create({
              data: { appointmentId: id, date, time },
            });
          }
        });
        break;
      }

      default:
        return NextResponse.json({ error: "Unknown action" }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error(error);
    if (error instanceof Error && error.message === "Reservation is not awaiting completion.") {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "That reservation time is already taken." }, { status: 409 });
    }
    return NextResponse.json({ error: "Database operation failed" }, { status: 500 });
  }
}

function normalizeStatus(status: string) {
  const normalized = status.toUpperCase();
  if (normalized === "APPROVED") return "CONFIRMED";
  if (["CONFIRMED", "REJECTED", "CANCELLED", "COMPLETED"].includes(normalized)) return normalized;
  return "PENDING";
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}
