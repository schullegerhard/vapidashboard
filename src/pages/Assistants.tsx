import { useState } from 'react';
import { AppSidebar } from "@/components/AppSidebar";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import VapiAssistanceLayout from '@/components/assistants/VapiAssistanceLayout';

const Assistants = () => {
  const [isVapiSidebarCollapsed, setIsVapiSidebarCollapsed] = useState(false);

  const toggleVapiSidebar = () => {
    setIsVapiSidebarCollapsed(!isVapiSidebarCollapsed);
  };

  return (
    <SidebarProvider defaultOpen={false}>
      <div className="flex h-screen w-full">
        <AppSidebar />
        <SidebarInset className="flex-1">
        <VapiAssistanceLayout 
          isCollapsed={isVapiSidebarCollapsed}
          onToggle={toggleVapiSidebar}
        />
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
};

export default Assistants;