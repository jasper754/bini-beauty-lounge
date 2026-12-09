const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const activeStatuses = new Set(["PENDING", "CONFIRMED", "APPROVED"]);

async function main() {
  const appointments = await prisma.appointment.findMany({ orderBy: { id: "asc" } });

  for (const appointment of appointments) {
    const reservationCode =
      appointment.reservationCode ||
      `BINI-${appointment.date.slice(0, 4)}-${String(appointment.id).padStart(4, "0")}`;
    const status = appointment.status.toUpperCase() === "APPROVED"
      ? "CONFIRMED"
      : appointment.status.toUpperCase();

    await prisma.appointment.update({
      where: { id: appointment.id },
      data: { reservationCode, status },
    });

    if (!activeStatuses.has(status)) continue;
    const existingClaim = await prisma.reservationSlot.findFirst({
      where: { OR: [{ appointmentId: appointment.id }, { date: appointment.date, time: appointment.time }] },
    });
    if (!existingClaim) {
      await prisma.reservationSlot.create({
        data: {
          appointmentId: appointment.id,
          date: appointment.date,
          time: appointment.time,
        },
      });
    }
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
