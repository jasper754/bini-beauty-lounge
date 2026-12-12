CREATE TABLE IF NOT EXISTS "DatabaseProcedureRequest" (
  "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
  "procedureName" TEXT NOT NULL,
  "appointmentId" INTEGER NOT NULL,
  "requestedBy" TEXT NOT NULL DEFAULT 'database',
  "executedAt" DATETIME,
  FOREIGN KEY ("appointmentId") REFERENCES "Appointment"("id") ON DELETE CASCADE
);

CREATE TRIGGER IF NOT EXISTS "trg_appointment_status_audit"
AFTER UPDATE OF "status" ON "Appointment"
WHEN OLD."status" IS NOT NEW."status"
BEGIN
  INSERT INTO "AuditLog" (
    "entityType",
    "entityId",
    "appointmentId",
    "actorEmail",
    "action",
    "fromState",
    "toState",
    "createdAt"
  )
  VALUES (
    'APPOINTMENT',
    NEW."id",
    NEW."id",
    'database-trigger',
    'STATUS_CHANGED',
    OLD."status",
    NEW."status",
    CURRENT_TIMESTAMP
  );
END;

CREATE TRIGGER IF NOT EXISTS "trg_appointment_slot_cleanup"
AFTER UPDATE OF "status" ON "Appointment"
WHEN UPPER(NEW."status") IN ('CANCELLED', 'NO_SHOW', 'COMPLETED')
BEGIN
  DELETE FROM "ReservationSlot"
  WHERE "appointmentId" = NEW."id";
END;

CREATE TRIGGER IF NOT EXISTS "trg_payment_paid_at"
AFTER UPDATE OF "status" ON "Payment"
WHEN UPPER(NEW."status") = 'PAID'
  AND NEW."paidAt" IS NULL
BEGIN
  UPDATE "Payment"
  SET "paidAt" = CURRENT_TIMESTAMP
  WHERE "id" = NEW."id";
END;

CREATE TRIGGER IF NOT EXISTS "trg_database_cancel_appointment"
AFTER INSERT ON "DatabaseProcedureRequest"
WHEN NEW."procedureName" = 'CANCEL_APPOINTMENT'
  AND NEW."executedAt" IS NULL
BEGIN
  UPDATE "Appointment"
  SET "status" = 'CANCELLED'
  WHERE "id" = NEW."appointmentId";

  DELETE FROM "ReservationSlot"
  WHERE "appointmentId" = NEW."appointmentId";

  UPDATE "DatabaseProcedureRequest"
  SET "executedAt" = CURRENT_TIMESTAMP
  WHERE "id" = NEW."id";
END;

CREATE VIEW IF NOT EXISTS "DatabaseUserFunctions" AS
SELECT
  "id" AS "appointmentId",
  UPPER(TRIM("status")) AS "normalizedStatus",
  CASE
    WHEN UPPER(TRIM("status")) IN ('PENDING', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED')
      THEN 1
    ELSE 0
  END AS "isActive",
  CASE
    WHEN UPPER(TRIM("status")) = 'CANCELLED' THEN 1
    WHEN UPPER(TRIM("status")) = 'NO_SHOW' THEN 1
    ELSE 0
  END AS "isUnavailable",
  CASE
    WHEN "guests" > 0 THEN "guests"
    ELSE 1
  END AS "effectiveGuestCount"
FROM "Appointment";
