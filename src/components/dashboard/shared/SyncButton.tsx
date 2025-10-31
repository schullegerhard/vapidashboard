import { Button } from '@/components/ui/button';
import { RefreshCw, Database } from 'lucide-react';
import { useState } from 'react';
import { VapiSyncService } from '@/services/vapiSyncService';
import { toast } from 'sonner';

interface SyncButtonProps {
  disabled?: boolean;
}

export const SyncButton = ({ disabled }: SyncButtonProps) => {
  const [isSyncing, setIsSyncing] = useState(false);

  const handleSync = async () => {
    setIsSyncing(true);
    toast.info('Starting data sync...', {
      description: 'Fetching data from Vapi API'
    });

    try {
      const result = await VapiSyncService.syncAllData();
      
      if (result.success) {
        toast.success('Data synced successfully!', {
          description: `Synced ${result.synced?.vapi_calls || 0} calls, ${result.synced?.vapi_assistants || 0} assistants, ${result.synced?.clients || 0} clients`
        });
      } else {
        toast.error('Sync failed', {
          description: result.error || 'Unknown error occurred'
        });
      }
    } catch (error) {
      toast.error('Sync failed', {
        description: error instanceof Error ? error.message : 'Unknown error occurred'
      });
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={handleSync}
      disabled={disabled || isSyncing}
      className="gap-2"
    >
      {isSyncing ? (
        <RefreshCw className="h-4 w-4 animate-spin" />
      ) : (
        <Database className="h-4 w-4" />
      )}
      {isSyncing ? 'Syncing...' : 'Sync Data'}
    </Button>
  );
};
