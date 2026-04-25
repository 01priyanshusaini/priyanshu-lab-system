import { pgTable, text, serial, integer, doublePrecision, timestamp, jsonb } from "drizzle-orm/pg-core";

export type BillLineItem = {
  testId: string;
  testCode: string;
  testName: string;
  price: number;
};

export const billsTable = pgTable("bills", {
  id: text("id").primaryKey(),
  billCode: text("bill_code").notNull().unique(),
  visitId: text("visit_id").notNull(),
  patientId: text("patient_id").notNull(),
  lines: jsonb("lines").$type<BillLineItem[]>().notNull().default([]),
  subtotal: doublePrecision("subtotal").notNull().default(0),
  discount: doublePrecision("discount").notNull().default(0),
  total: doublePrecision("total").notNull().default(0),
  amountPaid: doublePrecision("amount_paid").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const billCounterTable = pgTable("bill_counter", {
  id: serial("id").primaryKey(),
  nextNumber: integer("next_number").notNull().default(1),
});

export type BillRow = typeof billsTable.$inferSelect;
