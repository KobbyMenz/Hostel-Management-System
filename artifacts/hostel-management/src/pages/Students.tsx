import React, { useState, useRef } from "react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import {
  Search,
  Plus,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Upload,
  Download,
  ShieldCheck,
  ShieldOff,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import {
  useListStudents,
  useCreateStudent,
  useUpdateStudent,
  useDeleteStudent,
  useImportStudents,
  getListStudentsQueryKey,
} from "@workspace/api-client-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useDebounce } from "@/hooks/use-debounce";

const studentSchema = z.object({
  fullName: z.string().min(2, "Name must be at least 2 characters"),
  gender: z.enum(["male", "female", "other"]),
  phone: z.string().min(5, "Phone number is required"),
  email: z.string().email("Invalid email address"),
  course: z.string().min(2, "Course is required"),
  year: z.coerce.number().min(1).max(10),
});

type StudentFormValues = z.infer<typeof studentSchema>;

function parseCSV(text: string): StudentFormValues[] {
  const lines = text.trim().split("\n");
  if (lines.length < 2) return [];
  const headers = lines[0].split(",").map((h) => h.trim().toLowerCase().replace(/[^a-z]/g, ""));
  return lines.slice(1).map((line) => {
    const values = line.split(",").map((v) => v.trim().replace(/^"|"$/g, ""));
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = values[i] ?? ""; });
    return {
      fullName: row["fullname"] || row["name"] || row["studentname"] || "",
      gender: (row["gender"] || "other") as "male" | "female" | "other",
      phone: row["phone"] || row["phonenumber"] || "",
      email: row["email"] || "",
      course: row["course"] || row["programme"] || row["program"] || "",
      year: parseInt(row["year"] || "1", 10) || 1,
    };
  }).filter((s) => s.email && s.fullName);
}

function exportStudentsCSV(students: any[]) {
  const headers = ["Full Name", "Email", "Phone", "Course", "Year", "Gender", "Added"];
  const rows = students.map((s) => [
    s.fullName, s.email, s.phone, s.course, s.year, s.gender,
    format(new Date(s.createdAt), "yyyy-MM-dd"),
  ]);
  const csv = [headers, ...rows].map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `students-${format(new Date(), "yyyy-MM-dd")}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

const CSV_TEMPLATE = `Full Name,Email,Phone,Course,Year,Gender\nKwame Mensah,kwame@example.com,0241234567,Computer Science,2,male\nAkosua Boateng,akosua@example.com,0551234567,Business Administration,1,female`;

export default function Students() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [studentToEdit, setStudentToEdit] = useState<any>(null);
  const [importPreview, setImportPreview] = useState<StudentFormValues[]>([]);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useListStudents({
    page,
    limit: 10,
    search: debouncedSearch || undefined,
  });

  const createStudent = useCreateStudent();
  const updateStudent = useUpdateStudent();
  const deleteStudent = useDeleteStudent();
  const importStudents = useImportStudents();

  const form = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: { fullName: "", gender: "male", phone: "", email: "", course: "", year: 1 },
  });

  const editForm = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: { fullName: "", gender: "male", phone: "", email: "", course: "", year: 1 },
  });

  const handleCreate = async (data: StudentFormValues) => {
    try {
      await createStudent.mutateAsync({ data });
      queryClient.invalidateQueries({ queryKey: getListStudentsQueryKey() });
      setIsCreateOpen(false);
      form.reset();
      toast({ title: "Student created successfully" });
    } catch (error: any) {
      toast({ title: "Error", description: error?.data?.message || error.message, variant: "destructive" });
    }
  };

  const handleEdit = (student: any) => {
    setStudentToEdit(student);
    editForm.reset({
      fullName: student.fullName,
      gender: student.gender,
      phone: student.phone,
      email: student.email,
      course: student.course,
      year: student.year,
    });
    setIsEditOpen(true);
  };

  const submitEdit = async (data: StudentFormValues) => {
    if (!studentToEdit) return;
    try {
      await updateStudent.mutateAsync({ id: studentToEdit.id, data });
      queryClient.invalidateQueries({ queryKey: getListStudentsQueryKey() });
      setIsEditOpen(false);
      toast({ title: "Student updated successfully" });
    } catch (error: any) {
      toast({ title: "Error", description: error?.data?.message || error.message, variant: "destructive" });
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Are you sure you want to delete this student?")) return;
    try {
      await deleteStudent.mutateAsync({ id });
      queryClient.invalidateQueries({ queryKey: getListStudentsQueryKey() });
      toast({ title: "Student deleted successfully" });
    } catch (error: any) {
      toast({ title: "Error", description: error?.data?.message || error.message, variant: "destructive" });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result as string;
      try {
        const parsed = parseCSV(text);
        if (parsed.length === 0) {
          setImportError("No valid rows found. Check the CSV format.");
          setImportPreview([]);
        } else {
          setImportPreview(parsed);
          setImportError(null);
        }
      } catch {
        setImportError("Failed to parse CSV file.");
        setImportPreview([]);
      }
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    if (importPreview.length === 0) return;
    try {
      const result = await importStudents.mutateAsync({ data: { students: importPreview } });
      queryClient.invalidateQueries({ queryKey: getListStudentsQueryKey() });
      toast({
        title: "Import complete",
        description: `${result.created} created, ${result.skipped} skipped${result.errors.length > 0 ? `, ${result.errors.length} errors` : ""}`,
      });
      setIsImportOpen(false);
      setImportPreview([]);
      if (fileInputRef.current) fileInputRef.current.value = "";
    } catch (error: any) {
      toast({ title: "Import failed", description: error.message, variant: "destructive" });
    }
  };

  const downloadTemplate = () => {
    const blob = new Blob([CSV_TEMPLATE], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "students-template.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExport = () => {
    if (!data?.students.length) {
      toast({ title: "No data to export", variant: "destructive" });
      return;
    }
    exportStudentsCSV(data.students);
    toast({ title: "Export started", description: `Exporting ${data.students.length} students` });
  };

  const StudentFormFields = ({ formControl }: { formControl: any }) => (
    <>
      <FormField control={formControl} name="fullName" render={({ field }) => (
        <FormItem><FormLabel>Full Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
      )} />
      <div className="grid grid-cols-2 gap-4">
        <FormField control={formControl} name="email" render={({ field }) => (
          <FormItem><FormLabel>Email</FormLabel><FormControl><Input type="email" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={formControl} name="phone" render={({ field }) => (
          <FormItem><FormLabel>Phone</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
        )} />
      </div>
      <div className="grid grid-cols-3 gap-4">
        <FormField control={formControl} name="course" render={({ field }) => (
          <FormItem className="col-span-2"><FormLabel>Course</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={formControl} name="year" render={({ field }) => (
          <FormItem><FormLabel>Year</FormLabel><FormControl><Input type="number" min={1} max={10} {...field} /></FormControl><FormMessage /></FormItem>
        )} />
      </div>
      <FormField control={formControl} name="gender" render={({ field }) => (
        <FormItem>
          <FormLabel>Gender</FormLabel>
          <Select onValueChange={field.onChange} value={field.value}>
            <FormControl><SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger></FormControl>
            <SelectContent>
              <SelectItem value="male">Male</SelectItem>
              <SelectItem value="female">Female</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
          <FormMessage />
        </FormItem>
      )} />
    </>
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500 slide-in-from-bottom-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Students</h1>
          <p className="text-muted-foreground">Manage student records and information.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" onClick={handleExport} className="gap-2">
            <Download className="w-4 h-4" /> Export CSV
          </Button>
          <Button variant="outline" onClick={() => setIsImportOpen(true)} className="gap-2">
            <Upload className="w-4 h-4" /> Import CSV
          </Button>
          <Button onClick={() => setIsCreateOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" /> Add Student
          </Button>
        </div>
      </div>

      <div className="flex items-center max-w-md">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by name or email..."
            className="pl-10"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
        </div>
      </div>

      <div className="border rounded-md bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Course & Year</TableHead>
              <TableHead>Gender</TableHead>
              <TableHead>Portal</TableHead>
              <TableHead>Added</TableHead>
              <TableHead className="w-[80px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 7 }).map((__, j) => (
                    <TableCell key={j}><Skeleton className="h-5 w-full" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : data?.students.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10 text-muted-foreground">
                  No students found.
                </TableCell>
              </TableRow>
            ) : (
              data?.students.map((student) => (
                <TableRow key={student.id} className="group">
                  <TableCell className="font-medium">
                    <Link href={`/students/${student.id}`} className="hover:underline hover:text-primary">
                      {student.fullName}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">{student.email}</div>
                    <div className="text-xs text-muted-foreground">{student.phone}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary" className="font-normal">
                      {student.course} - Yr {student.year}
                    </Badge>
                  </TableCell>
                  <TableCell className="capitalize">{student.gender}</TableCell>
                  <TableCell>
                    {(student as any).hasPortalAccess ? (
                      <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-xs gap-1">
                        <ShieldCheck className="w-3 h-3" /> Active
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-muted-foreground text-xs gap-1">
                        <ShieldOff className="w-3 h-3" /> None
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {format(new Date(student.createdAt), "MMM d, yyyy")}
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
                          <Link href={`/students/${student.id}`} className="cursor-pointer flex items-center">
                            <Eye className="mr-2 h-4 w-4" /> View Details
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleEdit(student)} className="cursor-pointer">
                          <Edit className="mr-2 h-4 w-4" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => handleDelete(student.id)} className="cursor-pointer text-destructive focus:text-destructive">
                          <Trash2 className="mr-2 h-4 w-4" /> Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {data && data.total > data.limit && (
        <div className="flex items-center justify-between">
          <div className="text-sm text-muted-foreground">
            Showing {(page - 1) * data.limit + 1}–{Math.min(page * data.limit, data.total)} of {data.total}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
              <ChevronLeft className="w-4 h-4 mr-1" /> Prev
            </Button>
            <Button variant="outline" size="sm" onClick={() => setPage((p) => p + 1)} disabled={page * data.limit >= data.total}>
              Next <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        </div>
      )}

      {/* Create Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Add Student</DialogTitle>
            <DialogDescription>Enter the new student's details.</DialogDescription>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleCreate)} className="space-y-4">
              <StudentFormFields formControl={form.control} />
              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={() => setIsCreateOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={createStudent.isPending}>
                  {createStudent.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Create Student
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Student</DialogTitle>
            <DialogDescription>Update student details.</DialogDescription>
          </DialogHeader>
          <Form {...editForm}>
            <form onSubmit={editForm.handleSubmit(submitEdit)} className="space-y-4">
              <StudentFormFields formControl={editForm.control} />
              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={() => setIsEditOpen(false)}>Cancel</Button>
                <Button type="submit" disabled={updateStudent.isPending}>
                  {updateStudent.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Save Changes
                </Button>
              </DialogFooter>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Import Dialog */}
      <Dialog open={isImportOpen} onOpenChange={(open) => { setIsImportOpen(open); if (!open) { setImportPreview([]); setImportError(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>Import Students from CSV</DialogTitle>
            <DialogDescription>
              Upload a CSV file to add multiple students at once. Existing emails will be skipped.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="flex items-center justify-between">
              <label className="text-sm font-medium">CSV File</label>
              <Button variant="ghost" size="sm" className="gap-1 text-xs h-7" onClick={downloadTemplate}>
                <Download className="w-3 h-3" /> Download Template
              </Button>
            </div>
            <Input ref={fileInputRef} type="file" accept=".csv,text/csv" onChange={handleFileChange} />
            {importError && (
              <p className="text-sm text-destructive">{importError}</p>
            )}
            {importPreview.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">{importPreview.length} student{importPreview.length !== 1 ? "s" : ""} ready to import:</p>
                <div className="border rounded-md max-h-48 overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">Name</TableHead>
                        <TableHead className="text-xs">Email</TableHead>
                        <TableHead className="text-xs">Course</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {importPreview.slice(0, 10).map((s, i) => (
                        <TableRow key={i}>
                          <TableCell className="text-xs py-2">{s.fullName}</TableCell>
                          <TableCell className="text-xs py-2">{s.email}</TableCell>
                          <TableCell className="text-xs py-2">{s.course}</TableCell>
                        </TableRow>
                      ))}
                      {importPreview.length > 10 && (
                        <TableRow>
                          <TableCell colSpan={3} className="text-xs text-center text-muted-foreground py-2">
                            ...and {importPreview.length - 10} more
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsImportOpen(false)}>Cancel</Button>
            <Button onClick={handleImport} disabled={importPreview.length === 0 || importStudents.isPending}>
              {importStudents.isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Import {importPreview.length > 0 ? `${importPreview.length} Students` : ""}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
