import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, allocationsTable, studentsTable, roomsTable } from "@workspace/db";
import {
  CreateAllocationBody,
  DeleteAllocationParams,
  ListAllocationsQueryParams,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/allocations", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListAllocationsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params", message: parsed.error.message });
    return;
  }

  const { page, limit } = parsed.data;
  const offset = ((page ?? 1) - 1) * (limit ?? 20);
  const pageLimit = limit ?? 20;

  const [allocations, [{ count }]] = await Promise.all([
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
      .limit(pageLimit)
      .offset(offset)
      .orderBy(allocationsTable.dateAssigned),
    db.select({ count: sql<number>`count(*)` }).from(allocationsTable),
  ]);

  res.json({
    allocations,
    total: Number(count),
    page: page ?? 1,
    limit: pageLimit,
  });
});

router.post("/allocations", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateAllocationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", message: parsed.error.message });
    return;
  }

  const { studentId, roomId } = parsed.data;

  const existingAllocation = await db
    .select()
    .from(allocationsTable)
    .where(eq(allocationsTable.studentId, studentId));

  if (existingAllocation.length > 0) {
    res.status(400).json({ error: "Already allocated", message: "This student is already assigned to a room" });
    return;
  }

  const [room] = await db
    .select()
    .from(roomsTable)
    .where(eq(roomsTable.id, roomId));

  if (!room) {
    res.status(404).json({ error: "Not found", message: "Room not found" });
    return;
  }

  if (room.occupancy >= room.capacity) {
    res.status(400).json({ error: "Room full", message: "This room has reached its maximum capacity" });
    return;
  }

  const [allocation] = await db.insert(allocationsTable).values(parsed.data).returning();

  const newOccupancy = room.occupancy + 1;
  const newStatus = newOccupancy >= room.capacity ? "full" : "available";

  await db
    .update(roomsTable)
    .set({ occupancy: newOccupancy, status: newStatus })
    .where(eq(roomsTable.id, roomId));

  res.status(201).json(allocation);
});

router.delete("/allocations/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteAllocationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid params", message: params.error.message });
    return;
  }

  const [allocation] = await db
    .select()
    .from(allocationsTable)
    .where(eq(allocationsTable.id, params.data.id));

  if (!allocation) {
    res.status(404).json({ error: "Not found", message: "Allocation not found" });
    return;
  }

  await db
    .delete(allocationsTable)
    .where(eq(allocationsTable.id, params.data.id));

  const [room] = await db
    .select()
    .from(roomsTable)
    .where(eq(roomsTable.id, allocation.roomId));

  if (room) {
    const newOccupancy = Math.max(0, room.occupancy - 1);
    const newStatus = newOccupancy >= room.capacity ? "full" : "available";
    await db
      .update(roomsTable)
      .set({ occupancy: newOccupancy, status: newStatus })
      .where(eq(roomsTable.id, room.id));
  }

  res.json({ success: true, message: "Allocation removed successfully" });
});

export default router;
