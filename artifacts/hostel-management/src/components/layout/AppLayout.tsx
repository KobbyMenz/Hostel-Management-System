import React, { useEffect } from "react";
import { useLocation } from "wouter";
import { Sidebar } from "./Sidebar";
import { useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { Loader2 } from "lucide-react";

const STUDENT_PATHS = ["/student/portal"];
const PUBLIC_PATHS = ["/login"];

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const token = typeof window !== "undefined" ? localStorage.getItem("hostel_token") : null;

  useEffect(() => {
    if (!token && !PUBLIC_PATHS.includes(location)) {
      setLocation("/login");
    }
  }, [token, location, setLocation]);

  const isPublic = PUBLIC_PATHS.includes(location);
  const isStudentPortal = STUDENT_PATHS.some((p) => location.startsWith(p));

  const { data: user, isLoading, isError } = useGetMe({
    query: {
      queryKey: getGetMeQueryKey(),
      enabled: !!token && !isPublic,
      retry: false,
    },
  });

  useEffect(() => {
    if (isError) {
      localStorage.removeItem("hostel_token");
      if (!isPublic) {
        setLocation("/login");
      }
    }
  }, [isError, isPublic, setLocation]);

  useEffect(() => {
    if (!user || isLoading) return;
    if (user.role === "student" && !isStudentPortal) {
      setLocation("/student/portal");
    }
    if (user.role === "admin" && isStudentPortal) {
      setLocation("/");
    }
  }, [user, isLoading, isStudentPortal, setLocation]);

  if (isPublic || isStudentPortal) {
    return <>{children}</>;
  }

  if (!token) return null;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex">
      <Sidebar />
      <main className="flex-1 ml-64 min-w-0">
        <div className="p-8 max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
