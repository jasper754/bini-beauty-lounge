import { connection, NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  await connection();
  const account = await getCustomerSession();
  if (!account) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const customer = await prisma.customer.findUnique({
      where: { accountId: account.id },
      select: {
        name: true,
        appointments: {
          include: {
            service: { select: { name: true } },
            appointmentServices: {
              include: { service: { select: { name: true } } },
              orderBy: { position: "asc" },
            },
          },
          orderBy: [{ date: "asc" }, { time: "asc" }],
        },
      },
    });
    if (!customer) return NextResponse.json({ error: "Customer account not found." }, { status: 404 });

    return NextResponse.json({
      customerName: customer.name,
      appointments: customer.appointments.map((appointment) => ({
        id: appointment.id,
        reservationCode: appointment.reservationCode,
        serviceName: appointment.appointmentServices.length
          ? appointment.appointmentServices.map((item) => item.service.name).join(" + ")
          : appointment.service?.name ?? null,
        date: appointment.date,
        time: appointment.time,
        status: appointment.status,
      })),
    });
  } catch (error) {
    console.error("Could not load customer appointments:", error);
    return NextResponse.json({ error: "Could not load appointments." }, { status: 500 });
  }
}
