import React, { useState } from 'react';
import { AppSidebar, ApiKeyProvider } from "@/components/AppSidebar";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import CampaignsList from './CampaignsList';
import CreateCampaign from './CreateCampaign';

type View = 'list' | 'create';

const Outbound = () => {
  const [currentView, setCurrentView] = useState<View>('list');
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  const handleCreateCampaign = () => {
    setCurrentView('create');
  };

  const handleBackToList = () => {
    setCurrentView('list');
    // Trigger refresh when returning from create view
    setRefreshTrigger(prev => prev + 1);
  };

  const handleCampaignCreated = () => {
    // After creating a campaign, go back to the list and refresh
    setCurrentView('list');
    // Trigger refresh immediately when returning from create view
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <ApiKeyProvider>
      <SidebarProvider>
        <div className="flex h-screen w-full">
          <AppSidebar />
          <SidebarInset className="flex-1">
            {currentView === 'list' ? (
              <CampaignsList
                onCreateCampaign={handleCreateCampaign} 
                refreshTrigger={refreshTrigger}
              />
            ) : (
              <CreateCampaign 
                onBack={handleBackToList}
                onCampaignCreated={handleCampaignCreated}
              />
            )}
          </SidebarInset>
        </div>
      </SidebarProvider>
    </ApiKeyProvider>
  );
};

export default Outbound;