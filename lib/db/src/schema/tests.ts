import { pgTable, text, serial, integer, doublePrecision, timestamp, jsonb } from "drizzle-orm/pg-core";

export type TestParameterDef = {
  name: string;
  unit: string;
  referenceRange: string;
};

export const testsTable = pgTable("lab_tests", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  category: text("category").notNull(),
  price: doublePrecision("price").notNull(),
  sampleType: text("sample_type").notNull(),
  parameters: jsonb("parameters").$type<TestParameterDef[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const testCounterTable = pgTable("test_counter", {
  id: serial("id").primaryKey(),
  nextNumber: integer("next_number").notNull().default(1),
});

export type TestRow = typeof testsTable.$inferSelect;
