import { NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const account = await getCustomerSession();
  if (!account) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const formData = await request.formData();
  const appointmentId = Number(formData.get("appointmentId"));
  const returnToHome = formData.get("returnTo") === "/";
  if (!Number.isInteger(appointmentId) || appointmentId < 1) {
    return NextResponse.json({ error: "Invalid appointment." }, { status: 400 });
  }

  const customer = await prisma.customer.findUnique({ where: { accountId: account.id } });
  if (!customer) return NextResponse.json({ error: "Customer account not found." }, { status: 404 });

  const appointment = await prisma.appointment.findFirst({
    where: { id: appointmentId, customerId: customer.id },
  });
  if (!appointment) return NextResponse.json({ error: "Appointment not found." }, { status: 404 });
  if (!["PENDING", "CONFIRMED"].includes(appointment.status.toUpperCase())) {
    return NextResponse.json({ error: "This appointment can no longer be cancelled." }, { status: 409 });
  }

  await prisma.$transaction([
    prisma.appointment.update({ where: { id: appointment.id }, data: { status: "CANCELLED" } }),
    prisma.reservationSlot.deleteMany({ where: { appointmentId: appointment.id } }),
    prisma.auditLog.create({
      data: {
        entityType: "APPOINTMENT",
        entityId: appointment.id,
        appointmentId: appointment.id,
        actorId: account.id,
        actorEmail: account.email,
        action: "STATUS_CHANGED",
        fromState: appointment.status.toUpperCase(),
        toState: "CANCELLED",
        reason: "CUSTOMER_REQUEST",
      },
    }),
  ]);
  return NextResponse.redirect(new URL(returnToHome ? "/" : "/dashboard", request.url), { status: 303 });
}
