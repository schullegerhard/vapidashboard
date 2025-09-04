import { useState } from 'react';
import { AppSidebar, ApiKeyProvider } from "@/components/AppSidebar";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import VapiAssistanceLayout from '@/components/assistants/VapiAssistanceLayout';

const Assistants = () => {
  const [isVapiSidebarCollapsed, setIsVapiSidebarCollapsed] = useState(false);

  const toggleVapiSidebar = () => {
    setIsVapiSidebarCollapsed(!isVapiSidebarCollapsed);
  };

  return (
    <ApiKeyProvider>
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
    </ApiKeyProvider>
  );
};

export default Assistants;