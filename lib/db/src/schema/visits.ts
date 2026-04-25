import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";

export const visitsTable = pgTable("visits", {
  id: text("id").primaryKey(),
  visitCode: text("visit_code").notNull().unique(),
  patientId: text("patient_id").notNull(),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const visitCounterTable = pgTable("visit_counter", {
  id: serial("id").primaryKey(),
  nextNumber: integer("next_number").notNull().default(1),
});

export type VisitRow = typeof visitsTable.$inferSelect;
