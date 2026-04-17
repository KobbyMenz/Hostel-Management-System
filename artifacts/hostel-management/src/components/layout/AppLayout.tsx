import React, { useEffect } from "react";
import { useLocation } from "wouter";
import { Sidebar } from "./Sidebar";
import { useGetMe } from "@workspace/api-client-react";
import { Loader2 } from "lucide-react";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const token = typeof window !== "undefined" ? localStorage.getItem("hostel_token") : null;

  useEffect(() => {
    if (!token && location !== "/login") {
      setLocation("/login");
    }
  }, [token, location, setLocation]);

  const { isLoading, isError } = useGetMe({
    query: {
      enabled: !!token && location !== "/login",
      retry: false,
    }
  });

  useEffect(() => {
    if (isError) {
      localStorage.removeItem("hostel_token");
      if (location !== "/login") {
        setLocation("/login");
      }
    }
  }, [isError, location, setLocation]);

  if (location === "/login") {
    return <>{children}</>;
  }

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
