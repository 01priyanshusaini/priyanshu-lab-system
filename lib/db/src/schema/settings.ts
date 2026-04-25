import { pgTable, integer, text } from "drizzle-orm/pg-core";

export const settingsTable = pgTable("settings", {
  id: integer("id").primaryKey(),
  labName: text("lab_name").notNull().default(""),
  labAddress: text("lab_address").notNull().default(""),
  labPhone: text("lab_phone").notNull().default(""),
  labEmail: text("lab_email").notNull().default(""),
  labLicense: text("lab_license").notNull().default(""),
  doctorName: text("doctor_name").notNull().default(""),
  doctorQualification: text("doctor_qualification").notNull().default(""),
  doctorRegistration: text("doctor_registration").notNull().default(""),
  doctorSignature: text("doctor_signature").notNull().default(""),
  reportFooter: text("report_footer").notNull().default(""),
  currencySymbol: text("currency_symbol").notNull().default("₹"),
});

export type SettingsRow = typeof settingsTable.$inferSelect;
