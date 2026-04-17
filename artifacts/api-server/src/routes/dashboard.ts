import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, studentsTable, roomsTable, allocationsTable, paymentsTable } from "@workspace/db";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/dashboard/stats", requireAuth, async (req, res): Promise<void> => {
  const [
    [{ totalStudents }],
    [{ totalRooms }],
    [{ occupiedRooms }],
    [{ totalPayments }],
    [{ pendingPayments }],
    recentAllocations,
  ] = await Promise.all([
    db.select({ totalStudents: sql<number>`count(*)` }).from(studentsTable),
    db.select({ totalRooms: sql<number>`count(*)` }).from(roomsTable),
    db
      .select({ occupiedRooms: sql<number>`count(*)` })
      .from(roomsTable)
      .where(eq(roomsTable.status, "full")),
    db.select({ totalPayments: sql<number>`coalesce(sum(amount), 0)` }).from(paymentsTable),
    db
      .select({ pendingPayments: sql<number>`count(*)` })
      .from(paymentsTable)
      .where(eq(paymentsTable.status, "pending")),
    db
      .select({
        id: allocationsTable.id,
        studentId: allocationsTable.studentId,
        roomId: allocationsTable.roomId,
        dateAssigned: allocationsTable.dateAssigned,
        studentName: studentsTable.fullName,
        roomNumber: roomsTable.roomNumber,
      })
      .from(allocationsTable)
      .innerJoin(studentsTable, eq(allocationsTable.studentId, studentsTable.id))
      .innerJoin(roomsTable, eq(allocationsTable.roomId, roomsTable.id))
      .orderBy(allocationsTable.dateAssigned)
      .limit(5),
  ]);

  res.json({
    totalStudents: Number(totalStudents),
    totalRooms: Number(totalRooms),
    occupiedRooms: Number(occupiedRooms),
    availableRooms: Number(totalRooms) - Number(occupiedRooms),
    totalPayments: Number(totalPayments),
    pendingPayments: Number(pendingPayments),
    recentAllocations,
  });
});

export default router;
