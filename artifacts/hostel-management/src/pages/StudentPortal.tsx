import React from "react";
import { useLocation } from "wouter";
import { format } from "date-fns";
import {
  Building2,
  User,
  Mail,
  Phone,
  GraduationCap,
  Calendar,
  DoorOpen,
  CreditCard,
  LogOut,
  CheckCircle2,
  Clock,
  History,
  Loader2,
} from "lucide-react";

import { useGetStudentPortal } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function StudentPortal() {
  const [, setLocation] = useLocation();

  const { data, isLoading, isError } = useGetStudentPortal();

  const handleLogout = () => {
    localStorage.removeItem("hostel_token");
    setLocation("/login");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <h2 className="text-xl font-semibold text-destructive">Unable to load your portal</h2>
        <p className="text-muted-foreground">Your session may have expired.</p>
        <Button onClick={handleLogout}>Sign in again</Button>
      </div>
    );
  }

  const { student, currentAllocation, allocationHistory, payments } = data;

  const totalPaid = payments.filter((p) => p.status === "paid").reduce((sum, p) => sum + Number(p.amount), 0);
  const totalPending = payments.filter((p) => p.status === "pending").reduce((sum, p) => sum + Number(p.amount), 0);

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-sidebar text-sidebar-foreground sticky top-0 z-10">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center text-primary-foreground font-bold shadow-sm">
              H
            </div>
            <div>
              <h1 className="font-semibold leading-tight">Student Portal</h1>
              <p className="text-xs text-sidebar-foreground/60">{student.fullName}</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="gap-2 bg-transparent border-sidebar-border text-sidebar-foreground hover:bg-sidebar-accent"
            onClick={handleLogout}
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </Button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 py-8 space-y-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Welcome, {student.fullName.split(" ")[0]}</h2>
          <p className="text-muted-foreground text-sm">{student.course} — Year {student.year}</p>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground mb-1">Room</p>
              <p className="text-2xl font-bold text-primary">
                {currentAllocation ? `Room ${currentAllocation.roomNumber}` : "Not assigned"}
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground mb-1">Total Paid</p>
              <p className="text-2xl font-bold text-emerald-600">₵{totalPaid.toLocaleString("en-GH", { minimumFractionDigits: 2 })}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-muted-foreground mb-1">Pending Balance</p>
              <p className="text-2xl font-bold text-amber-600">₵{totalPending.toLocaleString("en-GH", { minimumFractionDigits: 2 })}</p>
            </CardContent>
          </Card>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          <Card className="md:col-span-1 h-fit">
            <CardHeader>
              <CardTitle className="text-base">My Profile</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-center p-4 bg-muted/30 rounded-lg border border-dashed mb-2">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary border border-primary/20">
                  <User className="w-8 h-8" />
                </div>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span className="truncate">{student.email}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span>{student.phone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span>{student.course}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span>Year {student.year}</span>
                </div>
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-muted-foreground shrink-0" />
                  <span className="capitalize">{student.gender}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="md:col-span-2 space-y-6">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <DoorOpen className="w-4 h-4 text-primary" /> Current Room
                </CardTitle>
              </CardHeader>
              <CardContent>
                {currentAllocation ? (
                  <div className="flex items-center justify-between p-4 bg-primary/5 rounded-lg border border-primary/10">
                    <div>
                      <p className="text-sm text-muted-foreground mb-1">Assigned room</p>
                      <p className="text-3xl font-bold text-primary">Room {currentAllocation.roomNumber}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {currentAllocation.occupancy} / {currentAllocation.capacity} occupied
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground mb-1">Assigned since</p>
                      <p className="font-medium">{currentAllocation.dateAssigned ? format(new Date(currentAllocation.dateAssigned), "MMM d, yyyy") : "—"}</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center p-8 bg-muted/30 rounded-lg border border-dashed text-center">
                    <DoorOpen className="w-8 h-8 text-muted-foreground mb-2" />
                    <p className="font-medium">No room currently assigned</p>
                    <p className="text-sm text-muted-foreground">Contact administration to request a room allocation.</p>
                  </div>
                )}
              </CardContent>
            </Card>

            <Tabs defaultValue="payments">
              <TabsList>
                <TabsTrigger value="payments" className="gap-2">
                  <CreditCard className="w-4 h-4" /> Payments
                </TabsTrigger>
                {allocationHistory.length > 0 && (
                  <TabsTrigger value="history" className="gap-2">
                    <History className="w-4 h-4" /> Room History
                  </TabsTrigger>
                )}
              </TabsList>

              <TabsContent value="payments" className="mt-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">Payment Records</CardTitle>
                    <CardDescription>{payments.length} transaction{payments.length !== 1 ? "s" : ""}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    {payments.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground text-sm border rounded-md bg-muted/20 border-dashed">
                        No payment records yet.
                      </div>
                    ) : (
                      <div className="border rounded-md">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Date</TableHead>
                              <TableHead>Description</TableHead>
                              <TableHead>Amount</TableHead>
                              <TableHead>Status</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {payments.map((payment) => (
                              <TableRow key={payment.id}>
                                <TableCell className="text-sm whitespace-nowrap">
                                  {format(new Date(payment.paymentDate), "MMM d, yyyy")}
                                </TableCell>
                                <TableCell className="text-sm text-muted-foreground">
                                  {payment.description ?? "—"}
                                </TableCell>
                                <TableCell className="font-medium">
                                  ₵{Number(payment.amount).toLocaleString("en-GH", { minimumFractionDigits: 2 })}
                                </TableCell>
                                <TableCell>
                                  {payment.status === "paid" ? (
                                    <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
                                      <CheckCircle2 className="w-3 h-3 mr-1" /> Paid
                                    </Badge>
                                  ) : (
                                    <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20">
                                      <Clock className="w-3 h-3 mr-1" /> Pending
                                    </Badge>
                                  )}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {allocationHistory.length > 0 && (
                <TabsContent value="history" className="mt-4">
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">Room History</CardTitle>
                      <CardDescription>All past and current room assignments</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="border rounded-md">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Room</TableHead>
                              <TableHead>Moved In</TableHead>
                              <TableHead>Moved Out</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {allocationHistory.map((a) => (
                              <TableRow key={a.id}>
                                <TableCell className="font-medium">Room {a.roomNumber}</TableCell>
                                <TableCell className="text-sm">{format(new Date(a.dateAssigned), "MMM d, yyyy")}</TableCell>
                                <TableCell className="text-sm">
                                  {a.dateLeft ? format(new Date(a.dateLeft), "MMM d, yyyy") : (
                                    <Badge className="bg-primary/10 text-primary border-primary/20 text-xs">Current</Badge>
                                  )}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              )}
            </Tabs>
          </div>
        </div>
      </main>
    </div>
  );
}
