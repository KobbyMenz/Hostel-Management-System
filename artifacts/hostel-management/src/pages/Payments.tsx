import React, { useState } from "react";
import { format } from "date-fns";
import { Plus, Trash2, ChevronLeft, ChevronRight, Loader2, CheckCircle, Clock, Download } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  useListPayments,
  useCreatePayment,
  useUpdatePayment,
  useDeletePayment,
  useListStudents,
  getListPaymentsQueryKey,
} from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";

type PaymentStatus = "paid" | "pending";

function exportPaymentsCSV(payments: any[]) {
  const headers = ["Student", "Amount (GHS)", "Status", "Description", "Date"];
  const rows = payments.map((p) => [
    p.studentName ?? `Student #${p.studentId}`,
    Number(p.amount).toFixed(2),
    p.status,
    p.description ?? "",
    format(new Date(p.paymentDate), "yyyy-MM-dd"),
  ]);
  const csv = [headers, ...rows].map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `payments-${format(new Date(), "yyyy-MM-dd")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export default function Payments() {
  const [page, setPage] = useState(1);
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | "all">("all");
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [form, setForm] = useState({
    studentId: "",
    amount: "",
    status: "pending" as PaymentStatus,
    description: "",
  });
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const limit = 20;

  const queryParams = {
    page,
    limit,
    ...(statusFilter !== "all" ? { status: statusFilter } : {}),
  };

  const { data, isLoading } = useListPayments(queryParams);
  const { data: studentsData } = useListStudents({ limit: 100 });

  const createPayment = useCreatePayment();
  const updatePayment = useUpdatePayment();
  const deletePayment = useDeletePayment();

  const payments = data?.payments ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / limit);

  const handleCreate = async () => {
    if (!form.studentId || !form.amount) {
      toast({ title: "Please select a student and enter an amount", variant: "destructive" });
      return;
    }
    try {
      await createPayment.mutateAsync({
        data: {
          studentId: parseInt(form.studentId, 10),
          amount: parseFloat(form.amount),
          status: form.status,
          ...(form.description ? { description: form.description } : {}),
        },
      });
      toast({ title: "Payment recorded successfully" });
      queryClient.invalidateQueries({ queryKey: getListPaymentsQueryKey() });
      setAddDialogOpen(false);
      setForm({ studentId: "", amount: "", status: "pending", description: "" });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to record payment";
      toast({ title: message, variant: "destructive" });
    }
  };

  const handleToggleStatus = async (id: number, current: string) => {
    const newStatus: PaymentStatus = current === "paid" ? "pending" : "paid";
    try {
      await updatePayment.mutateAsync({ id, data: { status: newStatus } });
      toast({ title: `Payment marked as ${newStatus}` });
      queryClient.invalidateQueries({ queryKey: getListPaymentsQueryKey() });
    } catch {
      toast({ title: "Failed to update payment", variant: "destructive" });
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await deletePayment.mutateAsync({ id: deleteId });
      toast({ title: "Payment deleted successfully" });
      queryClient.invalidateQueries({ queryKey: getListPaymentsQueryKey() });
      setDeleteId(null);
    } catch {
      toast({ title: "Failed to delete payment", variant: "destructive" });
    }
  };

  const handleExport = () => {
    if (!payments.length) {
      toast({ title: "No data to export", variant: "destructive" });
      return;
    }
    exportPaymentsCSV(payments);
    toast({ title: "Export started", description: `Exporting ${payments.length} payment records` });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Payments</h1>
          <p className="text-muted-foreground text-sm">{total} payment records</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleExport} className="gap-2">
            <Download className="h-4 w-4" /> Export CSV
          </Button>
          <Button onClick={() => setAddDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Record Payment
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v as PaymentStatus | "all"); setPage(1); }}>
          <SelectTrigger className="w-[160px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Payments</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-lg border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Student</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Date</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 6 }).map((__, j) => (
                    <TableCell key={j}><Skeleton className="h-4 w-full" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : payments.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                  No payments found. Record a payment to get started.
                </TableCell>
              </TableRow>
            ) : (
              payments.map((payment) => (
                <TableRow key={payment.id}>
                  <TableCell className="font-medium">{payment.studentName ?? `Student #${payment.studentId}`}</TableCell>
                  <TableCell className="font-mono font-medium">
                    ₵{Number(payment.amount).toLocaleString("en-GH", { minimumFractionDigits: 2 })}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground max-w-[180px] truncate">
                    {(payment as any).description ?? "—"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      className={`cursor-pointer ${payment.status === "paid" ? "bg-green-600 hover:bg-green-700" : "bg-yellow-500/20 text-yellow-700 hover:bg-yellow-500/30"}`}
                      onClick={() => handleToggleStatus(payment.id, payment.status)}
                    >
                      {payment.status === "paid" ? (
                        <><CheckCircle className="h-3 w-3 mr-1" />Paid</>
                      ) : (
                        <><Clock className="h-3 w-3 mr-1" />Pending</>
                      )}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-sm">
                    {format(new Date(payment.paymentDate), "MMM d, yyyy")}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => setDeleteId(payment.id)}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Page {page} of {totalPages} — {total} records
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <label className="text-sm font-medium">Student</label>
              <Select value={form.studentId} onValueChange={(v) => setForm((f) => ({ ...f, studentId: v }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a student..." />
                </SelectTrigger>
                <SelectContent>
                  {(studentsData?.students ?? []).map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>{s.fullName}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Amount (₵)</label>
              <Input
                type="number"
                placeholder="500.00"
                min="0"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Description <span className="text-muted-foreground font-normal">(optional)</span></label>
              <Input
                placeholder="e.g. Semester 1 accommodation fee"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Status</label>
              <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v as PaymentStatus }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate} disabled={createPayment.isPending}>
              {createPayment.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Record Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteId !== null} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Payment</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this payment record? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
