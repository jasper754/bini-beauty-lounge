import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getCustomerSession } from "@/lib/auth";

const AVAILABLE_TIMES = ["09:00", "10:30", "12:00", "13:30", "15:00", "16:30"];
const MAX_GUESTS = 6;
const BUSINESS_TIME_ZONE = "Asia/Manila";

function businessDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function businessTime(date = new Date()) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: BUSINESS_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

export async function GET(request: Request) {
  const account = await getCustomerSession();
  const customer = account
    ? await prisma.customer.findUnique({ where: { accountId: account.id }, select: { name: true, email: true, phone: true } })
    : null;
  const profile = customer ? { ...customer, email: account?.email ?? customer.email } : null;
  const date = new URL(request.url).searchParams.get("date");
  const today = businessDate();
  const services = await prisma.service.findMany({
    where: { archivedAt: null },
    orderBy: [{ category: "asc" }, { name: "asc" }],
    select: { id: true, name: true, category: true, price: true, duration: true, isAvailable: true },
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
        status: { in: ["PENDING", "CONFIRMED", "IN_SERVICE", "Pending", "Approved"] },
      },
      select: { time: true },
    }),
  ]);
  const bookedTimes = new Set([
    ...claims.map((claim) => claim.time),
    ...legacyReservations.map((reservation) => reservation.time),
  ]);
  const now = businessTime();

  return NextResponse.json({
    services,
    today,
    profile,
    availableTimes: AVAILABLE_TIMES.filter((time) => {
      if (bookedTimes.has(time)) return false;
      if (date !== today) return true;
      return time > now;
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
    const rawServiceIds = body.serviceIds === undefined
      ? (body.serviceId ? [body.serviceId] : [])
      : body.serviceIds;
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
    const parsedDate = new Date(Date.UTC(year, month - 1, day));
    if (parsedDate.getUTCFullYear() !== year ||
      parsedDate.getUTCMonth() !== month - 1 ||
      parsedDate.getUTCDate() !== day) {
      return NextResponse.json({ error: "Please select a valid reservation date." }, { status: 400 });
    }
    const today = businessDate();
    if (date < today) {
      return NextResponse.json({ error: "Reservation date cannot be in the past." }, { status: 400 });
    }
    if (date === today && time <= businessTime()) {
      return NextResponse.json({ error: "Please select a reservation time that has not passed." }, { status: 400 });
    }
    if (submissionKey.length < 16 || submissionKey.length > 100) {
      return NextResponse.json({ error: "Please retry submitting the reservation." }, { status: 400 });
    }
    if (!Array.isArray(rawServiceIds) || rawServiceIds.length > 50) {
      return NextResponse.json({ error: "Please select a valid list of services." }, { status: 400 });
    }
    const serviceIds = rawServiceIds.map(Number);
    if (serviceIds.some((id) => !Number.isInteger(id) || id < 1) ||
      new Set(serviceIds).size !== serviceIds.length) {
      return NextResponse.json({ error: "Please select valid, distinct services." }, { status: 400 });
    }
    const services = serviceIds.length
      ? await prisma.service.findMany({
          where: { id: { in: serviceIds }, archivedAt: null, isAvailable: true },
          select: { id: true },
        })
      : [];
    if (services.length !== serviceIds.length) {
      return NextResponse.json({ error: "One or more selected services are unavailable." }, { status: 400 });
    }
    const serviceId = serviceIds[0] ?? null;

    const existingSubmission = await prisma.appointment.findUnique({
      where: { submissionKey },
      include: {
        customer: true,
        service: true,
        appointmentServices: { include: { service: true }, orderBy: { position: "asc" } },
      },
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
            appointmentServices: {
              create: serviceIds.map((selectedServiceId, position) => ({
                position,
                service: { connect: { id: selectedServiceId } },
              })),
            },
            date,
            time,
            guests,
            tablePreference: tablePreference || null,
            notes: notes || null,
            submissionKey,
            status: "PENDING",
          },
          include: {
            customer: true,
            service: true,
            appointmentServices: { include: { service: true }, orderBy: { position: "asc" } },
          },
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
          include: {
            customer: true,
            service: true,
            appointmentServices: { include: { service: true }, orderBy: { position: "asc" } },
          },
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
  appointmentServices?: { service: { name: string } }[];
}) {
  const serviceNames = appointment.appointmentServices?.length
    ? appointment.appointmentServices.map((item) => item.service.name)
    : appointment.service ? [appointment.service.name] : [];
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
    service: serviceNames.join(" + ") || "General Reservation",
    notes: appointment.notes,
    submittedAt: appointment.submittedAt.toISOString(),
    status: normalizeStatus(appointment.status),
  };
}

function normalizeStatus(status: string) {
  const normalized = status.toUpperCase();
  if (normalized === "APPROVED") return "CONFIRMED";
  if (normalized === "REJECTED") return "CANCELLED";
  if (["CONFIRMED", "IN_SERVICE", "CANCELLED", "NO_SHOW", "COMPLETED"].includes(normalized)) return normalized;
  return "PENDING";
}
