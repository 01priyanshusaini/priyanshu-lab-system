import { Router, type IRouter } from "express";
import { db, billsTable, patientsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth } from "../lib/auth";
import { formatPatient } from "./patients";
import { paymentStatusFor } from "./visits-helpers";

const router: IRouter = Router();

router.get("/bills", requireAuth, async (req, res) => {
  const filter = req.query.paymentStatus as string | undefined;
  const bills = await db
    .select()
    .from(billsTable)
    .orderBy(desc(billsTable.createdAt));
  const result = await Promise.all(
    bills.map(async (b) => {
      const [patient] = await db
        .select()
        .from(patientsTable)
        .where(eq(patientsTable.id, b.patientId));
      return {
        id: b.id,
        billCode: b.billCode,
        visitId: b.visitId,
        patientName: patient?.name ?? "Unknown",
        patientCode: patient?.patientCode ?? "",
        subtotal: b.subtotal,
        discount: b.discount,
        total: b.total,
        amountPaid: b.amountPaid,
        balanceDue: Math.max(0, b.total - b.amountPaid),
        paymentStatus: paymentStatusFor(b.total, b.amountPaid),
        createdAt: b.createdAt.toISOString(),
      };
    }),
  );
  const filtered =
    filter && filter !== "all"
      ? result.filter((r) => r.paymentStatus === filter)
      : result;
  res.json(filtered);
});

router.get("/bills/:id", requireAuth, async (req, res) => {
  const [bill] = await db
    .select()
    .from(billsTable)
    .where(eq(billsTable.id, String(req.params["id"])));
  if (!bill) {
    res.status(404).json({ error: "Bill not found" });
    return;
  }
  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.id, bill.patientId));
  res.json(formatBill(bill, patient));
});

router.post("/bills/:id/payment", requireAuth, async (req, res) => {
  const amountPaid = Number(req.body?.amountPaid);
  if (Number.isNaN(amountPaid) || amountPaid < 0) {
    res.status(400).json({ error: "amountPaid must be a non-negative number" });
    return;
  }
  const [existing] = await db
    .select()
    .from(billsTable)
    .where(eq(billsTable.id, String(req.params["id"])));
  if (!existing) {
    res.status(404).json({ error: "Bill not found" });
    return;
  }
  const capped = Math.min(amountPaid, existing.total);
  const [updated] = await db
    .update(billsTable)
    .set({ amountPaid: capped })
    .where(eq(billsTable.id, String(req.params["id"])))
    .returning();
  const [patient] = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.id, updated.patientId));
  res.json(formatBill(updated, patient));
});

function formatBill(
  bill: typeof billsTable.$inferSelect,
  patient: typeof patientsTable.$inferSelect | undefined,
) {
  return {
    id: bill.id,
    billCode: bill.billCode,
    visitId: bill.visitId,
    patient: patient ? formatPatient(patient) : null,
    lines: bill.lines ?? [],
    subtotal: bill.subtotal,
    discount: bill.discount,
    total: bill.total,
    amountPaid: bill.amountPaid,
    balanceDue: Math.max(0, bill.total - bill.amountPaid),
    paymentStatus: paymentStatusFor(bill.total, bill.amountPaid),
    createdAt: bill.createdAt.toISOString(),
  };
}

export default router;
