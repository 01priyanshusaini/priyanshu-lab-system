import { Router, type IRouter } from "express";
import {
  db,
  patientsTable,
  visitsTable,
  billsTable,
  reportsTable,
  testsTable,
} from "@workspace/db";
import { sql, gte, desc } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.get("/dashboard/stats", requireAuth, async (_req, res) => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [{ count: totalPatients }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(patientsTable);
  const [{ count: totalTests }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(testsTable);

  const allBills = await db.select().from(billsTable);
  const today = allBills.filter((b) => b.createdAt >= startOfDay);
  const todaysCollection = today.reduce((sum, b) => sum + b.amountPaid, 0);
  const totalRevenue = allBills.reduce((sum, b) => sum + b.amountPaid, 0);
  const pendingDues = allBills.reduce(
    (sum, b) => sum + Math.max(0, b.total - b.amountPaid),
    0,
  );

  const reports = await db.select().from(reportsTable);
  const pendingReports = reports.filter((r) => r.status === "pending").length;
  const completedReports = reports.filter((r) => r.status === "completed").length;

  const visitsToday = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(visitsTable)
    .where(gte(visitsTable.createdAt, startOfDay));

  res.json({
    totalPatients,
    totalTests,
    todaysCollection,
    pendingDues,
    pendingReports,
    completedReports,
    todaysVisits: visitsToday[0]?.count ?? 0,
    totalRevenue,
  });
});

router.get("/dashboard/recent-activity", requireAuth, async (_req, res) => {
  const items: Array<{
    id: string;
    kind: "patient_created" | "visit_created" | "payment_received" | "report_completed";
    title: string;
    subtitle: string;
    amount?: number;
    timestamp: string;
  }> = [];

  const recentPatients = await db
    .select()
    .from(patientsTable)
    .orderBy(desc(patientsTable.createdAt))
    .limit(8);
  const recentVisits = await db
    .select()
    .from(visitsTable)
    .orderBy(desc(visitsTable.createdAt))
    .limit(8);
  const recentReports = await db
    .select()
    .from(reportsTable)
    .orderBy(desc(reportsTable.completedAt))
    .limit(8);
  const recentBills = await db
    .select()
    .from(billsTable)
    .orderBy(desc(billsTable.createdAt))
    .limit(8);

  for (const p of recentPatients) {
    items.push({
      id: `patient-${p.id}`,
      kind: "patient_created",
      title: `New patient: ${p.name}`,
      subtitle: p.patientCode,
      timestamp: p.createdAt.toISOString(),
    });
  }
  for (const v of recentVisits) {
    const [pat] = await db
      .select()
      .from(patientsTable)
      .where(sql`${patientsTable.id} = ${v.patientId}`);
    items.push({
      id: `visit-${v.id}`,
      kind: "visit_created",
      title: `Visit recorded: ${v.visitCode}`,
      subtitle: pat?.name ?? "Patient",
      timestamp: v.createdAt.toISOString(),
    });
  }
  for (const b of recentBills.filter((b) => b.amountPaid > 0)) {
    const [pat] = await db
      .select()
      .from(patientsTable)
      .where(sql`${patientsTable.id} = ${b.patientId}`);
    items.push({
      id: `bill-${b.id}`,
      kind: "payment_received",
      title: `Payment received`,
      subtitle: `${b.billCode} • ${pat?.name ?? "Patient"}`,
      amount: b.amountPaid,
      timestamp: b.createdAt.toISOString(),
    });
  }
  for (const r of recentReports.filter((r) => r.status === "completed" && r.completedAt)) {
    const [pat] = await db
      .select()
      .from(patientsTable)
      .where(sql`${patientsTable.id} = ${r.patientId}`);
    items.push({
      id: `report-${r.id}`,
      kind: "report_completed",
      title: `Report completed: ${r.reportCode}`,
      subtitle: pat?.name ?? "Patient",
      timestamp: r.completedAt!.toISOString(),
    });
  }

  items.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
  res.json(items.slice(0, 12));
});

router.get("/dashboard/revenue-chart", requireAuth, async (_req, res) => {
  const days = 14;
  const result: { date: string; revenue: number; visits: number }[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const allBills = await db.select().from(billsTable);
  const allVisits = await db.select().from(visitsTable);

  for (let i = days - 1; i >= 0; i--) {
    const start = new Date(today);
    start.setDate(today.getDate() - i);
    const end = new Date(start);
    end.setDate(start.getDate() + 1);
    const revenue = allBills
      .filter((b) => b.createdAt >= start && b.createdAt < end)
      .reduce((sum, b) => sum + b.amountPaid, 0);
    const visits = allVisits.filter(
      (v) => v.createdAt >= start && v.createdAt < end,
    ).length;
    result.push({
      date: start.toISOString().slice(0, 10),
      revenue,
      visits,
    });
  }

  res.json(result);
});

export default router;
