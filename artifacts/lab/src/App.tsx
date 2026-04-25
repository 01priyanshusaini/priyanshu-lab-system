import { Switch, Route } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthGuard } from "@/components/AuthGuard";
import { AppLayout } from "@/components/layout/AppLayout";
import { Toaster } from "@/components/ui/toaster";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false },
  },
});

import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Patients from "@/pages/patients";
import PatientDetail from "@/pages/patient-detail";
import Tests from "@/pages/tests";
import Visits from "@/pages/visits";
import VisitDetail from "@/pages/visit-detail";
import Bills from "@/pages/bills";
import BillDetail from "@/pages/bill-detail";
import Reports from "@/pages/reports";
import ReportDetail from "@/pages/report-detail";
import Settings from "@/pages/settings";
import Backup from "@/pages/backup";
import NotFound from "@/pages/not-found";

function ProtectedRoutes() {
  return (
    <AuthGuard>
      <AppLayout>
        <Switch>
          <Route path="/" component={Dashboard} />
          <Route path="/patients" component={Patients} />
          <Route path="/patients/:id" component={PatientDetail} />
          <Route path="/tests" component={Tests} />
          <Route path="/visits" component={Visits} />
          <Route path="/visits/:id" component={VisitDetail} />
          <Route path="/bills" component={Bills} />
          <Route path="/bills/:id" component={BillDetail} />
          <Route path="/reports" component={Reports} />
          <Route path="/reports/:id" component={ReportDetail} />
          <Route path="/settings" component={Settings} />
          <Route path="/backup" component={Backup} />
          <Route component={NotFound} />
        </Switch>
      </AppLayout>
    </AuthGuard>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
        <Switch>
          <Route path="/login" component={Login} />
          <Route component={ProtectedRoutes} />
        </Switch>
        <Toaster />
      </ThemeProvider>
    </QueryClientProvider>
  );
}