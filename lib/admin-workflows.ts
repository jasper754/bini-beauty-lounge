export const appointmentStatuses = [
  "PENDING",
  "CONFIRMED",
  "IN_SERVICE",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
] as const;

export type AppointmentStatus = (typeof appointmentStatuses)[number];

const appointmentTransitions: Record<AppointmentStatus, readonly AppointmentStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED", "NO_SHOW"],
  CONFIRMED: ["IN_SERVICE", "CANCELLED", "NO_SHOW"],
  IN_SERVICE: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
  NO_SHOW: [],
};

export const paymentStatuses = ["UNPAID", "PENDING", "PAID", "FAILED", "REFUNDED"] as const;
export type PaymentStatus = (typeof paymentStatuses)[number];

const paymentTransitions: Record<PaymentStatus, readonly PaymentStatus[]> = {
  UNPAID: ["PENDING", "PAID"],
  PENDING: ["PAID", "FAILED"],
  PAID: ["REFUNDED"],
  FAILED: ["PENDING", "PAID"],
  REFUNDED: [],
};

export function normalizeAppointmentStatus(value: string): AppointmentStatus {
  const status = value.trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (status === "APPROVED") return "CONFIRMED";
  if (status === "REJECTED") return "CANCELLED";
  if (appointmentStatuses.includes(status as AppointmentStatus)) {
    return status as AppointmentStatus;
  }
  return "PENDING";
}

export function normalizePaymentStatus(value: string): PaymentStatus {
  const status = value.trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (status === "PAYMENT_PENDING") return "PENDING";
  if (paymentStatuses.includes(status as PaymentStatus)) return status as PaymentStatus;
  return "UNPAID";
}

export function canTransitionAppointment(from: string, to: string) {
  return appointmentTransitions[normalizeAppointmentStatus(from)].includes(
    normalizeAppointmentStatus(to)
  );
}

export function canTransitionPayment(from: string, to: string) {
  return paymentTransitions[normalizePaymentStatus(from)].includes(
    normalizePaymentStatus(to)
  );
}

export function isActiveAppointment(status: string) {
  return ["PENDING", "CONFIRMED", "IN_SERVICE"].includes(normalizeAppointmentStatus(status));
}
