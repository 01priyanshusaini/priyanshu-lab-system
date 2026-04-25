import { Router, type IRouter } from "express";
import {
  db,
  visitsTable,
  patientsTable,
  billsTable,
  testsTable,
  reportsTable,
  type BillLineItem,
  type ReportResultEntry,
} from "@workspace/db";
import { eq, desc, inArray } from "drizzle-orm";
import {
  newId,
  nextVisitCode,
  nextBillCode,
  nextReportCode,
} from "../lib/codes";
import { requireAuth } from "../lib/auth";
import { formatPatient } from "./patients";
import { buildVisitSummary, paymentStatusFor } from "./visits-helpers";
import { formatReportSummary } from "./reports-helpers";

const router: IRouter = Router();

router.get("/visits", requireAuth, async (req, res) => {
  const status = req.query.status as string | undefined;
  const visits = await db
    .select()
    .from(visitsTable)
    .orderBy(desc(visitsTable.createdAt));
  let summaries = await Promise.all(visits.map((v) => buildVisitSummary(v)));
  if (status === "pending") {
    summaries = summaries.filter(
      (s) => s.reportStatus === "pending" || s.reportStatus === "partial",
    );
  } else if (status === "completed") {
    summaries = summaries.filter((s) => s.reportStatus === "completed");
  }
  res.json(summaries);
});

router.post("/visits", requireAuth, async (req, res) => {
  const body = req.body ?? {};
  const { patientId, testIds } = body;
  if (typeof patientId !== "string" || !Array.isArray(testIds) || testIds.length === 0) {
    res.status(400).json({ error: "patientId and at least one testId are required" });
    return;
  }
  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.id, patientId));
  if (!patient) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }
  const tests = await db
    .select()
    .from(testsTable)
    .where(inArray(testsTable.id, testIds as string[]));
  if (tests.length === 0) {
    res.status(400).json({ error: "No valid tests selected" });
    return;
  }
  const visitId = newId();
  const visitCode = await nextVisitCode();
  await db.insert(visitsTable).values({
    id: visitId,
    visitCode,
    patientId,
    notes: typeof body.notes === "string" ? body.notes : "",
  });

  const lines: BillLineItem[] = tests.map((t) => ({
    testId: t.id,
    testCode: t.code,
    testName: t.name,
    price: t.price,
  }));
  const subtotal = lines.reduce((sum, l) => sum + l.price, 0);
  const discount = typeof body.discount === "number" ? body.discount : 0;
  const total = Math.max(0, subtotal - discount);
  const amountPaid = typeof body.amountPaid === "number" ? Math.min(body.amountPaid, total) : 0;

  const billId = newId();
  const billCode = await nextBillCode();
  await db.insert(billsTable).values({
    id: billId,
    billCode,
    visitId,
    patientId,
    lines,
    subtotal,
    discount,
    total,
    amountPaid,
  });

  for (const test of tests) {
    const reportId = newId();
    const reportCode = await nextReportCode();
    const initialResults: ReportResultEntry[] = (test.parameters ?? []).map(
      (p) => ({
        name: p.name,
        unit: p.unit,
        referenceRange: p.referenceRange,
        value: "",
        flag: "normal" as const,
      }),
    );
    await db.insert(reportsTable).values({
      id: reportId,
      reportCode,
      visitId,
      patientId,
      testId: test.id,
      results: initialResults,
      notes: "",
      status: "pending",
    });
  }

  return sendVisit(res, visitId, 201);
});

router.get("/visits/:id", requireAuth, async (req, res) => {
  await sendVisit(res, String(req.params["id"]), 200);
});

router.delete("/visits/:id", requireAuth, async (req, res) => {
  await db.delete(reportsTable).where(eq(reportsTable.visitId, String(req.params["id"])));
  await db.delete(billsTable).where(eq(billsTable.visitId, String(req.params["id"])));
  await db.delete(visitsTable).where(eq(visitsTable.id, String(req.params["id"])));
  res.json({ success: true });
});

async function sendVisit(res: Parameters<typeof router.get>[1] extends never ? never : import("express").Response, visitId: string, statusCode: number) {
  const [visit] = await db
    .select()
    .from(visitsTable)
    .where(eq(visitsTable.id, visitId));
  if (!visit) {
    res.status(404).json({ error: "Visit not found" });
    return;
  }
  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.id, visit.patientId));
  const [bill] = await db
    .select()
    .from(billsTable)
    .where(eq(billsTable.visitId, visitId));
  const reports = await db
    .select()
    .from(reportsTable)
    .where(eq(reportsTable.visitId, visitId));

  const reportSummaries = await Promise.all(
    reports.map((r) => formatReportSummary(r)),
  );

  const billPayload = bill
    ? {
        id: bill.id,
        billCode: bill.billCode,
        visitId: bill.visitId,
        patient: formatPatient(patient),
        lines: bill.lines ?? [],
        subtotal: bill.subtotal,
        discount: bill.discount,
        total: bill.total,
        amountPaid: bill.amountPaid,
        balanceDue: Math.max(0, bill.total - bill.amountPaid),
        paymentStatus: paymentStatusFor(bill.total, bill.amountPaid),
        createdAt: bill.createdAt.toISOString(),
      }
    : null;

  res.status(statusCode).json({
    id: visit.id,
    visitCode: visit.visitCode,
    patient: formatPatient(patient),
    bill: billPayload,
    reports: reportSummaries,
    notes: visit.notes,
    createdAt: visit.createdAt.toISOString(),
  });
}

export default router;
