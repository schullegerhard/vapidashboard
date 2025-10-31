import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { VapiSyncService } from '@/services/vapiSyncService';

interface UseVapiSyncOptions {
  autoSync?: boolean;
  interval?: number; // in milliseconds
}

export function useVapiSync(options: UseVapiSyncOptions = {}) {
  const { autoSync = false, interval = 5 * 60 * 1000 } = options; // Default 5 minutes
  const queryClient = useQueryClient();
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);

  // Get sync status
  const { data: syncStatus } = useQuery({
    queryKey: ['vapiSyncStatus'],
    queryFn: () => VapiSyncService.getLastSyncStatus(),
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  // Manual sync function
  const syncNow = async () => {
    const result = await VapiSyncService.syncAllData();
    
    if (result.success) {
      setLastSyncTime(new Date().toISOString());
      
      // Invalidate all vapi-related queries to refetch data
      queryClient.invalidateQueries({ queryKey: ['vapi'] });
      queryClient.invalidateQueries({ queryKey: ['callLogs'] });
      queryClient.invalidateQueries({ queryKey: ['assistants'] });
      queryClient.invalidateQueries({ queryKey: ['vapiSyncStatus'] });
    }
    
    return result;
  };

  // Auto-sync effect
  useEffect(() => {
    if (!autoSync) return;

    // Sync immediately on mount
    syncNow();

    // Set up interval for periodic syncing
    const intervalId = setInterval(() => {
      syncNow();
    }, interval);

    return () => clearInterval(intervalId);
  }, [autoSync, interval]);

  return {
    syncNow,
    syncStatus,
    lastSyncTime: lastSyncTime || syncStatus?.lastSynced,
    isSyncing: false, // Could add this state if needed
  };
}
