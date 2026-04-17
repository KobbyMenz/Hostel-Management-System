import React, { useState } from "react";
import { useRoute, Link } from "wouter";
import { format } from "date-fns";
import {
  ArrowLeft,
  User,
  Mail,
  Phone,
  GraduationCap,
  Calendar,
  CreditCard,
  DoorOpen,
  CheckCircle2,
  Clock,
  KeyRound,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

import { useGetStudent, useSetStudentPassword, getGetStudentQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";

export default function StudentDetail() {
  const [, params] = useRoute("/students/:id");
  const id = params?.id ? parseInt(params.id, 10) : 0;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const { data: student, isLoading, isError } = useGetStudent(id, {
    query: { queryKey: getGetStudentQueryKey(id), enabled: !!id },
  });

  const setPasswordMutation = useSetStudentPassword();

  const handleSetPassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      toast({ title: "Password must be at least 6 characters", variant: "destructive" });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: "Passwords do not match", variant: "destructive" });
      return;
    }
    try {
      await setPasswordMutation.mutateAsync({ id, data: { password: newPassword } });
      toast({ title: "Password set successfully", description: "The student can now log in to the portal." });
      queryClient.invalidateQueries({ queryKey: getGetStudentQueryKey(id) });
      setPasswordDialogOpen(false);
      setNewPassword("");
      setConfirmPassword("");
    } catch (error: any) {
      toast({ title: "Failed to set password", description: error?.data?.message || error.message, variant: "destructive" });
    }
  };

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
        <h2 className="text-2xl font-bold text-destructive">Student not found</h2>
        <p className="text-muted-foreground">The student you are looking for does not exist or has been deleted.</p>
        <Button asChild><Link href="/students">Back to Students</Link></Button>
      </div>
    );
  }

  if (isLoading || !student) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-32" />
        <div className="grid md:grid-cols-3 gap-6">
          <Skeleton className="h-[300px] md:col-span-1" />
          <Skeleton className="h-[300px] md:col-span-2" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" asChild className="shrink-0">
          <Link href="/students"><ArrowLeft className="w-4 h-4" /></Link>
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-3xl font-bold tracking-tight truncate">{student.fullName}</h1>
          <p className="text-muted-foreground text-sm flex items-center gap-2">
            ID: {student.id} <span className="text-border">•</span> Added {format(new Date(student.createdAt), "MMM d, yyyy")}
          </p>
        </div>
        <Button
          variant="outline"
          className="shrink-0 gap-2"
          onClick={() => setPasswordDialogOpen(true)}
        >
          <KeyRound className="w-4 h-4" />
          {(student as any).hasPortalAccess ? "Reset Password" : "Set Portal Password"}
        </Button>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        {/* Profile Card */}
        <Card className="md:col-span-1 h-fit">
          <CardHeader>
            <CardTitle>Profile</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-center p-6 bg-muted/30 rounded-lg border border-dashed">
              <div className="w-24 h-24 bg-primary/10 rounded-full flex items-center justify-center text-primary border border-primary/20">
                <User className="w-10 h-10" />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3 text-sm">
                <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
                <span className="truncate">{student.email}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
                <span>{student.phone}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <GraduationCap className="w-4 h-4 text-muted-foreground shrink-0" />
                <span>{student.course}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
                <span>Year {student.year}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <User className="w-4 h-4 text-muted-foreground shrink-0" />
                <span className="capitalize">{student.gender}</span>
              </div>
            </div>

            <div className="pt-2 border-t">
              <p className="text-xs text-muted-foreground mb-2">Portal access</p>
              {(student as any).hasPortalAccess ? (
                <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 gap-1">
                  <ShieldCheck className="w-3 h-3" /> Active
                </Badge>
              ) : (
                <Badge variant="outline" className="text-muted-foreground gap-1">
                  No access — set a password to enable
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="md:col-span-2 space-y-6">
          {/* Allocation Status */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <DoorOpen className="w-5 h-5 text-primary" />
                Room Allocation
              </CardTitle>
            </CardHeader>
            <CardContent>
              {student.allocation ? (
                <div className="flex items-center justify-between p-4 bg-primary/5 rounded-lg border border-primary/10">
                  <div>
                    <p className="text-sm text-muted-foreground mb-1">Currently assigned to</p>
                    <p className="text-2xl font-bold text-primary">Room {student.allocation.roomNumber}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground mb-1">Since</p>
                    <p className="font-medium">{format(new Date(student.allocation.dateAssigned), "MMM d, yyyy")}</p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center p-8 bg-muted/30 rounded-lg border border-dashed text-center">
                  <DoorOpen className="w-8 h-8 text-muted-foreground mb-3" />
                  <p className="font-medium">No Room Assigned</p>
                  <p className="text-sm text-muted-foreground mb-4">This student doesn't have an active room allocation.</p>
                  <Button variant="outline" asChild>
                    <Link href="/allocations">Manage Allocations</Link>
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Payments History */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-primary" />
                Payment History
              </CardTitle>
              <CardDescription>Recent transaction records</CardDescription>
            </CardHeader>
            <CardContent>
              {!student.payments || student.payments.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground text-sm border rounded-md bg-muted/20 border-dashed">
                  No payment records found for this student.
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
                      {student.payments.map((payment) => (
                        <TableRow key={payment.id}>
                          <TableCell className="text-sm whitespace-nowrap">
                            {format(new Date(payment.paymentDate), "MMM d, yyyy")}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground">
                            {(payment as any).description ?? "—"}
                          </TableCell>
                          <TableCell className="font-medium">
                            ₵{Number(payment.amount).toLocaleString("en-GH", { minimumFractionDigits: 2 })}
                          </TableCell>
                          <TableCell>
                            {payment.status === "paid" ? (
                              <Badge className="bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 border-emerald-500/20 font-medium">
                                <CheckCircle2 className="w-3 h-3 mr-1" /> Paid
                              </Badge>
                            ) : (
                              <Badge className="bg-amber-500/10 text-amber-600 hover:bg-amber-500/20 border-amber-500/20 font-medium">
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
        </div>
      </div>

      {/* Set Password Dialog */}
      <Dialog open={passwordDialogOpen} onOpenChange={(open) => { setPasswordDialogOpen(open); if (!open) { setNewPassword(""); setConfirmPassword(""); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="w-5 h-5" />
              {(student as any).hasPortalAccess ? "Reset Portal Password" : "Set Portal Password"}
            </DialogTitle>
            <DialogDescription>
              Set a password for <strong>{student.fullName}</strong> so they can log in to the student portal using their email address.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">New Password</label>
              <Input
                type="password"
                placeholder="Minimum 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Confirm Password</label>
              <Input
                type="password"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              {confirmPassword && newPassword !== confirmPassword && (
                <p className="text-xs text-destructive">Passwords do not match</p>
              )}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPasswordDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSetPassword} disabled={setPasswordMutation.isPending}>
              {setPasswordMutation.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {(student as any).hasPortalAccess ? "Reset Password" : "Enable Portal Access"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
