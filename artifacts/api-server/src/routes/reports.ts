import { Router, type IRouter } from "express";
import {
  db,
  reportsTable,
  patientsTable,
  testsTable,
  type ReportResultEntry,
} from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { formatPatient } from "./patients";
import { formatTest } from "./tests";
import { formatReportSummary } from "./reports-helpers";

const router: IRouter = Router();

router.get("/reports", requireAuth, async (req, res) => {
  const status = req.query.status as string | undefined;
  const reports = await db
    .select()
    .from(reportsTable)
    .orderBy(desc(reportsTable.createdAt));
  let summaries = await Promise.all(reports.map((r) => formatReportSummary(r)));
  if (status === "pending") {
    summaries = summaries.filter((s) => s.status === "pending");
  } else if (status === "completed") {
    summaries = summaries.filter((s) => s.status === "completed");
  }
  res.json(summaries);
});

router.get("/reports/:id", requireAuth, async (req, res) => {
  const [report] = await db
    .select()
    .from(reportsTable)
    .where(eq(reportsTable.id, String(req.params["id"])));
  if (!report) {
    res.status(404).json({ error: "Report not found" });
    return;
  }
  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.id, report.patientId));
  const [test] = await db
    .select()
    .from(testsTable)
    .where(eq(testsTable.id, report.testId));
  res.json({
    id: report.id,
    reportCode: report.reportCode,
    visitId: report.visitId,
    patient: patient ? formatPatient(patient) : null,
    test: test ? formatTest(test) : null,
    results: report.results ?? [],
    notes: report.notes,
    status: report.status,
    completedAt: report.completedAt?.toISOString(),
    createdAt: report.createdAt.toISOString(),
  });
});

router.put("/reports/:id", requireAuth, async (req, res) => {
  const body = req.body ?? {};
  if (!Array.isArray(body.results) || typeof body.status !== "string") {
    res.status(400).json({ error: "results and status are required" });
    return;
  }
  const results: ReportResultEntry[] = body.results.map((r: ReportResultEntry) => ({
    name: String(r.name ?? ""),
    unit: String(r.unit ?? ""),
    referenceRange: String(r.referenceRange ?? ""),
    value: String(r.value ?? ""),
    flag: (r.flag as ReportResultEntry["flag"]) ?? "normal",
  }));
  const status = body.status === "completed" ? "completed" : "pending";
  const completedAt = status === "completed" ? new Date() : null;
  const [updated] = await db
    .update(reportsTable)
    .set({
      results,
      notes: typeof body.notes === "string" ? body.notes : "",
      status,
      completedAt,
    })
    .where(eq(reportsTable.id, String(req.params["id"])))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Report not found" });
    return;
  }
  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.id, updated.patientId));
  const [test] = await db
    .select()
    .from(testsTable)
    .where(eq(testsTable.id, updated.testId));
  res.json({
    id: updated.id,
    reportCode: updated.reportCode,
    visitId: updated.visitId,
    patient: patient ? formatPatient(patient) : null,
    test: test ? formatTest(test) : null,
    results: updated.results ?? [],
    notes: updated.notes,
    status: updated.status,
    completedAt: updated.completedAt?.toISOString(),
    createdAt: updated.createdAt.toISOString(),
  });
});

export default router;
