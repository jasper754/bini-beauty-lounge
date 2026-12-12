import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCustomerSession } from "@/lib/auth";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ reservationCode: string }> }
) {
  const account = await getCustomerSession();
  if (!account) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { reservationCode } = await params;

  const appointment = await prisma.appointment.findFirst({
    where: {
      reservationCode: reservationCode.toUpperCase(),
      customer: { accountId: account.id },
    },
    include: {
      customer: true,
      service: true,
      appointmentServices: { include: { service: true }, orderBy: { position: "asc" } },
    },
  });
  if (!appointment) {
    return NextResponse.json({ error: "No reservation matched that ID and email." }, { status: 404 });
  }

  const serviceNames = appointment.appointmentServices.length
    ? appointment.appointmentServices.map((item) => item.service.name)
    : appointment.service ? [appointment.service.name] : [];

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
    service: serviceNames.join(" + ") || "General Reservation",
    notes: appointment.notes,
    submittedAt: appointment.submittedAt.toISOString(),
    status: normalizeStatus(appointment.status),
  });
}

function normalizeStatus(status: string) {
  const normalized = status.toUpperCase();
  if (normalized === "APPROVED") return "CONFIRMED";
  if (normalized === "REJECTED") return "CANCELLED";
  if (["CONFIRMED", "IN_SERVICE", "CANCELLED", "NO_SHOW", "COMPLETED"].includes(normalized)) return normalized;
  return "PENDING";
}
