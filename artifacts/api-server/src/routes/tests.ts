import { Router, type IRouter } from "express";
import { db, testsTable, type TestParameterDef } from "@workspace/db";
import { eq, ilike, or, desc } from "drizzle-orm";
import { newId, nextTestCode } from "../lib/codes";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

router.get("/tests", requireAuth, async (req, res) => {
  const search = (req.query.search as string | undefined)?.trim();
  const where = search
    ? or(
        ilike(testsTable.name, `%${search}%`),
        ilike(testsTable.code, `%${search}%`),
        ilike(testsTable.category, `%${search}%`),
      )
    : undefined;
  const rows = await db
    .select()
    .from(testsTable)
    .where(where)
    .orderBy(desc(testsTable.createdAt));
  res.json(rows.map(formatTest));
});

router.get("/tests/:id", requireAuth, async (req, res) => {
  const rows = await db
    .select()
    .from(testsTable)
    .where(eq(testsTable.id, String(req.params["id"])));
  const row = rows[0];
  if (!row) {
    res.status(404).json({ error: "Test not found" });
    return;
  }
  res.json(formatTest(row));
});

router.post("/tests", requireAuth, async (req, res) => {
  const body = req.body ?? {};
  const { code, name, category, price, sampleType, parameters } = body;
  if (
    typeof code !== "string" ||
    typeof name !== "string" ||
    typeof category !== "string" ||
    typeof price !== "number" ||
    typeof sampleType !== "string"
  ) {
    res.status(400).json({ error: "Missing required test fields" });
    return;
  }
  const params: TestParameterDef[] = Array.isArray(parameters)
    ? parameters.map((p) => ({
        name: String(p.name ?? ""),
        unit: String(p.unit ?? ""),
        referenceRange: String(p.referenceRange ?? ""),
      }))
    : [];
  const id = newId();
  const finalCode = code.trim() || (await nextTestCode());
  const [row] = await db
    .insert(testsTable)
    .values({
      id,
      code: finalCode,
      name: name.trim(),
      category: category.trim(),
      price,
      sampleType: sampleType.trim(),
      parameters: params,
    })
    .returning();
  res.status(201).json(formatTest(row));
});

router.put("/tests/:id", requireAuth, async (req, res) => {
  const body = req.body ?? {};
  const updates: Record<string, unknown> = {};
  for (const key of ["code", "name", "category", "price", "sampleType"]) {
    if (body[key] !== undefined) updates[key] = body[key];
  }
  if (Array.isArray(body.parameters)) {
    updates.parameters = body.parameters.map((p: TestParameterDef) => ({
      name: String(p.name ?? ""),
      unit: String(p.unit ?? ""),
      referenceRange: String(p.referenceRange ?? ""),
    }));
  }
  const rows = await db
    .update(testsTable)
    .set(updates)
    .where(eq(testsTable.id, String(req.params["id"])))
    .returning();
  const row = rows[0];
  if (!row) {
    res.status(404).json({ error: "Test not found" });
    return;
  }
  res.json(formatTest(row));
});

router.delete("/tests/:id", requireAuth, async (req, res) => {
  await db.delete(testsTable).where(eq(testsTable.id, String(req.params["id"])));
  res.json({ success: true });
});

export function formatTest(row: typeof testsTable.$inferSelect) {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    category: row.category,
    price: row.price,
    sampleType: row.sampleType,
    parameters: row.parameters ?? [],
    createdAt: row.createdAt.toISOString(),
  };
}

export default router;
