import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  canTransitionAppointment,
  canTransitionPayment,
  isActiveAppointment,
  normalizeAppointmentStatus,
  normalizePaymentStatus,
  appointmentStatuses,
  type AppointmentStatus,
} from "@/lib/admin-workflows";

const AVAILABLE_TIMES = ["09:00", "10:30", "12:00", "13:30", "15:00", "16:30"];
const CANCELLATION_REASONS = [
  "CUSTOMER_REQUEST",
  "STAFF_UNAVAILABLE",
  "DUPLICATE_BOOKING",
  "OTHER",
];
const PAYMENT_METHODS = ["CASH", "GCASH", "CARD"];
const BUSINESS_TIME_ZONE = "Asia/Manila";

type AdminActor = {
  id: number;
  email: string;
};

type WorkflowAudit = {
  entityType: string;
  entityId: number;
  appointmentId?: number;
  action: string;
  fromState?: string | null;
  toState?: string | null;
  reason?: string | null;
  note?: string | null;
};

class WorkflowError extends Error {
  constructor(
    message: string,
    readonly status = 400,
    readonly details?: unknown,
  ) {
    super(message);
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function positiveId(value: unknown, label: string) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1) {
    throw new WorkflowError(`${label} must be selected.`);
  }
  return id;
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function validDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
}

type AppointmentServiceInfo = {
  id: number;
  name: string;
  price: number;
  duration: number;
};

type AppointmentServiceRelations = {
  serviceId: number;
  service: AppointmentServiceInfo;
}[];

function getAppointmentServiceIds(appointment: {
  serviceId: number | null;
  appointmentServices?: { serviceId: number }[];
}) {
  const serviceIds = appointment.appointmentServices?.map((item) => item.serviceId) ?? [];
  return serviceIds.length ? serviceIds : appointment.serviceId ? [appointment.serviceId] : [];
}

function getAppointmentServices(appointment: {
  service: AppointmentServiceInfo | null;
  appointmentServices?: AppointmentServiceRelations;
}) {
  const services = appointment.appointmentServices?.map((item) => item.service) ?? [];
  return services.length ? services : appointment.service ? [appointment.service] : [];
}

function getAppointmentServiceLabel(
  appointment: { service: AppointmentServiceInfo | null; appointmentServices?: AppointmentServiceRelations },
  fallback = "General Appointment",
) {
  const names = getAppointmentServices(appointment).map((service) => service.name);
  return names.length ? names.join(" + ") : fallback;
}

function getAppointmentServiceTotal(
  appointment: { service: AppointmentServiceInfo | null; appointmentServices?: AppointmentServiceRelations },
) {
  const services = getAppointmentServices(appointment);
  return services.length ? services.reduce((total, service) => total + service.price, 0) : null;
}

function getAppointmentDuration(appointment: {
  service: { duration: number } | null;
  appointmentServices?: { service: { duration: number } }[];
}) {
  const durations = appointment.appointmentServices?.map((item) => item.service.duration) ?? [];
  return durations.length
    ? durations.reduce((total, duration) => total + duration, 0)
    : appointment.service?.duration ?? 60;
}

function localDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: BUSINESS_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function localTime(date = new Date()) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: BUSINESS_TIME_ZONE,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

function validateDateTime(date: string, time: string) {
  if (!validDate(date) || !AVAILABLE_TIMES.includes(time)) {
    throw new WorkflowError("Choose a valid date and an available appointment time.");
  }
  if (date < localDate()) {
    throw new WorkflowError("Appointment date cannot be in the past.");
  }
}

function isUpcoming(date: string, time: string) {
  if (date > localDate()) return true;
  if (date < localDate()) return false;
  return time > localTime();
}

async function writeAudit(
  transaction: Prisma.TransactionClient,
  actor: AdminActor,
  event: WorkflowAudit,
) {
  await transaction.auditLog.create({
    data: {
      ...event,
      actorId: actor.id,
      actorEmail: actor.email,
    },
  });
}

async function assertSlotAvailable(
  transaction: Prisma.TransactionClient,
  date: string,
  time: string,
  excludeAppointmentId?: number,
) {
  const slot = await transaction.reservationSlot.findUnique({
    where: { date_time: { date, time } },
  });
  if (slot && slot.appointmentId !== excludeAppointmentId) {
    throw new WorkflowError("That appointment time is already taken.", 409);
  }

  const legacyBooking = await transaction.appointment.findFirst({
    where: {
      date,
      time,
      id: excludeAppointmentId ? { not: excludeAppointmentId } : undefined,
      slot: null,
      status: { in: ["PENDING", "CONFIRMED", "IN_SERVICE", "Pending", "Approved"] },
    },
  });
  if (legacyBooking) throw new WorkflowError("That appointment time is already taken.", 409);
}

async function assertStaffAvailable(
  transaction: Prisma.TransactionClient,
  staffId: number,
  serviceIds: number[],
  date: string,
  time: string,
  excludeAppointmentId?: number,
) {
  const staff = await transaction.staff.findUnique({
    where: { id: staffId },
    include: {
      staffServices: true,
      attendanceRecords: { where: { date }, take: 1 },
    },
  });
  if (!staff || staff.archivedAt) throw new WorkflowError("Choose an active staff member.");

  const attendanceStatus =
    staff.attendanceRecords[0]?.status ??
    "Present";
  if (attendanceStatus !== "Present") {
    throw new WorkflowError(`${staff.name} is marked ${attendanceStatus} on that date.`);
  }

  if (time < staff.shiftStart || time >= staff.shiftEnd) {
    throw new WorkflowError(`${staff.name} is off shift at that time.`);
  }

  if (staff.staffServices.length &&
      serviceIds.some((serviceId) => !staff.staffServices.some((staffService) => staffService.serviceId === serviceId))) {
    throw new WorkflowError(`${staff.name} does not offer all selected services.`);
  }

  const services = await transaction.service.findMany({
    where: { id: { in: serviceIds }, isAvailable: true, archivedAt: null },
    select: { id: true, duration: true },
  });
  if (services.length !== serviceIds.length) {
    throw new WorkflowError("One or more selected services are currently unavailable.");
  }
  const [hour, minute] = time.split(":").map(Number);
  const endMinutes = hour * 60 + minute + services.reduce((total, service) => total + service.duration, 0);
  const [shiftEndHour, shiftEndMinute] = staff.shiftEnd.split(":").map(Number);
  if (endMinutes > shiftEndHour * 60 + shiftEndMinute) {
    throw new WorkflowError(`${staff.name}'s shift ends before this service can finish.`);
  }

  const otherAppointments = await transaction.appointment.findMany({
    where: {
      staffId,
      date,
      id: excludeAppointmentId ? { not: excludeAppointmentId } : undefined,
      status: { in: ["CONFIRMED", "IN_SERVICE", "Confirmed", "Approved"] },
    },
    include: {
      service: { select: { duration: true } },
      appointmentServices: { include: { service: { select: { duration: true } } } },
    },
  });
  const requestedStart = hour * 60 + minute;
  const overlaps = otherAppointments.some((appointment) => {
    const [otherHour, otherMinute] = appointment.time.split(":").map(Number);
    const otherStart = otherHour * 60 + otherMinute;
    const otherEnd = otherStart + getAppointmentDuration(appointment);
    return requestedStart < otherEnd && endMinutes > otherStart;
  });
  if (overlaps) {
    throw new WorkflowError(`${staff.name} already has an appointment during that time.`, 409);
  }

  return staff;
}

async function chooseAvailableStaff(
  transaction: Prisma.TransactionClient,
  serviceIds: number[],
  date: string,
  time: string,
) {
  const candidates = await transaction.staff.findMany({
    where: { archivedAt: null },
    orderBy: { id: "asc" },
    select: { id: true },
  });
  for (const candidate of candidates) {
    try {
      await assertStaffAvailable(transaction, candidate.id, serviceIds, date, time);
      return candidate.id;
    } catch (error) {
      if (!(error instanceof WorkflowError)) throw error;
    }
  }
  throw new WorkflowError("No available staff member can perform all selected services at that time.", 409);
}

async function ensurePaymentInvoice(
  transaction: Prisma.TransactionClient,
  appointment: {
    id: number;
    customerId: number;
    serviceId: number | null;
    service: AppointmentServiceInfo | null;
    appointmentServices?: AppointmentServiceRelations;
  },
  complimentaryRequested: boolean,
) {
  if (!appointment.serviceId || !appointment.service) {
    throw new WorkflowError("Assign a service before confirming this appointment.");
  }
  const amount = getAppointmentServiceTotal(appointment) ?? 0;
  if (amount < 0 || !Number.isFinite(amount)) {
    throw new WorkflowError("The service price is invalid.", 409);
  }
  if (amount === 0 && !complimentaryRequested) {
    throw new WorkflowError("This service is ₱0. Confirm it as complimentary to continue.");
  }

  const existing = await transaction.payment.findUnique({
    where: { appointmentId: appointment.id },
  });
  if (existing) {
    if (normalizePaymentStatus(existing.status) === "PAID") return existing;
    return transaction.payment.update({
      where: { id: existing.id },
      data: { amount, complimentary: amount === 0 && complimentaryRequested },
    });
  }

  return transaction.payment.create({
    data: {
      appointmentId: appointment.id,
      customerId: appointment.customerId,
      amount,
      amountReceived: 0,
      method: "UNSELECTED",
      status: "UNPAID",
      complimentary: amount === 0 && complimentaryRequested,
    },
  });
}

async function updateAppointmentStatus(
  actor: AdminActor,
  appointmentId: number,
  toStatus: AppointmentStatus,
  payload: Record<string, unknown>,
) {
  const from = await prisma.appointment.findUnique({
    where: { id: appointmentId },
    include: {
      service: true,
      appointmentServices: { include: { service: true }, orderBy: { position: "asc" } },
      payment: true,
    },
  });
  if (!from) throw new WorkflowError("Appointment not found.", 404);
  const fromStatus = normalizeAppointmentStatus(from.status);
  if (!canTransitionAppointment(fromStatus, toStatus)) {
    throw new WorkflowError(`Cannot change an appointment from ${fromStatus} to ${toStatus}.`, 409);
  }

  let reason: string | null = null;
  const note = text(payload.note);
  if (["CANCELLED", "NO_SHOW"].includes(toStatus)) {
    reason = text(payload.reason).toUpperCase();
    if (!CANCELLATION_REASONS.includes(reason)) {
      throw new WorkflowError("Choose a reason before cancelling or marking no-show.");
    }
    if (note.length > 300) throw new WorkflowError("The note must be 300 characters or fewer.");
  }

  return prisma.$transaction(async (transaction) => {
    const appointment = await transaction.appointment.findUnique({
      where: { id: appointmentId },
      include: {
        service: true,
        appointmentServices: { include: { service: true }, orderBy: { position: "asc" } },
        payment: true,
      },
    });
    if (!appointment) throw new WorkflowError("Appointment not found.", 404);
    if (normalizeAppointmentStatus(appointment.status) !== fromStatus) {
      throw new WorkflowError("Appointment changed. Refresh and try again.", 409);
    }

    let staffId = appointment.staffId;
    if (toStatus === "CONFIRMED") {
      if (!appointment.serviceId || !appointment.service) {
        throw new WorkflowError("Assign a service before confirming this appointment.");
      }
      const serviceIds = getAppointmentServiceIds(appointment);
      if (staffId) {
        await assertStaffAvailable(
          transaction, staffId, serviceIds, appointment.date, appointment.time, appointment.id
        );
      } else {
        staffId = await chooseAvailableStaff(
          transaction, serviceIds, appointment.date, appointment.time
        );
      }
      const currentSlot = await transaction.reservationSlot.findUnique({
        where: { appointmentId: appointment.id },
      });
      if (!currentSlot) {
        await assertSlotAvailable(transaction, appointment.date, appointment.time, appointment.id);
        await transaction.reservationSlot.create({
          data: { appointmentId: appointment.id, date: appointment.date, time: appointment.time },
        });
      }
    }

    if (toStatus === "IN_SERVICE") {
      if (!appointment.serviceId) {
        throw new WorkflowError("Assign a service before starting the appointment.");
      }
      const serviceIds = getAppointmentServiceIds(appointment);
      if (staffId) {
        await assertStaffAvailable(
          transaction,
          staffId,
          serviceIds,
          appointment.date,
          appointment.time,
          appointment.id,
        );
      } else {
        staffId = await chooseAvailableStaff(
          transaction,
          serviceIds,
          appointment.date,
          appointment.time,
        );
      }
    }

    await transaction.appointment.update({
      where: { id: appointment.id },
      data: { status: toStatus, staffId },
    });
    if (toStatus === "CONFIRMED") {
      await ensurePaymentInvoice(transaction, appointment, payload.complimentary === true);
    }
    if (["COMPLETED", "CANCELLED", "NO_SHOW"].includes(toStatus)) {
      await transaction.reservationSlot.deleteMany({ where: { appointmentId } });
    }
    await writeAudit(transaction, actor, {
      entityType: "APPOINTMENT",
      entityId: appointment.id,
      appointmentId: appointment.id,
      action: "STATUS_CHANGED",
      fromState: fromStatus,
      toState: toStatus,
      reason,
      note: note || null,
    });

    const payment = await transaction.payment.findUnique({
      where: { appointmentId },
    });
    return {
      ok: true,
      appointmentId,
      status: toStatus,
      paymentId: payment?.id ?? null,
      paymentStatus: payment ? normalizePaymentStatus(payment.status) : null,
      needsRefund: toStatus === "CANCELLED" &&
        payment !== null &&
        normalizePaymentStatus(payment.status) === "PAID",
    };
  });
}

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const today = localDate();
  const now = new Date();

  try {
    const [customers, services, staff, appointments, payments, auditLogs] = await Promise.all([
      prisma.customer.findMany({
        where: { archivedAt: null },
        include: { account: { select: { email: true, role: true, createdAt: true } } },
        orderBy: { id: "asc" },
      }),
      prisma.service.findMany({ where: { archivedAt: null }, orderBy: { id: "asc" } }),
      prisma.staff.findMany({
        where: { archivedAt: null },
        include: {
          attendanceRecords: { orderBy: { date: "desc" }, take: 30 },
          staffServices: { include: { service: true } },
          appointments: {
            where: {
              date: { gte: today },
              status: { in: ["PENDING", "CONFIRMED", "IN_SERVICE", "Pending", "Approved"] },
            },
            include: {
              customer: true,
              service: true,
              appointmentServices: { include: { service: true }, orderBy: { position: "asc" } },
            },
            orderBy: [{ date: "asc" }, { time: "asc" }],
          },
        },
        orderBy: { id: "asc" },
      }),
      prisma.appointment.findMany({
        include: {
          customer: true,
          service: true,
          appointmentServices: { include: { service: true }, orderBy: { position: "asc" } },
          staff: true,
          payment: true,
        },
        orderBy: [{ date: "asc" }, { time: "asc" }],
      }),
      prisma.payment.findMany({
        include: {
          customer: true,
          appointment: {
            include: {
              service: true,
              appointmentServices: { include: { service: true }, orderBy: { position: "asc" } },
            },
          },
        },
        orderBy: { id: "asc" },
      }),
      prisma.auditLog.findMany({
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
    ]);

    const mappedAppointments = appointments.map((appointment) => ({
      id: appointment.id,
      customerId: appointment.customerId,
      reservationId: appointment.reservationCode ??
        `BINI-${appointment.date.slice(0, 4)}-${String(appointment.id).padStart(4, "0")}`,
      customer: appointment.customer.name,
      email: appointment.customer.email,
      phone: appointment.customer.phone,
      serviceId: appointment.serviceId,
      serviceIds: getAppointmentServiceIds(appointment),
      service: getAppointmentServiceLabel(appointment),
      servicePrice: getAppointmentServiceTotal(appointment),
      staffId: appointment.staffId,
      staff: appointment.staff?.name ?? "Unassigned",
      date: appointment.date,
      time: appointment.time,
      guests: appointment.guests,
      tablePreference: appointment.tablePreference,
      notes: appointment.notes,
      submittedAt: appointment.submittedAt.toISOString(),
      isWalkIn: appointment.isWalkIn,
      status: normalizeAppointmentStatus(appointment.status),
      paymentId: appointment.payment?.id ?? null,
      paymentStatus: appointment.payment
        ? normalizePaymentStatus(appointment.payment.status)
        : "UNPAID",
      paymentAmount: appointment.payment?.amount || getAppointmentServiceTotal(appointment) || 0,
    }));

    const mappedPayments = payments.map((payment) => {
      const servicePrice = payment.appointment
        ? getAppointmentServiceTotal(payment.appointment)
        : null;
      const amount = payment.amount > 0 ? payment.amount : servicePrice ?? payment.amount;
      return {
        id: payment.id,
        customerId: payment.customerId,
        customer: payment.customer.name,
        appointmentId: payment.appointmentId,
        appointmentDate: payment.appointment?.date ?? null,
        appointmentTime: payment.appointment?.time ?? null,
        appointmentStatus: payment.appointment
          ? normalizeAppointmentStatus(payment.appointment.status)
          : null,
        serviceId: payment.appointment?.serviceId ?? null,
        service: payment.appointment
          ? getAppointmentServiceLabel(payment.appointment, "Legacy / unlinked")
          : "Legacy / unlinked",
        amount,
        amountNeedsRepair: payment.amount <= 0 && (servicePrice ?? 0) > 0,
        amountReceived: payment.amountReceived,
        method: payment.method === "UNSELECTED" ? "" : payment.method,
        referenceNo: payment.referenceNo,
        receiptCode: payment.receiptCode,
        status: normalizePaymentStatus(payment.status),
        complimentary: payment.complimentary,
        paidAt: payment.paidAt?.toISOString() ?? null,
        createdAt: payment.createdAt.toISOString(),
      };
    });
    const nowTime = localTime();
    const attendanceByStaff = new Map(staff.map((member) => [
      member.id,
      member.attendanceRecords.find((record) => record.date === today)?.status ?? "Present",
    ]));
    const staffList = staff.map((member) => {
      const upcoming = member.appointments.filter((appointment) =>
        isUpcoming(appointment.date, appointment.time)
      );
      const next = upcoming[0];
      return {
        id: member.id,
        name: member.name,
        position: member.position,
        attendance: attendanceByStaff.get(member.id) ?? "Present",
        isOnShift: nowTime >= member.shiftStart && nowTime < member.shiftEnd,
        shiftStart: member.shiftStart,
        shiftEnd: member.shiftEnd,
        servicesOffered: member.staffServices.map((item) => item.service.name),
        serviceIds: member.staffServices.map((item) => item.serviceId),
        todaysAppointmentsCount: member.appointments.filter((appointment) =>
          appointment.date === today
        ).length,
        nextAppointment: next ? {
          customer: next.customer.name,
          service: getAppointmentServiceLabel(next),
          date: next.date,
          time: next.time,
        } : null,
        upcomingAppointments: upcoming.map((appointment) => ({
          id: appointment.id,
          customer: appointment.customer.name,
          service: getAppointmentServiceLabel(appointment),
          date: appointment.date,
          time: appointment.time,
          status: normalizeAppointmentStatus(appointment.status),
        })),
        attendanceHistory: member.attendanceRecords,
        archivedAt: member.archivedAt,
      };
    });
    const paidTotal = mappedPayments
      .filter((payment) => payment.status === "PAID")
      .reduce((sum, payment) => sum + payment.amount, 0);
    const unpaidTotal = mappedPayments
      .filter((payment) => ["UNPAID", "PENDING", "FAILED"].includes(payment.status))
      .reduce((sum, payment) => sum + Math.max(0, payment.amount - payment.amountReceived), 0);
    const todaySales = mappedPayments
      .filter((payment) =>
        payment.status === "PAID" &&
        payment.paidAt !== null && localDate(new Date(payment.paidAt)) === today
      )
      .reduce((sum, payment) => sum + payment.amount, 0);

    return NextResponse.json({
      today,
      currentDate: new Intl.DateTimeFormat("en-PH", {
        dateStyle: "full",
        timeZone: BUSINESS_TIME_ZONE,
      }).format(now),
      timezone: BUSINESS_TIME_ZONE,
      customers: customers.map(({ account, ...customer }) => ({
        ...customer,
        email: account?.email ?? customer.email,
        registeredAt: account?.createdAt?.toISOString() ?? null,
        accountStatus: account
          ? account.role === "customer" ? "Active" : "Administrator"
          : "No account",
      })),
      services,
      staff: staffList,
      appointments: mappedAppointments,
      payments: mappedPayments,
      auditLogs,
      summaries: {
        collected: paidTotal,
        pending: unpaidTotal,
        todaySales,
      },
      badges: {
        pendingAppointments: mappedAppointments.filter((item) => item.status === "PENDING").length,
        unpaidPayments: mappedPayments.filter((item) =>
          ["UNPAID", "PENDING", "FAILED"].includes(item.status)
        ).length,
        absentStaff: staffList.filter((item) => item.attendance !== "Present").length,
      },
    });
  } catch (error) {
    console.error("Could not load admin dashboard:", error);
    return NextResponse.json({ error: "Could not load dashboard records." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!isRecord(body) || typeof body.action !== "string" || !isRecord(body.payload)) {
    return NextResponse.json({ error: "Action and payload are required." }, { status: 400 });
  }

  const action = body.action;
  const payload = body.payload;
  const actor = { id: admin.id, email: admin.email };

  try {
    switch (action) {
      case "addCustomer": {
        const name = text(payload.name);
        const phone = text(payload.phone);
        if (!name || name.length > 120 || !/^[\d+()\s.-]{7,40}$/.test(phone)) {
          throw new WorkflowError("Enter a customer name and valid contact number.");
        }
        const customer = await prisma.customer.create({ data: { name, phone } });
        return NextResponse.json({ ok: true, customerId: customer.id });
      }

      case "addService": {
        const name = text(payload.name);
        const category = text(payload.category) || "Other";
        const description = text(payload.description);
        const price = Number(payload.price);
        const duration = Number(payload.duration);
        const isAvailable = payload.isAvailable === undefined ? true : payload.isAvailable;
        if (!name || name.length > 120 || category.length > 50 || description.length > 500 ||
            typeof isAvailable !== "boolean" ||
            !Number.isFinite(price) || price <= 0 ||
            !Number.isInteger(duration) || duration <= 0) {
          throw new WorkflowError("Services need a name, category, positive price, and valid duration.");
        }
        const service = await prisma.service.create({
          data: { name, category, description, price, duration, isAvailable },
        });
        return NextResponse.json({ ok: true, serviceId: service.id });
      }

      case "updateService": {
        const id = positiveId(payload.id, "Service");
        const name = text(payload.name);
        const category = text(payload.category);
        const description = text(payload.description);
        const price = Number(payload.price);
        const duration = Number(payload.duration);
        if (!name || name.length > 120 || !category || category.length > 50 ||
            description.length > 500 || typeof payload.isAvailable !== "boolean" ||
            !Number.isFinite(price) || price <= 0 ||
            !Number.isInteger(duration) || duration <= 0) {
          throw new WorkflowError("Enter a name, category, description, positive price, and valid duration.");
        }
        const service = await prisma.service.findFirst({
          where: { id, archivedAt: null },
          select: { id: true },
        });
        if (!service) throw new WorkflowError("Choose an active service.", 404);
        const updated = await prisma.service.update({
          where: { id },
          data: {
            name,
            category,
            description,
            price,
            duration,
            isAvailable: payload.isAvailable,
          },
        });
        return NextResponse.json({ ok: true, serviceId: updated.id });
      }

      case "setServiceAvailability": {
        const id = positiveId(payload.id, "Service");
        if (typeof payload.isAvailable !== "boolean") {
          throw new WorkflowError("Choose whether the service should be enabled or disabled.");
        }
        const service = await prisma.service.findFirst({
          where: { id, archivedAt: null },
          select: { id: true },
        });
        if (!service) throw new WorkflowError("Choose an active service.", 404);
        const updated = await prisma.service.update({
          where: { id },
          data: { isAvailable: payload.isAvailable },
        });
        return NextResponse.json({ ok: true, isAvailable: updated.isAvailable });
      }

      case "addStaff": {
        const name = text(payload.name);
        const position = text(payload.position);
        const shiftStart = text(payload.shiftStart) || "09:00";
        const shiftEnd = text(payload.shiftEnd) || "17:00";
        if (!name || !position || !isTime(shiftStart) || !isTime(shiftEnd) || shiftEnd <= shiftStart) {
          throw new WorkflowError("Enter a staff name, position, and valid shift hours.");
        }
        const serviceIds = Array.isArray(payload.serviceIds)
          ? [...new Set(payload.serviceIds.map(Number).filter((id) => Number.isInteger(id) && id > 0))]
          : [];
        const staffMember = await prisma.$transaction(async (transaction) => {
          const created = await transaction.staff.create({
            data: {
              name,
              position,
              shiftStart,
              shiftEnd,
              staffServices: { create: serviceIds.map((serviceId) => ({ serviceId })) },
            },
          });
          await transaction.staffAttendance.create({
            data: { staffId: created.id, date: localDate(), status: "Present", timeIn: localTime() },
          });
          await writeAudit(transaction, actor, {
            entityType: "STAFF",
            entityId: created.id,
            action: "CREATED",
            toState: "Present",
          });
          return created;
        });
        return NextResponse.json({ ok: true, staffId: staffMember.id });
      }

      case "addAppointment": {
        const customerId = await resolveCustomerId(
          payload.customerId,
          payload.customer,
        );
        const serviceId = await resolveServiceId(
          payload.serviceId,
          payload.service,
        );
        const staffIdValue = payload.staffId ?? payload.staff ?? null;
        const date = text(payload.date);
        const time = text(payload.time);
        validateDateTime(date, time);

        return await prisma.$transaction(async (transaction) => {
          await assertSlotAvailable(transaction, date, time);
          const service = await transaction.service.findUnique({ where: { id: serviceId } });
          if (!service || !service.isAvailable || service.archivedAt) {
            throw new WorkflowError("This service is currently unavailable.");
          }
          const staffId = staffIdValue === null || staffIdValue === ""
            ? null
            : await resolveStaffId(staffIdValue);
          if (staffId !== null) {
            await assertStaffAvailable(transaction, positiveId(staffId, "Staff"), [serviceId], date, time);
          }
          const appointment = await transaction.appointment.create({
            data: {
              customerId,
              serviceId,
              staffId,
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
          await writeAudit(transaction, actor, {
            entityType: "APPOINTMENT",
            entityId: appointment.id,
            appointmentId: appointment.id,
            action: "CREATED",
            toState: "PENDING",
          });
          return NextResponse.json({ ok: true, appointmentId: appointment.id });
        });
      }

      case "createPayment": {
        const appointmentId = positiveId(payload.appointmentId, "Appointment");
        const invoice = await prisma.$transaction(async (transaction) => {
          const appointment = await transaction.appointment.findUnique({
            where: { id: appointmentId },
            include: {
              service: true,
              appointmentServices: { include: { service: true }, orderBy: { position: "asc" } },
            },
          });
          if (!appointment) throw new WorkflowError("Choose an existing appointment.", 404);
          const appointmentStatus = normalizeAppointmentStatus(appointment.status);
          if (["CANCELLED", "NO_SHOW", "PENDING"].includes(appointmentStatus)) {
            throw new WorkflowError("Confirm an active appointment before creating its invoice.", 409);
          }
          return ensurePaymentInvoice(
            transaction,
            appointment,
            payload.complimentary === true,
          );
        });
        return NextResponse.json({ ok: true, paymentId: invoice.id });
      }

      case "addWalkInPayment": {
        const customerId = positiveId(payload.customerId, "Customer");
        const serviceId = positiveId(payload.serviceId, "Service");
        const staffId = payload.staffId ? positiveId(payload.staffId, "Staff") : null;
        const customer = await prisma.customer.findUnique({ where: { id: customerId } });
        const service = await prisma.service.findUnique({ where: { id: serviceId } });
        if (!customer || customer.archivedAt) throw new WorkflowError("Choose an active customer.");
        if (!service || !service.isAvailable || service.archivedAt) {
          throw new WorkflowError("Choose an available service.");
        }
        const now = new Date();
        const date = localDate(now);
        const time = localTime(now);
        const appointment = await prisma.$transaction(async (transaction) => {
          if (staffId) await assertStaffAvailable(transaction, staffId, [serviceId], date, time);
          const created = await transaction.appointment.create({
            data: {
              customerId,
              serviceId,
              staffId,
              date,
              time,
              status: "IN_SERVICE",
              isWalkIn: true,
              guests: 1,
            },
            include: { service: true },
          });
          await transaction.appointment.update({
            where: { id: created.id },
            data: {
              reservationCode: `BINI-${date.slice(0, 4)}-${String(created.id).padStart(4, "0")}`,
            },
          });
          const payment = await ensurePaymentInvoice(
            transaction,
            created,
            payload.complimentary === true,
          );
          await writeAudit(transaction, actor, {
            entityType: "APPOINTMENT",
            entityId: created.id,
            appointmentId: created.id,
            action: "WALK_IN_CREATED",
            toState: "IN_SERVICE",
          });
          return { appointment: created, payment };
        });
        return NextResponse.json({
          ok: true,
          appointmentId: appointment.appointment.id,
          paymentId: appointment.payment.id,
        }, { status: 201 });
      }

      case "updatePayment": {
        const id = positiveId(payload.id, "Payment");
        const method = text(payload.method).toUpperCase();
        const amountReceived = Number(payload.amountReceived);
        const referenceNo = text(payload.referenceNo);
        if (!PAYMENT_METHODS.includes(method)) {
          throw new WorkflowError("Choose Cash, GCash, or Card.");
        }
        if (!Number.isFinite(amountReceived) || amountReceived < 0) {
          throw new WorkflowError("Enter a valid amount received.");
        }
        if (method === "GCASH" && !referenceNo) {
          throw new WorkflowError("Enter the GCash reference number.");
        }
        if (referenceNo.length > 100) throw new WorkflowError("Reference number is too long.");

        const result = await prisma.$transaction(async (transaction) => {
          const payment = await transaction.payment.findUnique({
            where: { id },
            include: {
              appointment: {
                include: {
                  service: true,
                  appointmentServices: { include: { service: true }, orderBy: { position: "asc" } },
                },
              },
            },
          });
          if (!payment || !payment.appointmentId || !payment.appointment) {
            throw new WorkflowError("This payment is not linked to an appointment.", 409);
          }
          const appointmentStatus = normalizeAppointmentStatus(payment.appointment.status);
          if (["PENDING", "CANCELLED", "NO_SHOW"].includes(appointmentStatus)) {
            throw new WorkflowError("Confirm the appointment before collecting payment.", 409);
          }
          const status = normalizePaymentStatus(payment.status);
          if (!canTransitionPayment(status, "PAID")) {
            throw new WorkflowError(`Cannot mark a ${status} payment as paid.`, 409);
          }
          const total = payment.amount > 0
            ? payment.amount
            : getAppointmentServiceTotal(payment.appointment) ?? 0;
          if (!payment.complimentary && total <= 0) {
            throw new WorkflowError("The service price must be greater than ₱0.");
          }
          if (amountReceived < total) {
            throw new WorkflowError("Amount received is less than the total.");
          }
          const paidAt = new Date();
          const updated = await transaction.payment.update({
            where: { id },
            data: {
              amount: total,
              amountReceived,
              method,
              referenceNo: method === "GCASH" ? referenceNo : null,
              status: "PAID",
              paidAt,
              receiptCode: payment.receiptCode ??
                `BINI-R-${paidAt.getFullYear()}-${String(payment.id).padStart(6, "0")}`,
            },
          });
          await writeAudit(transaction, actor, {
            entityType: "PAYMENT",
            entityId: payment.id,
            appointmentId: payment.appointmentId ?? undefined,
            action: "PAYMENT_MARKED_PAID",
            fromState: status,
            toState: "PAID",
          });
          return {
            id: updated.id,
            appointmentId: payment.appointmentId,
            total,
          };
        });
        return NextResponse.json({
          ok: true,
          paymentId: result.id,
          appointmentId: result.appointmentId,
          status: "PAID",
          changeDue: method === "CASH" ? Math.max(0, amountReceived - result.total) : 0,
          nextStep: "COMPLETE_APPOINTMENT",
        });
      }

      case "refundPayment": {
        const id = positiveId(payload.id, "Payment");
        const reason = text(payload.reason);
        if (reason.length < 3 || reason.length > 300) {
          throw new WorkflowError("Enter a refund reason between 3 and 300 characters.");
        }
        await prisma.$transaction(async (transaction) => {
          const payment = await transaction.payment.findUnique({ where: { id } });
          if (!payment) throw new WorkflowError("Payment not found.", 404);
          const fromStatus = normalizePaymentStatus(payment.status);
          if (!canTransitionPayment(fromStatus, "REFUNDED")) {
            throw new WorkflowError("Only a paid payment can be refunded.", 409);
          }
          await transaction.payment.update({
            where: { id },
            data: { status: "REFUNDED" },
          });
          await writeAudit(transaction, actor, {
            entityType: "PAYMENT",
            entityId: payment.id,
            appointmentId: payment.appointmentId ?? undefined,
            action: "PAYMENT_REFUNDED",
            fromState: fromStatus,
            toState: "REFUNDED",
            reason,
          });
        });
        return NextResponse.json({ ok: true, paymentId: id, status: "REFUNDED" });
      }

      case "updateAppointmentStatus": {
        const id = positiveId(payload.id, "Appointment");
        const requested = text(payload.status).toUpperCase();
        const target = requested === "APPROVED" ? "CONFIRMED" : requested;
        const targetStatus = appointmentStatuses.find((status) => status === target);
        if (!targetStatus) {
          throw new WorkflowError("Choose a valid appointment status.");
        }
        const result = await updateAppointmentStatus(actor, id, targetStatus, payload);
        return NextResponse.json(result);
      }

      case "rescheduleAppointment": {
        const id = positiveId(payload.id, "Appointment");
        const date = text(payload.date);
        const time = text(payload.time);
        validateDateTime(date, time);
        return await prisma.$transaction(async (transaction) => {
          const current = await transaction.appointment.findUnique({
            where: { id },
            include: {
              service: true,
              appointmentServices: { include: { service: true }, orderBy: { position: "asc" } },
            },
          });
          if (!current) throw new WorkflowError("Appointment not found.", 404);
          if (!["PENDING", "CONFIRMED"].includes(normalizeAppointmentStatus(current.status))) {
            throw new WorkflowError("Only pending or confirmed appointments can be rescheduled.", 409);
          }
          let staffId = payload.staffId ? positiveId(payload.staffId, "Staff") : current.staffId;
          const serviceIds = getAppointmentServiceIds(current);
          await assertSlotAvailable(transaction, date, time, id);
          if (staffId && serviceIds.length) {
            await assertStaffAvailable(transaction, staffId, serviceIds, date, time, id);
          } else if (!staffId &&
            serviceIds.length &&
            normalizeAppointmentStatus(current.status) === "CONFIRMED") {
            staffId = await chooseAvailableStaff(transaction, serviceIds, date, time);
          }
          const oldSchedule = `${current.date} ${current.time}`;
          await transaction.reservationSlot.deleteMany({ where: { appointmentId: id } });
          await transaction.appointment.update({
            where: { id },
            data: { date, time, staffId },
          });
          await transaction.reservationSlot.create({
            data: { appointmentId: id, date, time },
          });
          await writeAudit(transaction, actor, {
            entityType: "APPOINTMENT",
            entityId: id,
            appointmentId: id,
            action: "RESCHEDULED",
            fromState: normalizeAppointmentStatus(current.status),
            toState: normalizeAppointmentStatus(current.status),
            note: `${oldSchedule} → ${date} ${time}`,
          });
          return NextResponse.json({ ok: true, appointmentId: id, date, time });
        });
      }

      case "reassignAppointment": {
        const id = positiveId(payload.id, "Appointment");
        const staffId = positiveId(payload.staffId, "Staff");
        await prisma.$transaction(async (transaction) => {
          const current = await transaction.appointment.findUnique({
            where: { id },
            include: { appointmentServices: true },
          });
          if (!current || !current.serviceId) throw new WorkflowError("Appointment or service not found.", 404);
          if (!isActiveAppointment(current.status)) throw new WorkflowError("Only active appointments can be reassigned.", 409);
          await assertStaffAvailable(
            transaction,
            staffId,
            getAppointmentServiceIds(current),
            current.date,
            current.time,
            id,
          );
          await transaction.appointment.update({ where: { id }, data: { staffId } });
          await writeAudit(transaction, actor, {
            entityType: "APPOINTMENT",
            entityId: id,
            appointmentId: id,
            action: "STAFF_REASSIGNED",
            note: `Staff ID ${current.staffId ?? "unassigned"} → ${staffId}`,
          });
        });
        return NextResponse.json({ ok: true, appointmentId: id, staffId });
      }

      case "previewAttendance": {
        const staffId = positiveId(payload.id, "Staff");
        const date = text(payload.date) || localDate();
        if (!validDate(date)) throw new WorkflowError("Choose a valid attendance date.");
        const staffMember = await prisma.staff.findUnique({ where: { id: staffId } });
        if (!staffMember) throw new WorkflowError("Staff member not found.", 404);
        const appointments = await prisma.appointment.findMany({
          where: {
            staffId,
            date: { gte: date },
            status: { in: ["PENDING", "CONFIRMED", "IN_SERVICE", "Pending", "Approved"] },
          },
          include: {
            customer: true,
            service: true,
            appointmentServices: { include: { service: true }, orderBy: { position: "asc" } },
          },
          orderBy: [{ date: "asc" }, { time: "asc" }],
        });
        return NextResponse.json({
          appointments: appointments.filter((appointment) =>
            isUpcoming(appointment.date, appointment.time) ||
            normalizeAppointmentStatus(appointment.status) === "IN_SERVICE"
          ).map((appointment) => ({
            id: appointment.id,
            customer: appointment.customer.name,
            service: getAppointmentServiceLabel(appointment),
            serviceIds: getAppointmentServiceIds(appointment),
            date: appointment.date,
            time: appointment.time,
            serviceId: appointment.serviceId,
            status: normalizeAppointmentStatus(appointment.status),
          })),
        });
      }

      case "updateAttendance": {
        const staffId = positiveId(payload.id, "Staff");
        const status = text(payload.attendance);
        const date = text(payload.date) || localDate();
        if (!["Present", "Absent"].includes(status)) {
          throw new WorkflowError("Choose Present or Absent.");
        }
        if (!validDate(date)) throw new WorkflowError("Choose a valid attendance date.");
        await prisma.$transaction(async (transaction) => {
          if (status === "Absent") {
            const upcoming = await transaction.appointment.findMany({
              where: {
                staffId,
                date: { gte: date },
                status: { in: ["PENDING", "CONFIRMED", "IN_SERVICE", "Pending", "Approved"] },
              },
              include: {
                customer: true,
                service: true,
                appointmentServices: { include: { service: true }, orderBy: { position: "asc" } },
              },
              orderBy: [{ date: "asc" }, { time: "asc" }],
            });
            const affected = upcoming.filter((appointment) =>
              isUpcoming(appointment.date, appointment.time) ||
              normalizeAppointmentStatus(appointment.status) === "IN_SERVICE"
            );
            if (affected.length) {
              throw new WorkflowError(
                "Resolve the affected appointments before marking staff absent.",
                409,
                { affectedAppointments: affected.map((appointment) => ({
                  id: appointment.id,
                  customer: appointment.customer.name,
                  service: getAppointmentServiceLabel(appointment),
                  serviceId: appointment.serviceId,
                  serviceIds: getAppointmentServiceIds(appointment),
                  date: appointment.date,
                  time: appointment.time,
                  status: normalizeAppointmentStatus(appointment.status),
                })) },
              );
            }
          }
          const previous = await transaction.staffAttendance.findUnique({
            where: { staffId_date: { staffId, date } },
          });
          await transaction.staffAttendance.upsert({
            where: { staffId_date: { staffId, date } },
            create: { staffId, date, status, timeIn: status === "Present" ? localTime() : null },
            update: {
              status,
              ...(status === "Present" ? { timeIn: localTime(), timeOut: null } : {}),
            },
          });
          await writeAudit(transaction, actor, {
            entityType: "STAFF_ATTENDANCE",
            entityId: staffId,
            action: "ATTENDANCE_CHANGED",
            fromState: previous?.status ?? null,
            toState: status,
            note: date,
          });
        });
        return NextResponse.json({ ok: true, staffId, date, status });
      }

      case "updateTimeOut": {
        const staffId = positiveId(payload.id, "Staff");
        const date = text(payload.date) || localDate();
        const record = await prisma.staffAttendance.findUnique({
          where: { staffId_date: { staffId, date } },
        });
        if (!record) throw new WorkflowError("Record attendance before entering a time out.", 409);
        if (record.status !== "Present") {
          throw new WorkflowError("Only staff marked present can clock out.", 409);
        }
        await prisma.$transaction(async (transaction) => {
          await transaction.staffAttendance.update({
            where: { id: record.id },
            data: { timeOut: localTime() },
          });
          await writeAudit(transaction, actor, {
            entityType: "STAFF_ATTENDANCE",
            entityId: staffId,
            action: "CLOCKED_OUT",
            fromState: record.status,
            toState: record.status,
            note: `${date} ${localTime()}`,
          });
        });
        return NextResponse.json({ ok: true });
      }

      case "archive": {
        const id = positiveId(payload.id, "Record");
        const type = text(payload.type);
        const activeAppointments = await prisma.appointment.count({
          where: {
            status: { in: ["PENDING", "CONFIRMED", "IN_SERVICE", "Pending", "Approved"] },
            ...(type === "customer" ? { customerId: id } :
              type === "service" ? { serviceId: id } :
                type === "staff" ? { staffId: id } : {}),
          },
        });
        if (!["customer", "service", "staff"].includes(type)) {
          throw new WorkflowError("This record cannot be archived.");
        }
        if (activeAppointments) {
          throw new WorkflowError(
            `This ${type} has ${activeAppointments} active appointment(s). Reassign or resolve them before archiving.`,
            409,
          );
        }
        const archivedAt = new Date();
        if (type === "customer") await prisma.customer.update({ where: { id }, data: { archivedAt } });
        else if (type === "service") await prisma.service.update({ where: { id }, data: { archivedAt, isAvailable: false } });
        else await prisma.staff.update({ where: { id }, data: { archivedAt } });
        await prisma.auditLog.create({
          data: {
            entityType: type.toUpperCase(),
            entityId: id,
            actorId: actor.id,
            actorEmail: actor.email,
            action: "ARCHIVED",
          },
        });
        return NextResponse.json({ ok: true, archivedAt: archivedAt.toISOString() });
      }

      default:
        return NextResponse.json({ error: "Unknown admin action." }, { status: 400 });
    }
  } catch (error) {
    if (error instanceof WorkflowError) {
      return NextResponse.json(
        { error: error.message, ...(error.details ? { details: error.details } : {}) },
        { status: error.status },
      );
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        return NextResponse.json({ error: "That time or payment is already linked." }, { status: 409 });
      }
      if (error.code === "P2025") {
        return NextResponse.json({ error: "Record not found." }, { status: 404 });
      }
    }
    console.error("Admin workflow action failed:", error);
    return NextResponse.json({ error: "The action could not be completed. Please retry." }, { status: 500 });
  }
}

async function resolveCustomerId(
  idValue: unknown,
  nameValue: unknown,
) {
  if (idValue !== undefined && idValue !== null && idValue !== "") {
    const id = positiveId(idValue, "Customer");
    const record = await prisma.customer.findUnique({ where: { id } });
    if (!record || record.archivedAt) throw new WorkflowError("Choose an active customer.");
    return id;
  }
  const name = text(nameValue);
  const record = await prisma.customer.findFirst({ where: { name, archivedAt: null } });
  if (!record) throw new WorkflowError("Choose an active customer.");
  return record.id;
}

async function resolveServiceId(idValue: unknown, nameValue: unknown) {
  if (idValue !== undefined && idValue !== null && idValue !== "") {
    const id = positiveId(idValue, "Service");
    const record = await prisma.service.findUnique({ where: { id } });
    if (!record || !record.isAvailable || record.archivedAt) {
      throw new WorkflowError("Choose an available service.");
    }
    return id;
  }
  const name = text(nameValue);
  const record = await prisma.service.findFirst({
    where: { name, archivedAt: null, isAvailable: true },
  });
  if (!record) throw new WorkflowError("Choose an available service.");
  return record.id;
}

async function resolveStaffId(value: unknown) {
  const id = Number(value);
  if (Number.isInteger(id) && id > 0) {
    const record = await prisma.staff.findUnique({ where: { id } });
    if (!record || record.archivedAt) throw new WorkflowError("Choose an active staff member.");
    return record.id;
  }
  const name = text(value);
  const record = await prisma.staff.findFirst({ where: { name, archivedAt: null } });
  if (!record) throw new WorkflowError("Choose an active staff member.");
  return record.id;
}

function isTime(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}
