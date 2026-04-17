import React from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";

import { AppLayout } from "@/components/layout/AppLayout";
import Login from "@/pages/Login";
import Dashboard from "@/pages/Dashboard";
import Students from "@/pages/Students";
import StudentDetail from "@/pages/StudentDetail";
import Rooms from "@/pages/Rooms";
import RoomDetail from "@/pages/RoomDetail";
import Allocations from "@/pages/Allocations";
import Payments from "@/pages/Payments";
import StudentPortal from "@/pages/StudentPortal";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient();

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />

      <Route path="/student/portal">
        <AppLayout>
          <StudentPortal />
        </AppLayout>
      </Route>

      <Route path="/">
        <AppLayout>
          <Dashboard />
        </AppLayout>
      </Route>
      <Route path="/dashboard">
        <AppLayout>
          <Dashboard />
        </AppLayout>
      </Route>
      <Route path="/students">
        <AppLayout>
          <Students />
        </AppLayout>
      </Route>
      <Route path="/students/:id">
        <AppLayout>
          <StudentDetail />
        </AppLayout>
      </Route>
      <Route path="/rooms">
        <AppLayout>
          <Rooms />
        </AppLayout>
      </Route>
      <Route path="/rooms/:id">
        <AppLayout>
          <RoomDetail />
        </AppLayout>
      </Route>
      <Route path="/allocations">
        <AppLayout>
          <Allocations />
        </AppLayout>
      </Route>
      <Route path="/payments">
        <AppLayout>
          <Payments />
        </AppLayout>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
