import { db, patientsTable, testsTable, reportsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export async function formatReportSummary(
  report: typeof reportsTable.$inferSelect,
) {
  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.id, report.patientId));
  const [test] = await db
    .select()
    .from(testsTable)
    .where(eq(testsTable.id, report.testId));
  return {
    id: report.id,
    reportCode: report.reportCode,
    visitId: report.visitId,
    patientId: report.patientId,
    patientName: patient?.name ?? "Unknown",
    patientCode: patient?.patientCode ?? "",
    testId: report.testId,
    testName: test?.name ?? "Unknown",
    testCode: test?.code ?? "",
    status: report.status,
    completedAt: report.completedAt?.toISOString(),
    createdAt: report.createdAt.toISOString(),
  };
}
