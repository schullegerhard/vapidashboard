import React from 'react';
import { useOutlookIntegration } from '@/hooks/useOutlookIntegration';
import IntegrationCard from './IntegrationCard';

const OutlookIntegration: React.FC = () => {
  const {
    outlookConnection,
    loading,
    connecting,
    connectOutlook,
    disconnectOutlook,
  } = useOutlookIntegration();

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <IntegrationCard
        title="Outlook"
        description="Access and manage your Outlook emails"
        icon={<img src="/outlook.svg" alt="Outlook" className="h-8 w-8" />}
        connected={!!outlookConnection?.connected}
        connecting={connecting}
        connectionId={outlookConnection?.connectionId}
        connectedAt={outlookConnection?.connectedAt}
        onConnect={connectOutlook}
        onDisconnect={disconnectOutlook}
        buttonColor="bg-blue-600"
        buttonHoverColor="hover:bg-blue-700"
      />
    </div>
  );
};

export default OutlookIntegration;