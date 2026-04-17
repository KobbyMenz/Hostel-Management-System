import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, paymentsTable, studentsTable } from "@workspace/db";
import {
  CreatePaymentBody,
  UpdatePaymentParams,
  UpdatePaymentBody,
  DeletePaymentParams,
  ListPaymentsQueryParams,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { z } from "zod";

const router: IRouter = Router();

const CreatePaymentExtendedBody = z.object({
  studentId: z.number().int().positive(),
  amount: z.number().positive(),
  status: z.enum(["paid", "pending"]).default("pending"),
  description: z.string().optional(),
  paymentDate: z.string().optional(),
});

router.get("/payments", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListPaymentsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params", message: parsed.error.message });
    return;
  }

  const { studentId, status, page, limit } = parsed.data;
  const offset = ((page ?? 1) - 1) * (limit ?? 20);
  const pageLimit = limit ?? 20;

  let baseQuery = db
    .select({
      id: paymentsTable.id,
      studentId: paymentsTable.studentId,
      amount: paymentsTable.amount,
      status: paymentsTable.status,
      description: paymentsTable.description,
      paymentDate: paymentsTable.paymentDate,
      studentName: studentsTable.fullName,
    })
    .from(paymentsTable)
    .innerJoin(studentsTable, eq(paymentsTable.studentId, studentsTable.id));

  let countBaseQuery = db
    .select({ count: sql<number>`count(*)` })
    .from(paymentsTable);

  if (studentId) {
    baseQuery = baseQuery.where(eq(paymentsTable.studentId, studentId)) as typeof baseQuery;
    countBaseQuery = countBaseQuery.where(eq(paymentsTable.studentId, studentId)) as typeof countBaseQuery;
  }

  if (status) {
    baseQuery = baseQuery.where(eq(paymentsTable.status, status)) as typeof baseQuery;
    countBaseQuery = countBaseQuery.where(eq(paymentsTable.status, status)) as typeof countBaseQuery;
  }

  const [payments, [{ count }]] = await Promise.all([
    baseQuery.limit(pageLimit).offset(offset).orderBy(paymentsTable.paymentDate),
    countBaseQuery,
  ]);

  res.json({
    payments: payments.map((p) => ({ ...p, amount: Number(p.amount) })),
    total: Number(count),
    page: page ?? 1,
    limit: pageLimit,
  });
});

router.post("/payments", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreatePaymentExtendedBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", message: parsed.error.message });
    return;
  }

  const [student] = await db
    .select()
    .from(studentsTable)
    .where(eq(studentsTable.id, parsed.data.studentId));

  if (!student) {
    res.status(404).json({ error: "Not found", message: "Student not found" });
    return;
  }

  const [payment] = await db
    .insert(paymentsTable)
    .values({
      studentId: parsed.data.studentId,
      amount: String(parsed.data.amount),
      status: parsed.data.status,
      description: parsed.data.description ?? null,
      paymentDate: parsed.data.paymentDate ? new Date(parsed.data.paymentDate) : new Date(),
    })
    .returning();

  res.status(201).json({ ...payment, amount: Number(payment.amount) });
});

router.put("/payments/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdatePaymentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid params", message: params.error.message });
    return;
  }

  const parsed = UpdatePaymentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", message: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = { status: parsed.data.status };
  if (parsed.data.amount !== undefined) {
    updateData.amount = String(parsed.data.amount);
  }

  const [payment] = await db
    .update(paymentsTable)
    .set(updateData)
    .where(eq(paymentsTable.id, params.data.id))
    .returning();

  if (!payment) {
    res.status(404).json({ error: "Not found", message: "Payment not found" });
    return;
  }

  res.json({ ...payment, amount: Number(payment.amount) });
});

router.delete("/payments/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeletePaymentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid params", message: params.error.message });
    return;
  }

  const [payment] = await db
    .delete(paymentsTable)
    .where(eq(paymentsTable.id, params.data.id))
    .returning();

  if (!payment) {
    res.status(404).json({ error: "Not found", message: "Payment not found" });
    return;
  }

  res.json({ success: true, message: "Payment deleted successfully" });
});

export default router;
