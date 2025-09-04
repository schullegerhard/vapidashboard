import { useState, useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { GoogleCalendarService } from '@/services/nango/googleCalendarService';
import { GoogleCalendarConnection } from '@/types/nango';

export const useGoogleCalendarIntegration = () => {
  const { toast } = useToast();
  const [calendarConnection, setCalendarConnection] = useState<GoogleCalendarConnection | null>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);

  const fetchConnectionStatus = useCallback(async () => {
    try {
      setLoading(true);
      const connection = await GoogleCalendarService.getGoogleCalendarConnection();
      setCalendarConnection(connection);
    } catch (error) {
      console.error('Error fetching Google Calendar connection status:', error);
      toast({
        title: "Error",
        description: "Failed to fetch Google Calendar connection status",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchConnectionStatus();
  }, [fetchConnectionStatus]);

  useEffect(() => {
    let pollInterval: NodeJS.Timeout;
    
    // Start polling when user is not connected but might be in the process
    if (!calendarConnection?.connected) {
      pollInterval = setInterval(async () => {
        try {
          const connection = await GoogleCalendarService.getGoogleCalendarConnection();
          if (connection?.connected && !calendarConnection?.connected) {
            setCalendarConnection(connection);
            setConnecting(false);
            toast({
              title: "Google Calendar Connected",
              description: "Successfully connected your Google Calendar account"
            });
          }
        } catch (error) {
          console.error('Error polling Google Calendar connection status:', error);
        }
      }, 2000);
    }

    return () => {
      if (pollInterval) {
        clearInterval(pollInterval);
      }
    };
  }, [calendarConnection?.connected, toast]);

  const connectGoogleCalendar = async () => {
    try {
      setConnecting(true);
      await GoogleCalendarService.connectGoogleCalendar();
      
      // Remove loading state after popup opens (short delay)
      setTimeout(() => {
        setConnecting(false);
      }, 1500);
    } catch (error) {
      console.error('Error connecting Google Calendar:', error);
      toast({
        title: "Connection Failed",
        description: error instanceof Error ? error.message : "Failed to connect Google Calendar",
        variant: "destructive"
      });
      setConnecting(false);
    }
  };

  const disconnectGoogleCalendar = async () => {
    try {
      setConnecting(true);
      await GoogleCalendarService.disconnectGoogleCalendar();
      await fetchConnectionStatus();
      toast({
        title: "Google Calendar Disconnected",
        description: "Successfully disconnected your Google Calendar account"
      });
    } catch (error) {
      console.error('Error disconnecting Google Calendar:', error);
      toast({
        title: "Disconnection Failed",
        description: error instanceof Error ? error.message : "Failed to disconnect Google Calendar",
        variant: "destructive"
      });
    } finally {
      setConnecting(false);
    }
  };

  return {
    calendarConnection,
    loading,
    connecting,
    connectGoogleCalendar,
    disconnectGoogleCalendar,
    refetchConnection: fetchConnectionStatus
  };
};