import {
  db,
  visitsTable,
  patientsTable,
  billsTable,
  reportsTable,
} from "@workspace/db";
import { eq, desc } from "drizzle-orm";

export type PaymentStatus = "paid" | "partial" | "unpaid";
export type ReportStatus = "pending" | "completed" | "partial";

export function paymentStatusFor(total: number, paid: number): PaymentStatus {
  if (total <= 0) return "paid";
  if (paid <= 0) return "unpaid";
  if (paid >= total - 0.001) return "paid";
  return "partial";
}

export function reportStatusFor(reports: { status: string }[]): ReportStatus {
  if (reports.length === 0) return "pending";
  const completed = reports.filter((r) => r.status === "completed").length;
  if (completed === reports.length) return "completed";
  if (completed === 0) return "pending";
  return "partial";
}

export async function listVisitSummariesForPatient(patientId: string) {
  const visits = await db
    .select()
    .from(visitsTable)
    .where(eq(visitsTable.patientId, patientId))
    .orderBy(desc(visitsTable.createdAt));
  return Promise.all(visits.map((v) => buildVisitSummary(v)));
}

export async function buildVisitSummary(
  visit: typeof visitsTable.$inferSelect,
) {
  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.id, visit.patientId));
  const [bill] = await db
    .select()
    .from(billsTable)
    .where(eq(billsTable.visitId, visit.id));
  const reports = await db
    .select()
    .from(reportsTable)
    .where(eq(reportsTable.visitId, visit.id));
  const total = bill?.total ?? 0;
  const paid = bill?.amountPaid ?? 0;
  return {
    id: visit.id,
    visitCode: visit.visitCode,
    patientId: visit.patientId,
    patientName: patient?.name ?? "Unknown",
    patientCode: patient?.patientCode ?? "",
    testCount: reports.length,
    totalAmount: total,
    amountPaid: paid,
    paymentStatus: paymentStatusFor(total, paid),
    reportStatus: reportStatusFor(reports),
    createdAt: visit.createdAt.toISOString(),
  };
}
