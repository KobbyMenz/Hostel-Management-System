import React, { useState } from "react";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Building2, Loader2, ShieldCheck, GraduationCap } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormMessage } from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { useLogin, useStudentLogin } from "@workspace/api-client-react";

const adminSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

const studentSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type AdminFormValues = z.infer<typeof adminSchema>;
type StudentFormValues = z.infer<typeof studentSchema>;

export default function Login() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<"admin" | "student">("admin");

  const adminForm = useForm<AdminFormValues>({
    resolver: zodResolver(adminSchema),
    defaultValues: { username: "", password: "" },
  });

  const studentForm = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: { email: "", password: "" },
  });

  const loginMutation = useLogin();
  const studentLoginMutation = useStudentLogin();

  const onAdminSubmit = async (data: AdminFormValues) => {
    try {
      const response = await loginMutation.mutateAsync({ data });
      localStorage.setItem("hostel_token", response.token);
      toast({ title: "Welcome back", description: "Logged in as admin." });
      setLocation("/");
    } catch (error: any) {
      toast({
        title: "Login failed",
        description: error?.data?.message || error.message || "Invalid credentials",
        variant: "destructive",
      });
    }
  };

  const onStudentSubmit = async (data: StudentFormValues) => {
    try {
      const response = await studentLoginMutation.mutateAsync({ data });
      localStorage.setItem("hostel_token", response.token);
      toast({ title: "Welcome", description: `Logged in as ${response.user.username}.` });
      setLocation("/student/portal");
    } catch (error: any) {
      toast({
        title: "Login failed",
        description: error?.data?.message || error.message || "Invalid credentials",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen w-full bg-background flex">
      <div className="flex-1 flex flex-col justify-center px-4 sm:px-6 lg:flex-none lg:px-20 xl:px-24">
        <div className="mx-auto w-full max-w-sm lg:w-96">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center text-primary-foreground shadow-sm">
              <Building2 className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-foreground">HostelAdmin</h2>
          </div>

          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as "admin" | "student")} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-6">
              <TabsTrigger value="admin" className="gap-2">
                <ShieldCheck className="w-4 h-4" /> Admin
              </TabsTrigger>
              <TabsTrigger value="student" className="gap-2">
                <GraduationCap className="w-4 h-4" /> Student
              </TabsTrigger>
            </TabsList>

            <TabsContent value="admin">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-foreground">Admin sign in</h2>
                <p className="mt-1 text-sm text-muted-foreground">Management portal for housing administration</p>
              </div>
              <div className="mt-6">
                <Form {...adminForm}>
                  <form onSubmit={adminForm.handleSubmit(onAdminSubmit)} className="space-y-5">
                    <FormField
                      control={adminForm.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <Label>Username</Label>
                          <FormControl>
                            <Input placeholder="admin" className="bg-muted/50 border-transparent focus-visible:bg-background" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={adminForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <Label>Password</Label>
                          <FormControl>
                            <Input type="password" placeholder="••••••••" className="bg-muted/50 border-transparent focus-visible:bg-background" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="submit" className="w-full" disabled={loginMutation.isPending}>
                      {loginMutation.isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Signing in...</> : "Sign in"}
                    </Button>
                  </form>
                </Form>
              </div>
            </TabsContent>

            <TabsContent value="student">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-foreground">Student sign in</h2>
                <p className="mt-1 text-sm text-muted-foreground">Access your room and payment information</p>
              </div>
              <div className="mt-6">
                <Form {...studentForm}>
                  <form onSubmit={studentForm.handleSubmit(onStudentSubmit)} className="space-y-5">
                    <FormField
                      control={studentForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <Label>Email address</Label>
                          <FormControl>
                            <Input type="email" placeholder="you@example.com" className="bg-muted/50 border-transparent focus-visible:bg-background" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={studentForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <Label>Password</Label>
                          <FormControl>
                            <Input type="password" placeholder="••••••••" className="bg-muted/50 border-transparent focus-visible:bg-background" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="submit" className="w-full" disabled={studentLoginMutation.isPending}>
                      {studentLoginMutation.isPending ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Signing in...</> : "Sign in"}
                    </Button>
                  </form>
                </Form>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <div className="hidden lg:block relative w-0 flex-1 bg-muted">
        <div className="absolute inset-0 h-full w-full bg-sidebar flex items-center justify-center p-12">
          <div className="max-w-2xl text-center space-y-6">
            <div className="mx-auto w-24 h-24 bg-primary/20 rounded-full flex items-center justify-center mb-8">
              <Building2 className="w-12 h-12 text-primary" />
            </div>
            <h1 className="text-4xl font-bold text-white tracking-tight">Institutional Housing Management</h1>
            <p className="text-lg text-sidebar-foreground/70 leading-relaxed">
              A comprehensive platform for tracking students, managing room allocations, and overseeing payment statuses with precision and efficiency.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
