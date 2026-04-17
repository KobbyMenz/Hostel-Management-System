import { Router, type IRouter } from "express";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { db, usersTable, studentsTable, allocationsTable, roomsTable, paymentsTable } from "@workspace/db";
import { LoginBody } from "@workspace/api-zod";
import { signToken, requireAuth, type JwtPayload } from "../middlewares/auth";
import type { Request } from "express";
import { z } from "zod";

const router: IRouter = Router();

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", message: parsed.error.message });
    return;
  }

  const { username, password } = parsed.data;

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.username, username));

  if (!user) {
    res.status(401).json({ error: "Unauthorized", message: "Invalid credentials" });
    return;
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    res.status(401).json({ error: "Unauthorized", message: "Invalid credentials" });
    return;
  }

  const token = signToken({ userId: user.id, username: user.username, role: user.role });

  res.json({
    token,
    user: { id: user.id, username: user.username, role: user.role },
  });
});

const StudentLoginBody = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post("/auth/student-login", async (req, res): Promise<void> => {
  const parsed = StudentLoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", message: parsed.error.message });
    return;
  }

  const { email, password } = parsed.data;

  const [student] = await db
    .select()
    .from(studentsTable)
    .where(eq(studentsTable.email, email));

  if (!student) {
    res.status(401).json({ error: "Unauthorized", message: "Invalid credentials" });
    return;
  }

  if (!student.password) {
    res.status(401).json({ error: "Unauthorized", message: "No portal access. Contact your administrator to set up your account." });
    return;
  }

  const valid = await bcrypt.compare(password, student.password);
  if (!valid) {
    res.status(401).json({ error: "Unauthorized", message: "Invalid credentials" });
    return;
  }

  const token = signToken({
    userId: student.id,
    username: student.email,
    role: "student",
    studentId: student.id,
  });

  const [allocation] = await db
    .select({
      id: allocationsTable.id,
      roomId: allocationsTable.roomId,
      roomNumber: roomsTable.roomNumber,
      dateAssigned: allocationsTable.dateAssigned,
    })
    .from(allocationsTable)
    .innerJoin(roomsTable, eq(allocationsTable.roomId, roomsTable.id))
    .where(eq(allocationsTable.studentId, student.id));

  res.json({
    token,
    user: {
      id: student.id,
      username: student.email,
      role: "student",
      fullName: student.fullName,
      email: student.email,
      course: student.course,
      year: student.year,
      allocation: allocation ?? null,
    },
  });
});

router.get("/auth/me", requireAuth, async (req, res): Promise<void> => {
  const user = (req as Request & { user: JwtPayload }).user;

  if (user.role === "student") {
    const [student] = await db
      .select()
      .from(studentsTable)
      .where(eq(studentsTable.id, user.userId));

    if (!student) {
      res.status(404).json({ error: "Not found", message: "Student not found" });
      return;
    }

    res.json({ id: student.id, username: student.email, role: "student", fullName: student.fullName });
    return;
  }

  res.json({ id: user.userId, username: user.username, role: user.role });
});

export default router;
