import React from 'react';
import { useGoogleCalendarIntegration } from '@/hooks/nangohook/useGoogleCalendarIntegration';
import IntegrationCard from './IntegrationCard';
import { Calendar } from 'lucide-react';

const GoogleCalendarIntegration = () => {
  const { 
    calendarConnection, 
    loading, 
    connecting, 
    connectGoogleCalendar, 
    disconnectGoogleCalendar 
  } = useGoogleCalendarIntegration();

  if (loading) {
    return (
      <div className="flex items-center justify-center p-6">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <IntegrationCard
        title="Google Calendar"
        description="Connect your Google Calendar to manage events and schedules"
        icon={<img src="/google-calendar.svg" alt="Google Calendar" className="h-8 w-8" />}
        connected={calendarConnection?.connected || false}
        connecting={connecting}
        connectionId={calendarConnection?.connection_id}
        connectedAt={calendarConnection?.connectedAt}
        onConnect={connectGoogleCalendar}
        onDisconnect={disconnectGoogleCalendar}
        buttonColor="bg-blue-600"
        buttonHoverColor="hover:bg-blue-700"
      />
    </div>
  );
};

export default GoogleCalendarIntegration;