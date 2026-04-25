import { pgTable, text, serial, integer, timestamp, jsonb } from "drizzle-orm/pg-core";

export type ReportResultEntry = {
  name: string;
  unit: string;
  referenceRange: string;
  value: string;
  flag?: "normal" | "low" | "high";
};

export const reportsTable = pgTable("reports", {
  id: text("id").primaryKey(),
  reportCode: text("report_code").notNull().unique(),
  visitId: text("visit_id").notNull(),
  patientId: text("patient_id").notNull(),
  testId: text("test_id").notNull(),
  results: jsonb("results").$type<ReportResultEntry[]>().notNull().default([]),
  notes: text("notes").notNull().default(""),
  status: text("status").notNull().default("pending"),
  completedAt: timestamp("completed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const reportCounterTable = pgTable("report_counter", {
  id: serial("id").primaryKey(),
  nextNumber: integer("next_number").notNull().default(1),
});

export type ReportRow = typeof reportsTable.$inferSelect;
