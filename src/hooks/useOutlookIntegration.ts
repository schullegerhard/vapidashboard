import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/use-toast';
import { OutlookService } from '@/services/nango/outlookService';
import { OutlookConnection } from '@/types/nango';

export const useOutlookIntegration = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [outlookConnection, setOutlookConnection] = useState<OutlookConnection | null>(null);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);

  const fetchConnectionStatus = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    try {
      const connection = await OutlookService.getOutlookConnection();
      setOutlookConnection(connection);
    } catch (error) {
      console.error('Error fetching Outlook connection status:', error);
      toast({
        title: "Error",
        description: "Failed to fetch Outlook connection status",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    fetchConnectionStatus();
  }, [fetchConnectionStatus]);

  // Polling for connection status when connecting
  useEffect(() => {
    let pollInterval: NodeJS.Timeout;
    let pollTimeouts: NodeJS.Timeout;

    if (connecting && !outlookConnection?.connected) {
      pollInterval = setInterval(async () => {
        try {
          const connection = await OutlookService.getOutlookConnection();
          if (connection?.connected && !outlookConnection?.connected) {
            setOutlookConnection(connection);
            setConnecting(false);
            toast({
              title: "Outlook Connected",
              description: "Successfully connected your Outlook account"
            });
          }
        } catch (error) {
          console.error('Error polling Outlook connection status:', error);
        }
      }, 2000);

      // Stop polling after 60 seconds
      pollTimeouts = setTimeout(() => {
        setConnecting(false);
        toast({
          title: "Connection Timeout",
          description: "Outlook connection attempt timed out. Please try again.",
          variant: "destructive"
        });
      }, 60000);
    }

    return () => {
      if (pollInterval) {
        clearInterval(pollInterval);
      }
      if (pollTimeouts) {
        clearTimeout(pollTimeouts);
      }
    };
  }, [connecting, outlookConnection?.connected, toast]);

  const connectOutlook = async () => {
    try {
      setConnecting(true);
      await OutlookService.connectOutlook();

      // Set a minimum connecting time for UX
      setTimeout(() => {
        setConnecting(false);
      }, 1500);
    } catch (error) {
      console.error('Error connecting Outlook:', error);
      toast({
        title: "Connection Failed",
        description: error instanceof Error ? error.message : "Failed to connect Outlook",
        variant: "destructive"
      });
      setConnecting(false);
    }
  };

  const disconnectOutlook = async () => {
    try {
      setConnecting(true);
      await OutlookService.disconnectOutlook();
      await fetchConnectionStatus();
      toast({
        title: "Outlook Disconnected",
        description: "Successfully disconnected your Outlook account"
      });
    } catch (error) {
      console.error('Error disconnecting Outlook:', error);
      toast({
        title: "Disconnection Failed",
        description: error instanceof Error ? error.message : "Failed to disconnect Outlook",
        variant: "destructive"
      });
    } finally {
      setConnecting(false);
    }
  };

  return {
    outlookConnection,
    loading,
    connecting,
    connectOutlook,
    disconnectOutlook,
    refetchConnection: fetchConnectionStatus
  };
};