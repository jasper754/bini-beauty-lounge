export type Customer = {
  id: number;
  name: string;
  phone: string;
  email?: string | null;
  registeredAt?: string | null;
  accountStatus?: string;
  archivedAt?: string | null;
};

export type Service = {
  id: number;
  name: string;
  category: string;
  description: string;
  price: number;
  duration: number;
  isAvailable?: boolean;
  archivedAt?: string | null;
};

export type Staff = {
  id: number;
  name: string;
  position: string;
  attendance: string;
  isOnShift?: boolean;
  archivedAt?: string | null;
  shiftStart: string;
  shiftEnd: string;
  servicesOffered: string[];
  serviceIds: number[];
  todaysAppointmentsCount: number;
  nextAppointment: {
    customer: string;
    service: string;
    date: string;
    time: string;
  } | null;
  upcomingAppointments: {
    id: number;
    customer: string;
    service: string;
    date: string;
    time: string;
    status: string;
  }[];
  attendanceHistory: {
    id: number;
    date: string;
    status: string;
    timeIn: string | null;
    timeOut: string | null;
    note: string | null;
  }[];
};

export type Appointment = {
  id: number;
  customerId: number;
  reservationId?: string;
  customer: string;
  email?: string | null;
  phone?: string;
  serviceId: number | null;
  serviceIds?: number[];
  service: string;
  servicePrice: number | null;
  staffId: number | null;
  staff: string;
  date: string;
  time: string;
  guests?: number;
  tablePreference?: string | null;
  notes?: string | null;
  submittedAt?: string;
  isWalkIn?: boolean;
  status: string;
  paymentId: number | null;
  paymentStatus: string;
  paymentAmount: number;
};

export type Payment = {
  id: number;
  customerId: number;
  customer: string;
  appointmentId: number | null;
  appointmentDate: string | null;
  appointmentTime: string | null;
  appointmentStatus: string | null;
  serviceId: number | null;
  service: string;
  amount: number;
  amountNeedsRepair?: boolean;
  amountReceived: number;
  method: string;
  referenceNo: string | null;
  receiptCode: string | null;
  status: string;
  complimentary: boolean;
  paidAt: string | null;
  createdAt: string;
};

export type Summary = {
  collected: number;
  pending: number;
  todaySales: number;
};

export type AuditEntry = {
  id: number;
  entityType: string;
  entityId: number;
  appointmentId: number | null;
  actorId: number | null;
  actorEmail: string;
  action: string;
  fromState: string | null;
  toState: string | null;
  reason: string | null;
  note: string | null;
  createdAt: string;
};
