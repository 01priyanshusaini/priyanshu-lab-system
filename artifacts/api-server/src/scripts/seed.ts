import {
  db,
  patientsTable,
  testsTable,
  visitsTable,
  billsTable,
  reportsTable,
  settingsTable,
  type TestParameterDef,
} from "@workspace/db";
import { sql } from "drizzle-orm";
import { ensureSettings } from "../routes/settings";
import { ensureAdminUser } from "../lib/auth";
import {
  newId,
  nextPatientCode,
  nextTestCode,
  nextVisitCode,
  nextBillCode,
  nextReportCode,
} from "../lib/codes";
import { logger } from "../lib/logger";

async function main() {
  await ensureAdminUser();
  await ensureSettings();

  await db
    .update(settingsTable)
    .set({
      labName: "PathLab Pro Diagnostics",
      labAddress: "1212 Wellness Avenue, Suite 200, Bengaluru 560001",
      labPhone: "+91 80 4567 8900",
      labEmail: "contact@pathlabpro.example",
      labLicense: "KA-LAB-22941",
      doctorName: "Dr. Anika Rao",
      doctorQualification: "MD (Pathology), DCP",
      doctorRegistration: "KMC-78421",
      doctorSignature: "Dr. Anika Rao",
      reportFooter:
        "This report has been electronically generated and verified. Results should be correlated clinically.",
      currencySymbol: "₹",
    })
    .where(sql`${settingsTable.id} = 1`);

  const existingPatients = await db.select().from(patientsTable).limit(1);
  if (existingPatients.length > 0) {
    logger.info("Seed already present, skipping.");
    return;
  }

  const tests: { id: string; price: number; parameters: TestParameterDef[] }[] = [];
  const testDefs = [
    {
      name: "Complete Blood Count (CBC)",
      category: "Hematology",
      price: 350,
      sampleType: "Whole Blood (EDTA)",
      parameters: [
        { name: "Hemoglobin", unit: "g/dL", referenceRange: "13.0 - 17.0" },
        { name: "RBC Count", unit: "million/µL", referenceRange: "4.5 - 5.5" },
        { name: "WBC Count", unit: "thousand/µL", referenceRange: "4.0 - 11.0" },
        { name: "Platelet Count", unit: "thousand/µL", referenceRange: "150 - 410" },
        { name: "Hematocrit", unit: "%", referenceRange: "40 - 50" },
      ],
    },
    {
      name: "Lipid Profile",
      category: "Biochemistry",
      price: 600,
      sampleType: "Serum",
      parameters: [
        { name: "Total Cholesterol", unit: "mg/dL", referenceRange: "< 200" },
        { name: "Triglycerides", unit: "mg/dL", referenceRange: "< 150" },
        { name: "HDL Cholesterol", unit: "mg/dL", referenceRange: "> 40" },
        { name: "LDL Cholesterol", unit: "mg/dL", referenceRange: "< 100" },
        { name: "VLDL", unit: "mg/dL", referenceRange: "5 - 40" },
      ],
    },
    {
      name: "Liver Function Test (LFT)",
      category: "Biochemistry",
      price: 750,
      sampleType: "Serum",
      parameters: [
        { name: "Total Bilirubin", unit: "mg/dL", referenceRange: "0.2 - 1.2" },
        { name: "Direct Bilirubin", unit: "mg/dL", referenceRange: "0.0 - 0.3" },
        { name: "SGOT (AST)", unit: "U/L", referenceRange: "10 - 40" },
        { name: "SGPT (ALT)", unit: "U/L", referenceRange: "10 - 40" },
        { name: "ALP", unit: "U/L", referenceRange: "44 - 147" },
        { name: "Total Protein", unit: "g/dL", referenceRange: "6.0 - 8.3" },
        { name: "Albumin", unit: "g/dL", referenceRange: "3.5 - 5.0" },
      ],
    },
    {
      name: "Thyroid Profile (T3, T4, TSH)",
      category: "Endocrinology",
      price: 550,
      sampleType: "Serum",
      parameters: [
        { name: "T3 (Triiodothyronine)", unit: "ng/dL", referenceRange: "80 - 200" },
        { name: "T4 (Thyroxine)", unit: "µg/dL", referenceRange: "5.0 - 12.0" },
        { name: "TSH", unit: "µIU/mL", referenceRange: "0.4 - 4.5" },
      ],
    },
    {
      name: "Fasting Blood Sugar",
      category: "Biochemistry",
      price: 120,
      sampleType: "Plasma (Fluoride)",
      parameters: [
        { name: "FBS", unit: "mg/dL", referenceRange: "70 - 100" },
      ],
    },
    {
      name: "HbA1c (Glycated Hemoglobin)",
      category: "Biochemistry",
      price: 480,
      sampleType: "Whole Blood (EDTA)",
      parameters: [
        { name: "HbA1c", unit: "%", referenceRange: "4.0 - 5.6" },
        { name: "Estimated Avg Glucose", unit: "mg/dL", referenceRange: "70 - 126" },
      ],
    },
    {
      name: "Urine Routine Examination",
      category: "Pathology",
      price: 180,
      sampleType: "Urine",
      parameters: [
        { name: "Color", unit: "-", referenceRange: "Pale Yellow" },
        { name: "Appearance", unit: "-", referenceRange: "Clear" },
        { name: "pH", unit: "-", referenceRange: "5.0 - 7.5" },
        { name: "Specific Gravity", unit: "-", referenceRange: "1.005 - 1.030" },
        { name: "Protein", unit: "-", referenceRange: "Negative" },
        { name: "Glucose", unit: "-", referenceRange: "Negative" },
      ],
    },
    {
      name: "Vitamin D (25-OH)",
      category: "Endocrinology",
      price: 1200,
      sampleType: "Serum",
      parameters: [
        { name: "25-Hydroxy Vitamin D", unit: "ng/mL", referenceRange: "30 - 100" },
      ],
    },
  ];

  for (const def of testDefs) {
    const id = newId();
    const code = await nextTestCode();
    await db.insert(testsTable).values({
      id,
      code,
      name: def.name,
      category: def.category,
      price: def.price,
      sampleType: def.sampleType,
      parameters: def.parameters,
    });
    tests.push({ id, price: def.price, parameters: def.parameters });
  }

  const patientDefs = [
    { name: "Aarav Mehta", age: 34, gender: "male", phone: "+91 98450 11221", email: "aarav.mehta@example.com", address: "Indiranagar, Bengaluru", referredBy: "Dr. Sharma" },
    { name: "Priya Nair", age: 29, gender: "female", phone: "+91 98101 92837", email: "priya.nair@example.com", address: "Koramangala, Bengaluru", referredBy: "Dr. Patel" },
    { name: "Rohan Verma", age: 45, gender: "male", phone: "+91 99887 66554", email: "", address: "Whitefield, Bengaluru", referredBy: "Dr. Iyer" },
    { name: "Kavya Reddy", age: 52, gender: "female", phone: "+91 90080 33112", email: "kavya.r@example.com", address: "HSR Layout, Bengaluru", referredBy: "Self" },
    { name: "Imran Khan", age: 38, gender: "male", phone: "+91 91234 55667", email: "", address: "Marathahalli, Bengaluru", referredBy: "Dr. Sharma" },
    { name: "Sneha Joshi", age: 26, gender: "female", phone: "+91 98765 43210", email: "sneha.j@example.com", address: "Jayanagar, Bengaluru", referredBy: "Dr. Patel" },
  ];

  const patientIds: string[] = [];
  for (const p of patientDefs) {
    const id = newId();
    const code = await nextPatientCode();
    await db.insert(patientsTable).values({
      id,
      patientCode: code,
      name: p.name,
      age: p.age,
      gender: p.gender,
      phone: p.phone,
      email: p.email,
      address: p.address,
      referredBy: p.referredBy,
    });
    patientIds.push(id);
  }

  // Create a few visits with different statuses
  async function createVisit(
    patientIdx: number,
    testIndices: number[],
    discount: number,
    paid: number,
    completeReports: number,
    daysAgo: number,
  ) {
    const visitId = newId();
    const visitCode = await nextVisitCode();
    const createdAt = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
    await db.insert(visitsTable).values({
      id: visitId,
      visitCode,
      patientId: patientIds[patientIdx],
      notes: "",
      createdAt,
    });
    const lines = testIndices.map((i) => ({
      testId: tests[i].id,
      testCode: `T-${(i + 1).toString().padStart(4, "0")}`,
      testName: testDefs[i].name,
      price: tests[i].price,
    }));
    const subtotal = lines.reduce((s, l) => s + l.price, 0);
    const total = Math.max(0, subtotal - discount);
    const billId = newId();
    const billCode = await nextBillCode();
    await db.insert(billsTable).values({
      id: billId,
      billCode,
      visitId,
      patientId: patientIds[patientIdx],
      lines,
      subtotal,
      discount,
      total,
      amountPaid: Math.min(paid, total),
      createdAt,
    });
    for (let idx = 0; idx < testIndices.length; idx++) {
      const testIdx = testIndices[idx];
      const reportId = newId();
      const reportCode = await nextReportCode();
      const isCompleted = idx < completeReports;
      const params = tests[testIdx].parameters;
      const results = params.map((p) => ({
        name: p.name,
        unit: p.unit,
        referenceRange: p.referenceRange,
        value: isCompleted ? sampleValue(p) : "",
        flag: "normal" as const,
      }));
      await db.insert(reportsTable).values({
        id: reportId,
        reportCode,
        visitId,
        patientId: patientIds[patientIdx],
        testId: tests[testIdx].id,
        results,
        notes: isCompleted ? "Within normal limits." : "",
        status: isCompleted ? "completed" : "pending",
        completedAt: isCompleted ? createdAt : null,
        createdAt,
      });
    }
  }

  function sampleValue(p: TestParameterDef): string {
    const m = p.referenceRange.match(/([\d.]+)\s*-\s*([\d.]+)/);
    if (m) {
      const lo = parseFloat(m[1]);
      const hi = parseFloat(m[2]);
      const v = lo + (hi - lo) * 0.5;
      return v.toFixed(1);
    }
    return p.referenceRange.includes("Negative") ? "Negative" : "Normal";
  }

  await createVisit(0, [0, 1], 0, 950, 2, 2);
  await createVisit(1, [3], 0, 550, 1, 1);
  await createVisit(2, [2, 5], 100, 600, 1, 0);
  await createVisit(3, [0, 4, 6], 50, 0, 0, 0);
  await createVisit(4, [7], 0, 1200, 1, 5);
  await createVisit(5, [0, 1, 5], 200, 1000, 2, 0);

  logger.info("Seeded database with demo data.");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    logger.error({ err }, "Seed failed");
    process.exit(1);
  });
