import React, { useState } from "react";
import { Plus, Trash2, ChevronLeft, ChevronRight, Loader2, History, Users } from "lucide-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListAllocations,
  useCreateAllocation,
  useDeleteAllocation,
  useListStudents,
  useListRooms,
  getListAllocationsQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

function AllocationTable({
  isLoading,
  allocations,
  showRemove,
  onRemove,
  isHistory,
}: {
  isLoading: boolean;
  allocations: any[];
  showRemove: boolean;
  onRemove?: (id: number) => void;
  isHistory: boolean;
}) {
  return (
    <div className="rounded-lg border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Student</TableHead>
            <TableHead>Room</TableHead>
            <TableHead>Moved In</TableHead>
            {isHistory && <TableHead>Moved Out</TableHead>}
            {showRemove && <TableHead className="text-right">Actions</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <TableRow key={i}>
                {Array.from({ length: isHistory ? 4 : 3 }).map((__, j) => (
                  <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                ))}
              </TableRow>
            ))
          ) : allocations.length === 0 ? (
            <TableRow>
              <TableCell colSpan={isHistory ? 4 : showRemove ? 4 : 3} className="text-center py-12 text-muted-foreground">
                {isHistory ? "No past allocations found." : "No current allocations. Assign a student to a room to get started."}
              </TableCell>
            </TableRow>
          ) : (
            allocations.map((alloc) => (
              <TableRow key={alloc.id}>
                <TableCell className="font-medium">{alloc.studentName}</TableCell>
                <TableCell>
                  <Badge variant="outline">Room {alloc.roomNumber}</Badge>
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {format(new Date(alloc.dateAssigned), "MMM d, yyyy")}
                </TableCell>
                {isHistory && (
                  <TableCell className="text-muted-foreground text-sm">
                    {alloc.dateLeft ? format(new Date(alloc.dateLeft), "MMM d, yyyy") : "—"}
                  </TableCell>
                )}
                {showRemove && (
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => onRemove?.(alloc.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

export default function Allocations() {
  const [page, setPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string>("");
  const [selectedRoomId, setSelectedRoomId] = useState<string>("");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const limit = 20;

  const { data, isLoading } = useListAllocations({ page, limit });
  const { data: historyData, isLoading: historyLoading } = useListAllocations({ page: historyPage, limit, history: true });
  const { data: studentsData } = useListStudents({ limit: 100 });
  const { data: roomsData } = useListRooms({ status: "available", limit: 100 });

  const createAllocation = useCreateAllocation();
  const deleteAllocation = useDeleteAllocation();

  const allocations = data?.allocations ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / limit);

  const historyAllocations = historyData?.allocations ?? [];
  const historyTotal = historyData?.total ?? 0;
  const historyTotalPages = Math.ceil(historyTotal / limit);

  const handleAssign = async () => {
    if (!selectedStudentId || !selectedRoomId) {
      toast({ title: "Please select both a student and a room", variant: "destructive" });
      return;
    }
    try {
      await createAllocation.mutateAsync({
        data: { studentId: parseInt(selectedStudentId, 10), roomId: parseInt(selectedRoomId, 10) },
      });
      toast({ title: "Student assigned to room successfully" });
      queryClient.invalidateQueries({ queryKey: getListAllocationsQueryKey() });
      setAddDialogOpen(false);
      setSelectedStudentId("");
      setSelectedRoomId("");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to assign student";
      toast({ title: message, variant: "destructive" });
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteAllocation.mutateAsync({ id: deleteId });
      toast({ title: "Allocation removed successfully" });
      queryClient.invalidateQueries({ queryKey: getListAllocationsQueryKey() });
      setDeleteId(null);
    } catch {
      toast({ title: "Failed to remove allocation", variant: "destructive" });
    }
  };

  const Pagination = ({
    currentPage,
    pages,
    total: pageTotal,
    onPrev,
    onNext,
  }: {
    currentPage: number;
    pages: number;
    total: number;
    onPrev: () => void;
    onNext: () => void;
  }) =>
    pages > 1 ? (
      <div className="flex items-center justify-between mt-4">
        <p className="text-sm text-muted-foreground">
          Page {currentPage} of {pages} — {pageTotal} total
        </p>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" disabled={currentPage <= 1} onClick={onPrev}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="sm" disabled={currentPage >= pages} onClick={onNext}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    ) : null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Room Allocations</h1>
          <p className="text-muted-foreground text-sm">{total} current allocations</p>
        </div>
        <Button onClick={() => setAddDialogOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Assign Student
        </Button>
      </div>

      <Tabs defaultValue="current">
        <TabsList>
          <TabsTrigger value="current" className="gap-2">
            <Users className="w-4 h-4" /> Current ({total})
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-2">
            <History className="w-4 h-4" /> History ({historyTotal})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="current" className="mt-4 space-y-4">
          <AllocationTable
            isLoading={isLoading}
            allocations={allocations}
            showRemove={true}
            onRemove={setDeleteId}
            isHistory={false}
          />
          <Pagination
            currentPage={page}
            pages={totalPages}
            total={total}
            onPrev={() => setPage((p) => p - 1)}
            onNext={() => setPage((p) => p + 1)}
          />
        </TabsContent>

        <TabsContent value="history" className="mt-4 space-y-4">
          <p className="text-sm text-muted-foreground">Students who have previously vacated rooms.</p>
          <AllocationTable
            isLoading={historyLoading}
            allocations={historyAllocations}
            showRemove={false}
            isHistory={true}
          />
          <Pagination
            currentPage={historyPage}
            pages={historyTotalPages}
            total={historyTotal}
            onPrev={() => setHistoryPage((p) => p - 1)}
            onNext={() => setHistoryPage((p) => p + 1)}
          />
        </TabsContent>
      </Tabs>

      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Assign Student to Room</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Student</label>
              <Select value={selectedStudentId} onValueChange={setSelectedStudentId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a student..." />
                </SelectTrigger>
                <SelectContent>
                  {(studentsData?.students ?? []).map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.fullName} — {s.course}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Room (Available Only)</label>
              <Select value={selectedRoomId} onValueChange={setSelectedRoomId}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a room..." />
                </SelectTrigger>
                <SelectContent>
                  {(roomsData?.rooms ?? []).map((r) => (
                    <SelectItem key={r.id} value={String(r.id)}>
                      Room {r.roomNumber} — {r.occupancy}/{r.capacity} occupied
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleAssign} disabled={createAllocation.isPending}>
              {createAllocation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Assign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Allocation</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove this allocation? The student will be unassigned from their room. This will be recorded in the history.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
