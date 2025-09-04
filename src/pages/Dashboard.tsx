import { Routes, Route, Navigate } from "react-router-dom";
import { AppSidebar, ApiKeyProvider } from "@/components/AppSidebar";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { Dashboards, Overview } from "@/components/dashboard";
import Metrics from "@/components/dashboard/matrix/Metrics";
import CallLogs from "@/components/dashboard/callLogs/CallLogs";
import { DashboardRefreshProvider } from "@/contexts/DashboardRefreshContext";


const Dashboard = () => {
  return (
    <ApiKeyProvider>
      <DashboardRefreshProvider>
        <SidebarProvider>
          <div className="flex h-screen w-full">
            <AppSidebar />
            <SidebarInset className="flex-1">
              <main className="flex-1 overflow-auto">

                <Routes>
                  {/* Default dashboard route redirects to overview */}
                  <Route path="/" element={<Navigate to="/dashboard/overview" replace />} />
                  
                  {/* Dashboard sub-routes */}
                  <Route path="/overview" element={<Overview />} />
                  <Route path="/metrics" element={<Metrics />} />
                  <Route path="/call-logs" element={<CallLogs />} />
                  <Route path="/analytics" element={<Dashboards />} />
                  
                  {/* Fallback for any unmatched dashboard routes */}
                  <Route path="*" element={<Navigate to="/dashboard/overview" replace />} />
                </Routes>
              </main>
            </SidebarInset>
          </div>
        </SidebarProvider>
      </DashboardRefreshProvider>
    </ApiKeyProvider>
  );
};

export default Dashboard;