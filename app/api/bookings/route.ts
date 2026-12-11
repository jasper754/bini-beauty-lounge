import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCustomerSession } from "@/lib/auth";

const AVAILABLE_TIMES = ["09:00", "10:30", "12:00", "13:30", "15:00", "16:30"];
const MAX_GUESTS = 6;

export async function GET(request: Request) {
  const account = await getCustomerSession();
  const customer = account
    ? await prisma.customer.findUnique({ where: { accountId: account.id }, select: { name: true, email: true, phone: true } })
    : null;
  const profile = customer ? { ...customer, email: account?.email ?? customer.email } : null;
  const date = new URL(request.url).searchParams.get("date");
  const today = new Date().toLocaleDateString("en-CA");
  const services = await prisma.service.findMany({
    orderBy: { id: "asc" },
    select: { id: true, name: true, price: true, duration: true },
  });

  if (!date) {
    return NextResponse.json({ services, availableTimes: AVAILABLE_TIMES, today, profile });
  }

  const [claims, legacyReservations] = await Promise.all([
    prisma.reservationSlot.findMany({ where: { date }, select: { time: true } }),
    prisma.appointment.findMany({
      where: {
        date,
        slot: null,
        status: { in: ["PENDING", "CONFIRMED", "Pending", "Approved"] },
      },
      select: { time: true },
    }),
  ]);
  const bookedTimes = new Set([
    ...claims.map((claim) => claim.time),
    ...legacyReservations.map((reservation) => reservation.time),
  ]);
  const now = new Date();

  return NextResponse.json({
    services,
    today,
    profile,
    availableTimes: AVAILABLE_TIMES.filter((time) => {
      if (bookedTimes.has(time)) return false;
      if (date !== today) return true;
      const [hour, minute] = time.split(":").map(Number);
      return hour > now.getHours() || (hour === now.getHours() && minute > now.getMinutes());
    }),
  });
}

export async function POST(request: Request) {
  const account = await getCustomerSession();
  if (!account) {
    return NextResponse.json({ error: "Please sign in with a customer account to book an appointment." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const name = String(body.fullName ?? "").trim();
    const email = account.email;
    const phone = String(body.phone ?? "").trim();
    const date = String(body.date ?? "").trim();
    const time = String(body.time ?? "").trim();
    const guests = Number(body.guests);
    const serviceId = body.serviceId ? Number(body.serviceId) : null;
    const tablePreference = String(body.tablePreference ?? "").trim();
    const notes = String(body.notes ?? "").trim();
    const submissionKey = String(body.submissionKey ?? "").trim();

    if (!name || !email || !phone || !date || !time || !guests) {
      return NextResponse.json({ error: "Please complete all required reservation fields." }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    if (!/^[\d+()\s.-]{7,40}$/.test(phone)) {
      return NextResponse.json({ error: "Please enter a valid contact number." }, { status: 400 });
    }
    if (name.length > 120 || email.length > 254 || phone.length > 40 || notes.length > 2000 || tablePreference.length > 80) {
      return NextResponse.json({ error: "One or more fields exceed the allowed length." }, { status: 400 });
    }
    if (!Number.isInteger(guests) || guests < 1 || guests > MAX_GUESTS) {
      return NextResponse.json({ error: `Guest count must be between 1 and ${MAX_GUESTS}.` }, { status: 400 });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !AVAILABLE_TIMES.includes(time)) {
      return NextResponse.json({ error: "Please select a valid reservation date and time." }, { status: 400 });
    }
    const [year, month, day] = date.split("-").map(Number);
    const parsedDate = new Date(year, month - 1, day);
    if (
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.getFullYear() !== year ||
      parsedDate.getMonth() !== month - 1 ||
      parsedDate.getDate() !== day
    ) {
      return NextResponse.json({ error: "Please select a valid reservation date." }, { status: 400 });
    }
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    if (parsedDate < today) {
      return NextResponse.json({ error: "Reservation date cannot be in the past." }, { status: 400 });
    }
    const [hour, minute] = time.split(":").map(Number);
    if (
      date === today.toLocaleDateString("en-CA") &&
      (hour < now.getHours() || (hour === now.getHours() && minute <= now.getMinutes()))
    ) {
      return NextResponse.json({ error: "Please select a reservation time that has not passed." }, { status: 400 });
    }
    if (submissionKey.length < 16 || submissionKey.length > 100) {
      return NextResponse.json({ error: "Please retry submitting the reservation." }, { status: 400 });
    }
    if (serviceId !== null) {
      if (!Number.isInteger(serviceId) || serviceId < 1) {
        return NextResponse.json({ error: "Please select a valid service." }, { status: 400 });
      }
      if (!(await prisma.service.findUnique({ where: { id: serviceId } }))) {
        return NextResponse.json({ error: "Please select a valid service." }, { status: 400 });
      }
    }

    const existingSubmission = await prisma.appointment.findUnique({
      where: { submissionKey },
      include: { customer: true, service: true },
    });
    if (existingSubmission) {
      if (existingSubmission.customer.accountId !== account.id) {
        return NextResponse.json({ error: "Reservation request could not be verified." }, { status: 409 });
      }
      return NextResponse.json({ confirmation: toConfirmation(existingSubmission) });
    }

    let created;
    try {
      created = await prisma.$transaction(async (transaction) => {
        const customer = await transaction.customer.findUnique({ where: { accountId: account.id } });
        if (!customer) throw new Error("Customer account is missing its customer profile.");
        await transaction.customer.update({
          where: { id: customer.id },
          data: { name, phone, email },
        });
        const appointment = await transaction.appointment.create({
          data: {
            customerId: customer.id,
            serviceId,
            date,
            time,
            guests,
            tablePreference: tablePreference || null,
            notes: notes || null,
            submissionKey,
            status: "PENDING",
          },
          include: { customer: true, service: true },
        });
        const year = date.slice(0, 4);
        const reservationCode = `BINI-${year}-${String(appointment.id).padStart(4, "0")}`;
        await transaction.appointment.update({
          where: { id: appointment.id },
          data: { reservationCode },
        });
        await transaction.reservationSlot.create({
          data: { date, time, appointmentId: appointment.id },
        });
        return { ...appointment, reservationCode };
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const submitted = await prisma.appointment.findUnique({
          where: { submissionKey },
          include: { customer: true, service: true },
        });
        if (submitted && submitted.customer.accountId === account.id) {
          return NextResponse.json({ confirmation: toConfirmation(submitted) }, { status: 200 });
        }
      }
      throw error;
    }

    return NextResponse.json({ confirmation: toConfirmation(created) }, { status: 201 });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json(
        { error: "That reservation time is no longer available, or this request was already submitted. Please refresh and try again." },
        { status: 409 }
      );
    }
    console.error(error);
    return NextResponse.json({ error: "We could not save your reservation. Please try again." }, { status: 500 });
  }
}

function toConfirmation(appointment: {
  id: number;
  reservationCode: string | null;
  date: string;
  time: string;
  guests: number;
  tablePreference: string | null;
  notes: string | null;
  status: string;
  submittedAt: Date;
  customer: { name: string; email: string | null; phone: string };
  service: { name: string } | null;
}) {
  return {
    id: appointment.id,
    reservationId: appointment.reservationCode ?? `BINI-${appointment.date.slice(0, 4)}-${String(appointment.id).padStart(4, "0")}`,
    fullName: appointment.customer.name,
    email: appointment.customer.email,
    phone: appointment.customer.phone,
    date: appointment.date,
    time: appointment.time,
    guests: appointment.guests,
    tablePreference: appointment.tablePreference,
    service: appointment.service?.name ?? "General Reservation",
    notes: appointment.notes,
    submittedAt: appointment.submittedAt.toISOString(),
    status: normalizeStatus(appointment.status),
  };
}

function normalizeStatus(status: string) {
  const normalized = status.toUpperCase();
  if (normalized === "APPROVED") return "CONFIRMED";
  if (normalized === "REJECTED" || normalized === "CANCELLED" || normalized === "COMPLETED") return normalized;
  return "PENDING";
}
