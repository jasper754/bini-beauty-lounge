require("@next/env").loadEnvConfig(process.cwd());
const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();
const applyChanges = process.argv.includes("--apply");
async function main() {
  const [allPayments, appointments] = await Promise.all([
    prisma.payment.findMany({
      orderBy: { id: "asc" },
    }),
    prisma.appointment.findMany({
      where: {
        serviceId: { not: null },
      },
      include: { service: true },
      orderBy: { id: "asc" },
    }),
  ]);
  const payments = allPayments.filter((payment) => payment.appointmentId === null);
  const linkedAppointmentIds = new Set(
    allPayments.map((payment) => payment.appointmentId).filter((id) => id !== null)
  );
  const candidateMatches = payments.map((payment) => ({
    payment,
    candidates: appointments.filter((appointment) =>
      appointment.customerId === payment.customerId &&
      appointment.service &&
      !linkedAppointmentIds.has(appointment.id) &&
      (payment.amount <= 0 || Math.abs(appointment.service.price - payment.amount) < 0.005)
    ),
  }));
  const appointmentCandidateCounts = new Map();
  for (const match of candidateMatches) {
    for (const appointment of match.candidates) {
      appointmentCandidateCounts.set(
        appointment.id,
        (appointmentCandidateCounts.get(appointment.id) ?? 0) + 1
      );
    }
  }
  const repairs = [];
  const linkedZeroAmountRepairs = allPayments.flatMap((payment) => {
    if (payment.appointmentId === null || payment.amount > 0 || payment.complimentary) return [];
    const appointment = appointments.find((item) => item.id === payment.appointmentId);
    if (!appointment?.service || appointment.service.price <= 0) return [];
    return [{
      paymentId: payment.id,
      appointmentId: appointment.id,
      appointmentStatus: appointment.status,
      amountBefore: payment.amount,
      amountAfter: appointment.service.price,
      status: payment.status,
      source: "linked-zero-amount",
      paidWhileAppointmentPending:
        payment.status.toUpperCase() === "PAID" &&
        ["PENDING", "Pending"].includes(appointment.status),
    }];
  });
  const ambiguous = [];
  const unmatched = [];

  for (const { payment, candidates } of candidateMatches) {
    if (candidates.length !== 1 || appointmentCandidateCounts.get(candidates[0]?.id) !== 1) {
      if (candidates.length > 0 || payment.amount <= 0) {
        ambiguous.push({
          paymentId: payment.id,
          amount: payment.amount,
          status: payment.status,
          candidateAppointmentIds: candidates.map((appointment) => appointment.id),
        });
      } else {
        unmatched.push({
          paymentId: payment.id,
          amount: payment.amount,
          status: payment.status,
        });
      }
      continue;
    }

    const appointment = candidates[0];
    const repair = {
      paymentId: payment.id,
      appointmentId: appointment.id,
      appointmentStatus: appointment.status,
      amountBefore: payment.amount,
      amountAfter: payment.amount > 0 ? payment.amount : appointment.service.price,
      status: payment.status,
      source: "unique-unlinked-match",
      paidWhileAppointmentPending:
        payment.status.toUpperCase() === "PAID" &&
        ["PENDING", "Pending"].includes(appointment.status),
    };
    repairs.push(repair);
  }
  repairs.push(...linkedZeroAmountRepairs);

  const paidPendingMismatches = allPayments
    .filter((payment) =>
      payment.status.toUpperCase() === "PAID" &&
      payment.appointmentId !== null &&
      appointments.some((appointment) =>
        appointment.id === payment.appointmentId &&
        ["PENDING", "Pending"].includes(appointment.status)
      )
    )
    .map((payment) => ({ paymentId: payment.id, appointmentId: payment.appointmentId }));
  const zeroAmountPayments = allPayments
    .filter((payment) => payment.amount <= 0)
    .map((payment) => ({ paymentId: payment.id, appointmentId: payment.appointmentId, status: payment.status }));

  console.log(JSON.stringify({
    mode: applyChanges ? "apply" : "dry-run",
    scannedPayments: allPayments.length,
    scannedUnlinkedPayments: payments.length,
    proposedRepairs: repairs,
    ambiguousOrZeroWithoutUniqueMatch: ambiguous,
    unlinkedPaymentsWithoutMatch: unmatched,
    zeroAmountPayments,
    paidPaymentsOnPendingAppointments: paidPendingMismatches,
  }, null, 2));

  if (!applyChanges) {
    console.log("No data changed. Review matches, then rerun with --apply to repair only unique customer/service-price matches.");
    return;
  }

  for (const repair of repairs) {
    await prisma.payment.update({
      where: { id: repair.paymentId },
      data: {
        ...(repair.source === "unique-unlinked-match" ? { appointmentId: repair.appointmentId } : {}),
        amount: repair.amountAfter,
      },
    });
  }
  console.log(`Applied ${repairs.length} unambiguous payment repairs. State mismatches are reported for manual review.`);
}

main()
  .catch((error) => {
    console.error("Payment cleanup failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
