import React from "react";
import { useParams, useLocation } from "wouter";
import { ArrowLeft, Users, BedDouble, CheckCircle, XCircle } from "lucide-react";
import { useGetRoom, getGetRoomQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

export default function RoomDetail() {
  const { id } = useParams<{ id: string }>();
  const [, setLocation] = useLocation();
  const roomId = parseInt(id ?? "0", 10);

  const { data: room, isLoading, isError } = useGetRoom(roomId, {
    query: { queryKey: getGetRoomQueryKey(roomId), enabled: !!roomId }
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !room) {
    return (
      <div className="text-center py-16">
        <p className="text-destructive text-lg font-medium">Room not found</p>
        <Button variant="outline" className="mt-4" onClick={() => setLocation("/rooms")}>
          Back to Rooms
        </Button>
      </div>
    );
  }

  const occupancyPct = room.capacity > 0 ? Math.round((room.occupancy / room.capacity) * 100) : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => setLocation("/rooms")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Room {room.roomNumber}</h1>
          <p className="text-muted-foreground text-sm">Room details and current occupants</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Status</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              {room.status === "available" ? (
                <CheckCircle className="h-5 w-5 text-green-500" />
              ) : (
                <XCircle className="h-5 w-5 text-red-500" />
              )}
              <Badge variant={room.status === "available" ? "default" : "destructive"} className="text-sm">
                {room.status === "available" ? "Available" : "Full"}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Capacity</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <BedDouble className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">{room.capacity}</span>
              <span className="text-muted-foreground">beds</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Occupancy</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">{room.occupancy}</span>
              <span className="text-muted-foreground">/ {room.capacity} ({occupancyPct}%)</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Current Occupants
          </CardTitle>
        </CardHeader>
        <CardContent>
          {(!room.occupants || room.occupants.length === 0) ? (
            <div className="text-center py-8 text-muted-foreground">
              <Users className="h-10 w-10 mx-auto mb-2 opacity-30" />
              <p>No students assigned to this room</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Gender</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead>Year</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {room.occupants.map((student) => (
                  <TableRow key={student.id} className="cursor-pointer hover:bg-muted/50" onClick={() => setLocation(`/students/${student.id}`)}>
                    <TableCell className="font-medium">{student.fullName}</TableCell>
                    <TableCell className="capitalize">{student.gender}</TableCell>
                    <TableCell>{student.course}</TableCell>
                    <TableCell>Year {student.year}</TableCell>
                    <TableCell>{student.email}</TableCell>
                    <TableCell>{student.phone}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
