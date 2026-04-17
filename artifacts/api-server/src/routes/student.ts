import { Router, type IRouter } from "express";
import { and, eq, isNull } from "drizzle-orm";
import { db, studentsTable, allocationsTable, roomsTable, paymentsTable } from "@workspace/db";
import { requireStudentAuth, type JwtPayload } from "../middlewares/auth";
import type { Request } from "express";

const router: IRouter = Router();

router.get("/student/me", requireStudentAuth, async (req, res): Promise<void> => {
  const user = (req as Request & { user: JwtPayload }).user;
  const studentId = user.userId;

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
    })
    .from(studentsTable)
    .where(eq(studentsTable.id, studentId));

  if (!student) {
    res.status(404).json({ error: "Not found", message: "Student not found" });
    return;
  }

  const [currentAllocation] = await db
    .select({
      id: allocationsTable.id,
      roomId: allocationsTable.roomId,
      roomNumber: roomsTable.roomNumber,
      capacity: roomsTable.capacity,
      occupancy: roomsTable.occupancy,
      dateAssigned: allocationsTable.dateAssigned,
    })
    .from(allocationsTable)
    .innerJoin(roomsTable, eq(allocationsTable.roomId, roomsTable.id))
    .where(and(eq(allocationsTable.studentId, studentId), isNull(allocationsTable.dateLeft)));

  const allocationHistory = await db
    .select({
      id: allocationsTable.id,
      roomId: allocationsTable.roomId,
      roomNumber: roomsTable.roomNumber,
      dateAssigned: allocationsTable.dateAssigned,
      dateLeft: allocationsTable.dateLeft,
    })
    .from(allocationsTable)
    .innerJoin(roomsTable, eq(allocationsTable.roomId, roomsTable.id))
    .where(eq(allocationsTable.studentId, studentId))
    .orderBy(allocationsTable.dateAssigned);

  const payments = await db
    .select()
    .from(paymentsTable)
    .where(eq(paymentsTable.studentId, studentId))
    .orderBy(paymentsTable.paymentDate);

  res.json({
    student,
    currentAllocation: currentAllocation ?? null,
    allocationHistory,
    payments: payments.map((p) => ({ ...p, amount: Number(p.amount) })),
  });
});

export default router;
