import React, { useState } from 'react';
import { AppSidebar, ApiKeyProvider } from "@/components/AppSidebar";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { useParams } from 'react-router-dom';
import KnowledgeBasesList from './KnowledgeBasesList';
import CreateKnowledgeBase from './CreateKnowledgeBase';
import KnowledgeBaseDetail from './KnowledgeBaseDetail';
import Files from './Files';
import UploadKnowledge from './UploadKnowledge';

type View = 'list' | 'create' | 'detail' | 'files';

const Knowledge = () => {
  const { id } = useParams();
  const [currentView, setCurrentView] = useState<View>('files'); // Default to files view
  const [selectedKnowledgeBaseId, setSelectedKnowledgeBaseId] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState<number>(0);

  // If there's an ID in the URL, show the upload page
  if (id) {
    return (
      <ApiKeyProvider>
        <SidebarProvider>
          <div className="flex h-screen w-full">
            <AppSidebar />
            <SidebarInset className="flex-1">
              <UploadKnowledge />
            </SidebarInset>
          </div>
        </SidebarProvider>
      </ApiKeyProvider>
    );
  }

  const handleCreateKnowledgeBase = () => {
    setCurrentView('create');
  };

  const handleBackToList = () => {
    setCurrentView('list');
    setSelectedKnowledgeBaseId(null);
    setRefreshTrigger(prev => prev + 1);
  };

  const handleKnowledgeBaseCreated = () => {
    setCurrentView('list');
    setRefreshTrigger(prev => prev + 1);
  };

  const handleViewKnowledgeBase = (knowledgeBaseId: string) => {
    setSelectedKnowledgeBaseId(knowledgeBaseId);
    setCurrentView('detail');
  };

  const renderCurrentView = () => {
    switch (currentView) {
      case 'files':
        return <Files />;
      case 'list':
        return (
          <KnowledgeBasesList 
            onCreateKnowledgeBase={handleCreateKnowledgeBase}
            onViewKnowledgeBase={handleViewKnowledgeBase}
            refreshTrigger={refreshTrigger}
          />
        );
      case 'create':
        return (
          <CreateKnowledgeBase 
            onBack={handleBackToList}
            onKnowledgeBaseCreated={handleKnowledgeBaseCreated}
          />
        );
      case 'detail':
        return selectedKnowledgeBaseId ? (
          <KnowledgeBaseDetail 
            knowledgeBaseId={selectedKnowledgeBaseId}
            onBack={handleBackToList}
          />
        ) : null;
      default:
        return <Files />;
    }
  };

  return (
    <ApiKeyProvider>
      <SidebarProvider>
        <div className="flex h-screen w-full">
          <AppSidebar />
          <SidebarInset className="flex-1">
            {renderCurrentView()}
          </SidebarInset>
        </div>
      </SidebarProvider>
    </ApiKeyProvider>
  );
};

export default Knowledge;