import { pgTable, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { studentsTable } from "./students";
import { roomsTable } from "./rooms";

export const allocationsTable = pgTable("allocations", {
  id: serial("id").primaryKey(),
  studentId: integer("student_id").notNull().references(() => studentsTable.id),
  roomId: integer("room_id").notNull().references(() => roomsTable.id),
  dateAssigned: timestamp("date_assigned", { withTimezone: true }).notNull().defaultNow(),
  dateLeft: timestamp("date_left", { withTimezone: true }),
});

export const insertAllocationSchema = createInsertSchema(allocationsTable).omit({ id: true, dateAssigned: true, dateLeft: true });
export type InsertAllocation = z.infer<typeof insertAllocationSchema>;
export type Allocation = typeof allocationsTable.$inferSelect;
