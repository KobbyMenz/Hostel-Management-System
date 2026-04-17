import React from "react";
import { 
  Users, 
  DoorOpen, 
  DoorClosed, 
  CreditCard, 
  ArrowRightLeft,
  Clock
} from "lucide-react";
import { format } from "date-fns";
import { Link } from "wouter";

import { useGetDashboardStats } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data: stats, isLoading } = useGetDashboardStats();

  if (isLoading) {
    return (
      <div className="space-y-6 animate-in fade-in duration-500">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i}>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-4" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16 mb-1" />
                <Skeleton className="h-3 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!stats) return null;

  const statCards = [
    {
      title: "Total Students",
      value: stats.totalStudents,
      icon: Users,
      description: "Active residents",
      color: "text-blue-500",
    },
    {
      title: "Total Rooms",
      value: stats.totalRooms,
      icon: DoorOpen,
      description: "In the property",
      color: "text-purple-500",
    },
    {
      title: "Available Rooms",
      value: stats.availableRooms,
      icon: DoorClosed,
      description: "Ready for allocation",
      color: "text-green-500",
    },
    {
      title: "Total Payments",
      value: `$${stats.totalPayments.toLocaleString()}`,
      icon: CreditCard,
      description: "Collected revenue",
      color: "text-primary",
    },
    {
      title: "Pending Payments",
      value: `$${stats.pendingPayments.toLocaleString()}`,
      icon: Clock,
      description: "Awaiting collection",
      color: "text-amber-500",
    },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500 slide-in-from-bottom-4">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {statCards.map((stat, i) => (
          <Card key={i} className="hover-elevate transition-all duration-200">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {stat.title}
              </CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {stat.description}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="col-span-3">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-xl flex items-center gap-2">
              <ArrowRightLeft className="h-5 w-5 text-primary" />
              Recent Allocations
            </CardTitle>
            <Link href="/allocations" className="text-sm text-primary hover:underline">
              View all
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {stats.recentAllocations && stats.recentAllocations.length > 0 ? (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Room</TableHead>
                  <TableHead>Date Assigned</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.recentAllocations.map((allocation) => (
                  <TableRow key={allocation.id} className="group">
                    <TableCell className="font-medium">
                      <Link href={`/students/${allocation.studentId}`} className="hover:underline hover:text-primary">
                        {allocation.studentName}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20">
                        {allocation.roomNumber}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {format(new Date(allocation.dateAssigned), "MMM d, yyyy")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              No recent allocations found.
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
