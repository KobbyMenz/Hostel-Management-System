import React from "react";
import { Link, useLocation } from "wouter";
import { LayoutDashboard, Users, DoorOpen, ArrowRightLeft, CreditCard, LogOut, Loader2 } from "lucide-react";
import { useGetMe } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";

export function Sidebar() {
  const [location, setLocation] = useLocation();
  const { data: user, isLoading } = useGetMe();

  const handleLogout = () => {
    localStorage.removeItem("hostel_token");
    window.location.href = "/login";
  };

  const navItems = [
    { icon: LayoutDashboard, label: "Dashboard", href: "/" },
    { icon: Users, label: "Students", href: "/students" },
    { icon: DoorOpen, label: "Rooms", href: "/rooms" },
    { icon: ArrowRightLeft, label: "Allocations", href: "/allocations" },
    { icon: CreditCard, label: "Payments", href: "/payments" },
  ];

  return (
    <div className="w-64 bg-sidebar text-sidebar-foreground border-r border-sidebar-border h-screen flex flex-col fixed left-0 top-0">
      <div className="p-6 border-b border-sidebar-border flex items-center gap-3">
        <div className="w-8 h-8 bg-primary rounded-md flex items-center justify-center text-primary-foreground font-bold shadow-sm">
          H
        </div>
        <h1 className="font-semibold text-lg tracking-tight">HostelAdmin</h1>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          return (
            <Link 
              key={item.href} 
              href={item.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-md transition-colors ${
                isActive 
                  ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium" 
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              }`}
            >
              <item.icon className={`w-5 h-5 ${isActive ? "text-primary" : ""}`} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-sidebar-border">
        {isLoading ? (
          <div className="flex items-center gap-3 px-3 py-2">
            <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Loading...</span>
          </div>
        ) : (
          <div className="mb-4 px-3">
            <p className="text-sm font-medium text-sidebar-foreground">{user?.username || "Admin"}</p>
            <p className="text-xs text-sidebar-foreground/60 capitalize">{user?.role || "Administrator"}</p>
          </div>
        )}
        <Button 
          variant="outline" 
          className="w-full justify-start gap-2 bg-transparent border-sidebar-border text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
          onClick={handleLogout}
        >
          <LogOut className="w-4 h-4" />
          Logout
        </Button>
      </div>
    </div>
  );
}
