import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ reservationCode: string }> }
) {
  const { reservationCode } = await params;
  const email = new URL(request.url).searchParams.get("email")?.trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ error: "Reservation email is required." }, { status: 400 });
  }

  const appointment = await prisma.appointment.findFirst({
    where: {
      reservationCode: reservationCode.toUpperCase(),
      customer: { email },
    },
    include: { customer: true, service: true },
  });
  if (!appointment) {
    return NextResponse.json({ error: "No reservation matched that ID and email." }, { status: 404 });
  }

  return NextResponse.json({
    id: appointment.id,
    reservationId: appointment.reservationCode,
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
  });
}

function normalizeStatus(status: string) {
  const normalized = status.toUpperCase();
  if (normalized === "APPROVED") return "CONFIRMED";
  if (["CONFIRMED", "REJECTED", "CANCELLED", "COMPLETED"].includes(normalized)) return normalized;
  return "PENDING";
}
