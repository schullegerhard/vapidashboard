import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { AppSidebar, ApiKeyProvider } from '@/components/AppSidebar';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { Button } from '@/components/ui/button';
import GoogleCalendarIntegration from '@/components/integrations/GoogleCalendarIntegration';
import OutlookIntegration from '@/components/integrations/OutlookIntegration';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const Integrations = () => {
  const [refreshKey, setRefreshKey] = useState(0);

  const handleRefresh = () => {
    setRefreshKey(prev => prev + 1);
  };

  return (
    <ApiKeyProvider>
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <div className="container mx-auto p-6">
            <div className="mb-8 flex items-start justify-between">
              <div>
                <h1 className="text-3xl font-bold tracking-tight">Integrations</h1>
                <p className="text-muted-foreground">
                  Connect your favorite apps and services to streamline your workflow.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                className="flex items-center gap-2"
              >
                <RefreshCw className="h-4 w-4" />
                Refresh
              </Button>
            </div>
            
            <div className="space-y-6" key={refreshKey}>
              <div className="w-full">
                <GoogleCalendarIntegration />
              </div>
              <div className="w-full">
                <OutlookIntegration />
              </div>
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </ApiKeyProvider>
  );
};

export default Integrations;