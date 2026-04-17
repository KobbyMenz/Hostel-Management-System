import { Router, type IRouter } from "express";
import { eq, ilike, or, sql } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db, studentsTable } from "@workspace/db";
import {
  CreateStudentBody,
  GetStudentParams,
  UpdateStudentParams,
  UpdateStudentBody,
  DeleteStudentParams,
  ListStudentsQueryParams,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";
import { z } from "zod";

const router: IRouter = Router();

router.get("/students", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListStudentsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params", message: parsed.error.message });
    return;
  }

  const { search, page, limit } = parsed.data;
  const offset = ((page ?? 1) - 1) * (limit ?? 20);
  const pageLimit = limit ?? 20;

  let query = db
    .select({
      id: studentsTable.id,
      fullName: studentsTable.fullName,
      gender: studentsTable.gender,
      phone: studentsTable.phone,
      email: studentsTable.email,
      course: studentsTable.course,
      year: studentsTable.year,
      createdAt: studentsTable.createdAt,
      hasPortalAccess: sql<boolean>`(${studentsTable.password} IS NOT NULL)`,
    })
    .from(studentsTable);

  let countQuery = db.select({ count: sql<number>`count(*)` }).from(studentsTable);

  if (search) {
    const searchFilter = or(
      ilike(studentsTable.fullName, `%${search}%`),
      ilike(studentsTable.email, `%${search}%`),
    );
    query = query.where(searchFilter) as typeof query;
    countQuery = countQuery.where(searchFilter) as typeof countQuery;
  }

  const [students, [{ count }]] = await Promise.all([
    query.limit(pageLimit).offset(offset).orderBy(studentsTable.createdAt),
    countQuery,
  ]);

  res.json({
    students,
    total: Number(count),
    page: page ?? 1,
    limit: pageLimit,
  });
});

router.post("/students", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateStudentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", message: parsed.error.message });
    return;
  }

  const existing = await db
    .select()
    .from(studentsTable)
    .where(eq(studentsTable.email, parsed.data.email));

  if (existing.length > 0) {
    res.status(400).json({ error: "Duplicate email", message: "A student with this email already exists" });
    return;
  }

  const [student] = await db.insert(studentsTable).values(parsed.data).returning();
  res.status(201).json({ ...student, hasPortalAccess: false });
});

const ImportStudentsBody = z.object({
  students: z.array(z.object({
    fullName: z.string().min(2),
    gender: z.enum(["male", "female", "other"]),
    phone: z.string().min(1),
    email: z.string().email(),
    course: z.string().min(1),
    year: z.number().int().min(1).max(10),
  })).min(1).max(200),
});

router.post("/students/import", requireAuth, async (req, res): Promise<void> => {
  const parsed = ImportStudentsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", message: parsed.error.message });
    return;
  }

  const results = { created: 0, skipped: 0, errors: [] as string[] };

  for (const s of parsed.data.students) {
    const existing = await db
      .select({ id: studentsTable.id })
      .from(studentsTable)
      .where(eq(studentsTable.email, s.email));

    if (existing.length > 0) {
      results.skipped++;
      continue;
    }

    try {
      await db.insert(studentsTable).values(s);
      results.created++;
    } catch (err) {
      results.errors.push(`${s.email}: ${err instanceof Error ? err.message : "Unknown error"}`);
    }
  }

  res.status(201).json(results);
});

const SetStudentPasswordBody = z.object({
  password: z.string().min(6),
});

router.put("/students/:id/password", requireAuth, async (req, res): Promise<void> => {
  const params = GetStudentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid params", message: params.error.message });
    return;
  }

  const parsed = SetStudentPasswordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", message: parsed.error.message });
    return;
  }

  const [student] = await db
    .select({ id: studentsTable.id })
    .from(studentsTable)
    .where(eq(studentsTable.id, params.data.id));

  if (!student) {
    res.status(404).json({ error: "Not found", message: "Student not found" });
    return;
  }

  const hashed = await bcrypt.hash(parsed.data.password, 12);

  await db
    .update(studentsTable)
    .set({ password: hashed })
    .where(eq(studentsTable.id, params.data.id));

  res.json({ success: true, message: "Password set successfully" });
});

router.get("/students/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetStudentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid params", message: params.error.message });
    return;
  }

  const [student] = await db
    .select({
      id: studentsTable.id,
      fullName: studentsTable.fullName,
      gender: studentsTable.gender,
      phone: studentsTable.phone,
      email: studentsTable.email,
      course: studentsTable.course,
      year: studentsTable.year,
      createdAt: studentsTable.createdAt,
      hasPortalAccess: sql<boolean>`(${studentsTable.password} IS NOT NULL)`,
    })
    .from(studentsTable)
    .where(eq(studentsTable.id, params.data.id));

  if (!student) {
    res.status(404).json({ error: "Not found", message: "Student not found" });
    return;
  }

  res.json(student);
});

router.put("/students/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateStudentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid params", message: params.error.message });
    return;
  }

  const parsed = UpdateStudentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", message: parsed.error.message });
    return;
  }

  const [student] = await db
    .update(studentsTable)
    .set(parsed.data)
    .where(eq(studentsTable.id, params.data.id))
    .returning();

  if (!student) {
    res.status(404).json({ error: "Not found", message: "Student not found" });
    return;
  }

  res.json({ ...student, hasPortalAccess: student.password !== null });
});

router.delete("/students/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteStudentParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid params", message: params.error.message });
    return;
  }

  const [student] = await db
    .delete(studentsTable)
    .where(eq(studentsTable.id, params.data.id))
    .returning();

  if (!student) {
    res.status(404).json({ error: "Not found", message: "Student not found" });
    return;
  }

  res.json({ success: true, message: "Student deleted successfully" });
});

export default router;
