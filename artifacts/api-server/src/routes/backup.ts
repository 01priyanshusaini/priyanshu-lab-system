import { Router, type IRouter } from "express";
import {
  db,
  patientsTable,
  testsTable,
  visitsTable,
  billsTable,
  reportsTable,
  settingsTable,
  patientCounterTable,
  testCounterTable,
  visitCounterTable,
  billCounterTable,
  reportCounterTable,
  type BillLineItem,
  type TestParameterDef,
  type ReportResultEntry,
} from "@workspace/db";
import { sql } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { ensureSettings } from "./settings";
import { eq } from "drizzle-orm";
import { setCounter } from "../lib/codes";

const router: IRouter = Router();

router.get("/backup/export", requireAuth, async (_req, res) => {
  await ensureSettings();
  const [settings] = await db.select().from(settingsTable).where(eq(settingsTable.id, 1));
  const patients = await db.select().from(patientsTable);
  const tests = await db.select().from(testsTable);
  const visits = await db.select().from(visitsTable);
  const bills = await db.select().from(billsTable);
  const reports = await db.select().from(reportsTable);

  const snapshot = {
    version: "1.0",
    exportedAt: new Date().toISOString(),
    settings,
    patients: patients.map((p) => ({
      ...p,
      createdAt: p.createdAt.toISOString(),
    })),
    tests: tests.map((t) => ({ ...t, createdAt: t.createdAt.toISOString() })),
    visits: visits.map((v) => ({
      ...v,
      createdAt: v.createdAt.toISOString(),
    })),
    bills: bills.map((b) => ({ ...b, createdAt: b.createdAt.toISOString() })),
    reports: reports.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      completedAt: r.completedAt?.toISOString() ?? null,
    })),
  };

  res.setHeader(
    "Content-Disposition",
    `attachment; filename="pathlab-backup-${new Date().toISOString().slice(0, 10)}.json"`,
  );
  res.json(snapshot);
});

router.post("/backup/import", requireAuth, async (req, res) => {
  const snapshot = req.body ?? {};
  if (!snapshot || !Array.isArray(snapshot.patients)) {
    res.status(400).json({ error: "Invalid backup file" });
    return;
  }

  await db.delete(reportsTable).where(sql`true`);
  await db.delete(billsTable).where(sql`true`);
  await db.delete(visitsTable).where(sql`true`);
  await db.delete(testsTable).where(sql`true`);
  await db.delete(patientsTable).where(sql`true`);

  if (snapshot.settings) {
    await db.delete(settingsTable).where(sql`true`);
    await db.insert(settingsTable).values({
      id: 1,
      labName: snapshot.settings.labName ?? "",
      labAddress: snapshot.settings.labAddress ?? "",
      labPhone: snapshot.settings.labPhone ?? "",
      labEmail: snapshot.settings.labEmail ?? "",
      labLicense: snapshot.settings.labLicense ?? "",
      doctorName: snapshot.settings.doctorName ?? "",
      doctorQualification: snapshot.settings.doctorQualification ?? "",
      doctorRegistration: snapshot.settings.doctorRegistration ?? "",
      doctorSignature: snapshot.settings.doctorSignature ?? "",
      reportFooter: snapshot.settings.reportFooter ?? "",
      currencySymbol: snapshot.settings.currencySymbol ?? "₹",
    });
  }

  for (const p of snapshot.patients) {
    await db.insert(patientsTable).values({
      id: p.id,
      patientCode: p.patientCode,
      name: p.name,
      age: p.age,
      gender: p.gender,
      phone: p.phone ?? "",
      email: p.email ?? "",
      address: p.address ?? "",
      referredBy: p.referredBy ?? "",
      createdAt: new Date(p.createdAt),
    });
  }
  for (const t of snapshot.tests ?? []) {
    await db.insert(testsTable).values({
      id: t.id,
      code: t.code,
      name: t.name,
      category: t.category,
      price: t.price,
      sampleType: t.sampleType,
      parameters: (t.parameters ?? []) as TestParameterDef[],
      createdAt: new Date(t.createdAt),
    });
  }
  for (const v of snapshot.visits ?? []) {
    await db.insert(visitsTable).values({
      id: v.id,
      visitCode: v.visitCode,
      patientId: v.patientId,
      notes: v.notes ?? "",
      createdAt: new Date(v.createdAt),
    });
  }
  for (const b of snapshot.bills ?? []) {
    await db.insert(billsTable).values({
      id: b.id,
      billCode: b.billCode,
      visitId: b.visitId,
      patientId: b.patientId,
      lines: (b.lines ?? []) as BillLineItem[],
      subtotal: b.subtotal ?? 0,
      discount: b.discount ?? 0,
      total: b.total ?? 0,
      amountPaid: b.amountPaid ?? 0,
      createdAt: new Date(b.createdAt),
    });
  }
  for (const r of snapshot.reports ?? []) {
    await db.insert(reportsTable).values({
      id: r.id,
      reportCode: r.reportCode,
      visitId: r.visitId,
      patientId: r.patientId,
      testId: r.testId,
      results: (r.results ?? []) as ReportResultEntry[],
      notes: r.notes ?? "",
      status: r.status ?? "pending",
      completedAt: r.completedAt ? new Date(r.completedAt) : null,
      createdAt: new Date(r.createdAt),
    });
  }

  await setCounter("patient", (snapshot.patients?.length ?? 0) + 1);
  await setCounter("test", (snapshot.tests?.length ?? 0) + 1);
  await setCounter("visit", (snapshot.visits?.length ?? 0) + 1);
  await setCounter("bill", (snapshot.bills?.length ?? 0) + 1);
  await setCounter("report", (snapshot.reports?.length ?? 0) + 1);

  res.json({ success: true, message: "Backup imported successfully" });
});

router.post("/backup/reset", requireAuth, async (req, res) => {
  if (req.body?.confirmation !== "DELETE ALL") {
    res.status(400).json({
      error: "Confirmation phrase 'DELETE ALL' is required to reset.",
    });
    return;
  }
  await db.delete(reportsTable).where(sql`true`);
  await db.delete(billsTable).where(sql`true`);
  await db.delete(visitsTable).where(sql`true`);
  await db.delete(testsTable).where(sql`true`);
  await db.delete(patientsTable).where(sql`true`);
  await db.delete(patientCounterTable).where(sql`true`);
  await db.delete(testCounterTable).where(sql`true`);
  await db.delete(visitCounterTable).where(sql`true`);
  await db.delete(billCounterTable).where(sql`true`);
  await db.delete(reportCounterTable).where(sql`true`);
  res.json({ success: true, message: "All data has been deleted." });
});

export default router;
