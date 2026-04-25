import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";

export const patientsTable = pgTable("patients", {
  id: text("id").primaryKey(),
  patientCode: text("patient_code").notNull().unique(),
  name: text("name").notNull(),
  age: integer("age").notNull(),
  gender: text("gender").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull().default(""),
  address: text("address").notNull().default(""),
  referredBy: text("referred_by").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const patientCounterTable = pgTable("patient_counter", {
  id: serial("id").primaryKey(),
  nextNumber: integer("next_number").notNull().default(1),
});

export type PatientRow = typeof patientsTable.$inferSelect;
