import { Router, type IRouter } from "express";
import { db, settingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../lib/auth";

const router: IRouter = Router();

const DEFAULTS = {
  labName: "PathLab Pro",
  labAddress: "",
  labPhone: "",
  labEmail: "",
  labLicense: "",
  doctorName: "",
  doctorQualification: "",
  doctorRegistration: "",
  doctorSignature: "",
  reportFooter:
    "This is an electronically generated report. Results should be correlated clinically.",
  currencySymbol: "₹",
};

export async function ensureSettings() {
  const rows = await db.select().from(settingsTable).where(eq(settingsTable.id, 1));
  if (rows.length === 0) {
    await db.insert(settingsTable).values({ id: 1, ...DEFAULTS });
  }
}

router.get("/settings", requireAuth, async (_req, res) => {
  await ensureSettings();
  const [row] = await db.select().from(settingsTable).where(eq(settingsTable.id, 1));
  res.json(row);
});

router.put("/settings", requireAuth, async (req, res) => {
  await ensureSettings();
  const body = req.body ?? {};
  const updates: Record<string, unknown> = {};
  for (const key of Object.keys(DEFAULTS)) {
    if (body[key] !== undefined) updates[key] = body[key];
  }
  const [row] = await db
    .update(settingsTable)
    .set(updates)
    .where(eq(settingsTable.id, 1))
    .returning();
  res.json(row);
});

export default router;
