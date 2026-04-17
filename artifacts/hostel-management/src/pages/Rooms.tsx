import React, { useState } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { 
  Plus, 
  MoreHorizontal, 
  Eye, 
  Edit, 
  Trash2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Filter
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { 
  useListRooms, 
  useCreateRoom, 
  useUpdateRoom,
  useDeleteRoom,
  getListRoomsQueryKey 
} from "@workspace/api-client-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";

const roomSchema = z.object({
  roomNumber: z.string().min(1, "Room number is required"),
  capacity: z.coerce.number().min(1, "Capacity must be at least 1").max(20, "Max capacity is 20"),
});

type RoomFormValues = z.infer<typeof roomSchema>;

export default function Rooms() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<"all" | "available" | "full">("all");
  
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [roomToEdit, setRoomToEdit] = useState<any>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useListRooms({
    page,
    limit: 10,
    status: statusFilter === "all" ? undefined : statusFilter,
  });

  const createRoom = useCreateRoom();
  const updateRoom = useUpdateRoom();
  const deleteRoom = useDeleteRoom();

  const form = useForm<RoomFormValues>({
    resolver: zodResolver(roomSchema),
    defaultValues: { roomNumber: "", capacity: 2 },
  });

  const editForm = useForm<RoomFormValues>({
    resolver: zodResolver(roomSchema),
    defaultValues: { roomNumber: "", capacity: 2 },
  });

  const handleCreate = async (data: RoomFormValues) => {
    try {
      await createRoom.mutateAsync({ data });
      queryClient.invalidateQueries({ queryKey: getListRoomsQueryKey() });
      setIsCreateOpen(false);
      form.reset();
      toast({ title: "Success", description: "Room created successfully" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleEdit = (room: any) => {
    setRoomToEdit(room);
    editForm.reset({
      roomNumber: room.roomNumber,
      capacity: room.capacity,
    });
    setIsEditOpen(true);
  };

  const submitEdit = async (data: RoomFormValues) => {
    if (!roomToEdit) return;
    try {
      await updateRoom.mutateAsync({ id: roomToEdit.id, data });
      queryClient.invalidateQueries({ queryKey: getListRoomsQueryKey() });
      setIsEditOpen(false);
      toast({ title: "Success", description: "Room updated successfully" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this room? It must be empty first.")) return;
    try {
      await deleteRoom.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListRoomsQueryKey() });
      toast({ title: "Success", description: "Room deleted successfully" });
    } catch (error: any) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 slide-in-from-bottom-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Rooms</h1>
          <p className="text-muted-foreground">Manage properties and occupancy.</p>
        </div>
        <Button onClick={() => setIsCreateOpen(true)} className="gap-2">
          <Plus className="w-4 h-4" />
          Add Room
        </Button>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-md border border-border">
          <Filter className="w-4 h-4" />
          <span>Status Filter:</span>
        </div>
        <Select 
          value={statusFilter} 
          onValueChange={(val: any) => { setStatusFilter(val); setPage(1); }}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="All Rooms" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Rooms</SelectItem>
            <SelectItem value="available">Available</SelectItem>
            <SelectItem value="full">Full</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="border rounded-md bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Room No.</TableHead>
              <TableHead>Occupancy</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="w-[80px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-5 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-32" /></TableCell>
                  <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                  <TableCell><Skeleton className="h-8 w-8 rounded-md" /></TableCell>
                </TableRow>
              ))
            ) : data?.rooms.length === 0 ? (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-10 text-muted-foreground">
                  No rooms found.
                </TableCell>
              </TableRow>
            ) : (
              data?.rooms.map((room) => {
                const percent = (room.occupancy / room.capacity) * 100;
                return (
                  <TableRow key={room.id} className="group">
                    <TableCell className="font-medium text-lg">
                      <Link href={`/rooms/${room.id}`} className="hover:underline hover:text-primary">
                        {room.roomNumber}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-3 max-w-[200px]">
                        <div className="flex-1">
                          <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                            <div className={`h-full rounded-full transition-all ${percent >= 100 ? "bg-destructive" : "bg-primary"}`} style={{ width: `${Math.min(percent, 100)}%` }} />
                          </div>
                        </div>
                        <span className="text-sm font-medium w-12 text-right">
                          {room.occupancy}/{room.capacity}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      {room.status === "available" ? (
                        <Badge className="bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 border-emerald-500/20 font-medium">
                          Available
                        </Badge>
                      ) : (
                        <Badge className="bg-destructive/10 text-destructive hover:bg-destructive/20 border-destructive/20 font-medium">
                          Full
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-[160px]">
                          <DropdownMenuItem asChild>
                            <Link href={`/rooms/${room.id}`} className="cursor-pointer flex items-center">
                              <Eye className="mr-2 h-4 w-4" /> View Occupants
                            </Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleEdit(room)} className="cursor-pointer">
                            <Edit className="mr-2 h-4 w-4" /> Edit Capacity
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => handleDelete(room.id)} 
                            className="cursor-pointer text-destructive focus:text-destructive"
                            disabled={room.occupancy > 0}
                          >
                            <Trash2 className="mr-2 h-4 w-4" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {data && data.total > data.limit && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Showing {(page - 1) * data.limit + 1} to {Math.min(page * data.limit, data.total)} of {data.total} entries
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
              <ChevronLeft className="w-4 h-4 mr-1" /> Prev
            </Button>
            <Button variant="outline" size="sm" onClick={() => setPage(p => p + 1)} disabled={page * data.limit >= data.total}>
              Next <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Add New Room</DialogTitle>
            <DialogDescription>Create a new room in the system.</DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleCreate)} className="space-y-4">
              <FormField control={form.control} name="roomNumber" render={({ field }) => (
                <FormItem><FormLabel>Room Number / Name</FormLabel><FormControl><Input placeholder="e.g. 101A" {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={form.control} name="capacity" render={({ field }) => (
                <FormItem><FormLabel>Total Capacity (Beds)</FormLabel><FormControl><Input type="number" min={1} max={20} {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={createRoom.isPending}>
                  {createRoom.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Create
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Edit Room {roomToEdit?.roomNumber}</DialogTitle>
            <DialogDescription>Update room capacity.</DialogDescription>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(submitEdit)} className="space-y-4">
              <FormField control={editForm.control} name="roomNumber" render={({ field }) => (
                <FormItem><FormLabel>Room Number / Name</FormLabel><FormControl><Input {...field} disabled /></FormControl><FormMessage /></FormItem>
              )} />
              <FormField control={editForm.control} name="capacity" render={({ field }) => (
                <FormItem><FormLabel>Total Capacity (Beds)</FormLabel><FormControl><Input type="number" min={roomToEdit?.occupancy || 1} max={20} {...field} /></FormControl><FormMessage /></FormItem>
              )} />
              <DialogFooter className="pt-4">
                <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={updateRoom.isPending}>
                  {updateRoom.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />} Save
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

    </div>
  );
}
