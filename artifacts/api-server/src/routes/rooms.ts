import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, roomsTable, studentsTable, allocationsTable } from "@workspace/db";
import {
  CreateRoomBody,
  GetRoomParams,
  UpdateRoomParams,
  UpdateRoomBody,
  DeleteRoomParams,
  ListRoomsQueryParams,
} from "@workspace/api-zod";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/rooms", requireAuth, async (req, res): Promise<void> => {
  const parsed = ListRoomsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params", message: parsed.error.message });
    return;
  }

  const { status, page, limit } = parsed.data;
  const offset = ((page ?? 1) - 1) * (limit ?? 20);
  const pageLimit = limit ?? 20;

  let query = db.select().from(roomsTable);
  let countQuery = db.select({ count: sql<number>`count(*)` }).from(roomsTable);

  if (status) {
    query = query.where(eq(roomsTable.status, status)) as typeof query;
    countQuery = countQuery.where(eq(roomsTable.status, status)) as typeof countQuery;
  }

  const [rooms, [{ count }]] = await Promise.all([
    query.limit(pageLimit).offset(offset).orderBy(roomsTable.roomNumber),
    countQuery,
  ]);

  res.json({
    rooms,
    total: Number(count),
    page: page ?? 1,
    limit: pageLimit,
  });
});

router.post("/rooms", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateRoomBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", message: parsed.error.message });
    return;
  }

  const existing = await db
    .select()
    .from(roomsTable)
    .where(eq(roomsTable.roomNumber, parsed.data.roomNumber));

  if (existing.length > 0) {
    res.status(400).json({ error: "Duplicate room number", message: "A room with this number already exists" });
    return;
  }

  const [room] = await db
    .insert(roomsTable)
    .values({ ...parsed.data, occupancy: 0, status: "available" })
    .returning();

  res.status(201).json(room);
});

router.get("/rooms/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetRoomParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid params", message: params.error.message });
    return;
  }

  const [room] = await db
    .select()
    .from(roomsTable)
    .where(eq(roomsTable.id, params.data.id));

  if (!room) {
    res.status(404).json({ error: "Not found", message: "Room not found" });
    return;
  }

  const occupants = await db
    .select({ student: studentsTable })
    .from(allocationsTable)
    .innerJoin(studentsTable, eq(allocationsTable.studentId, studentsTable.id))
    .where(eq(allocationsTable.roomId, params.data.id));

  res.json({
    ...room,
    occupants: occupants.map((o) => o.student),
  });
});

router.put("/rooms/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateRoomParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid params", message: params.error.message });
    return;
  }

  const parsed = UpdateRoomBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body", message: parsed.error.message });
    return;
  }

  const [existingRoom] = await db
    .select()
    .from(roomsTable)
    .where(eq(roomsTable.id, params.data.id));

  if (!existingRoom) {
    res.status(404).json({ error: "Not found", message: "Room not found" });
    return;
  }

  const newCapacity = parsed.data.capacity ?? existingRoom.capacity;
  const status = existingRoom.occupancy >= newCapacity ? "full" : "available";

  const [room] = await db
    .update(roomsTable)
    .set({ ...parsed.data, status })
    .where(eq(roomsTable.id, params.data.id))
    .returning();

  res.json(room);
});

router.delete("/rooms/:id", requireAuth, async (req, res): Promise<void> => {
  const params = DeleteRoomParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: "Invalid params", message: params.error.message });
    return;
  }

  const [room] = await db
    .delete(roomsTable)
    .where(eq(roomsTable.id, params.data.id))
    .returning();

  if (!room) {
    res.status(404).json({ error: "Not found", message: "Room not found" });
    return;
  }

  res.json({ success: true, message: "Room deleted successfully" });
});

export default router;
