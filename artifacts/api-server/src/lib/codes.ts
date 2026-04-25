import { db } from "@workspace/db";
import {
  patientCounterTable,
  testCounterTable,
  visitCounterTable,
  billCounterTable,
  reportCounterTable,
} from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import crypto from "node:crypto";
import type { PgTable, PgColumn } from "drizzle-orm/pg-core";

export function newId(): string {
  return crypto.randomBytes(12).toString("hex");
}

async function nextCounter(
  table: typeof patientCounterTable
    | typeof testCounterTable
    | typeof visitCounterTable
    | typeof billCounterTable
    | typeof reportCounterTable,
): Promise<number> {
  const existing = await db.select().from(table as PgTable).limit(1);
  if (existing.length === 0) {
    await db.insert(table as PgTable).values({ id: 1, nextNumber: 2 } as never);
    return 1;
  }
  const row = existing[0] as { id: number; nextNumber: number };
  const current = row.nextNumber;
  await db
    .update(table as PgTable)
    .set({ nextNumber: current + 1 } as never)
    .where(eq((table as unknown as { id: PgColumn }).id, row.id));
  return current;
}

function pad(n: number, width = 5): string {
  return n.toString().padStart(width, "0");
}

export async function nextPatientCode(): Promise<string> {
  const n = await nextCounter(patientCounterTable);
  return `P-${pad(n)}`;
}
export async function nextTestCode(): Promise<string> {
  const n = await nextCounter(testCounterTable);
  return `T-${pad(n, 4)}`;
}
export async function nextVisitCode(): Promise<string> {
  const n = await nextCounter(visitCounterTable);
  return `V-${pad(n)}`;
}
export async function nextBillCode(): Promise<string> {
  const n = await nextCounter(billCounterTable);
  return `B-${pad(n)}`;
}
export async function nextReportCode(): Promise<string> {
  const n = await nextCounter(reportCounterTable);
  return `R-${pad(n)}`;
}

export async function setCounter(
  kind: "patient" | "test" | "visit" | "bill" | "report",
  next: number,
): Promise<void> {
  const table =
    kind === "patient"
      ? patientCounterTable
      : kind === "test"
      ? testCounterTable
      : kind === "visit"
      ? visitCounterTable
      : kind === "bill"
      ? billCounterTable
      : reportCounterTable;
  const existing = await db.select().from(table as PgTable).limit(1);
  if (existing.length === 0) {
    await db.insert(table as PgTable).values({ id: 1, nextNumber: next } as never);
  } else {
    await db
      .update(table as PgTable)
      .set({ nextNumber: next } as never)
      .where(sql`true`);
  }
}
