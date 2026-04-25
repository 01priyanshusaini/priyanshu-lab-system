import { Router, type IRouter } from "express";
import { db, patientsTable } from "@workspace/db";
import { eq, ilike, or, desc } from "drizzle-orm";
import { newId, nextPatientCode } from "../lib/codes";
import { requireAuth } from "../lib/auth";
import { listVisitSummariesForPatient } from "./visits-helpers";

const router: IRouter = Router();

router.get("/patients", requireAuth, async (req, res) => {
  const search = (req.query.search as string | undefined)?.trim();
  const where = search
    ? or(
        ilike(patientsTable.name, `%${search}%`),
        ilike(patientsTable.phone, `%${search}%`),
        ilike(patientsTable.patientCode, `%${search}%`),
      )
    : undefined;
  const rows = await db
    .select()
    .from(patientsTable)
    .where(where)
    .orderBy(desc(patientsTable.createdAt));
  res.json(rows.map(formatPatient));
});

router.get("/patients/:id", requireAuth, async (req, res) => {
  const rows = await db
    .select()
    .from(patientsTable)
    .where(eq(patientsTable.id, String(req.params["id"])));
  const row = rows[0];
  if (!row) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }
  const visits = await listVisitSummariesForPatient(row.id);
  res.json({ ...formatPatient(row), visits });
});

router.post("/patients", requireAuth, async (req, res) => {
  const body = req.body ?? {};
  const { name, age, gender, phone } = body;
  if (
    typeof name !== "string" ||
    typeof age !== "number" ||
    typeof gender !== "string" ||
    typeof phone !== "string"
  ) {
    res.status(400).json({ error: "Missing required patient fields" });
    return;
  }
  const id = newId();
  const code = await nextPatientCode();
  const [row] = await db
    .insert(patientsTable)
    .values({
      id,
      patientCode: code,
      name: name.trim(),
      age,
      gender,
      phone: phone.trim(),
      email: (body.email ?? "").toString(),
      address: (body.address ?? "").toString(),
      referredBy: (body.referredBy ?? "").toString(),
    })
    .returning();
  res.status(201).json(formatPatient(row));
});

router.put("/patients/:id", requireAuth, async (req, res) => {
  const body = req.body ?? {};
  const updates: Record<string, unknown> = {};
  for (const key of [
    "name",
    "age",
    "gender",
    "phone",
    "email",
    "address",
    "referredBy",
  ]) {
    if (body[key] !== undefined) updates[key] = body[key];
  }
  const rows = await db
    .update(patientsTable)
    .set(updates)
    .where(eq(patientsTable.id, String(req.params["id"])))
    .returning();
  const row = rows[0];
  if (!row) {
    res.status(404).json({ error: "Patient not found" });
    return;
  }
  res.json(formatPatient(row));
});

router.delete("/patients/:id", requireAuth, async (req, res) => {
  await db.delete(patientsTable).where(eq(patientsTable.id, String(req.params["id"])));
  res.json({ success: true });
});

export function formatPatient(row: typeof patientsTable.$inferSelect) {
  return {
    id: row.id,
    patientCode: row.patientCode,
    name: row.name,
    age: row.age,
    gender: row.gender,
    phone: row.phone,
    email: row.email,
    address: row.address,
    referredBy: row.referredBy,
    createdAt: row.createdAt.toISOString(),
  };
}

export default router;
