import { supabase } from '@/integrations/supabase/client';

export class VapiSyncService {
  static async syncAllData(): Promise<{
    success: boolean;
    synced?: {
      vapi_assistants: number;
      vapi_calls: number;
      clients: number;
      calls: number;
      transcripts: number;
      call_analysis: number;
    };
    error?: string;
    timestamp?: string;
  }> {
    try {
      console.log('Triggering Vapi data sync...');
      
      const { data, error } = await supabase.functions.invoke('sync-vapi-data', {
        body: {},
      });

      if (error) {
        console.error('Error invoking sync function:', error);
        throw error;
      }

      console.log('Sync completed:', data);
      return data;
    } catch (error) {
      console.error('Error syncing Vapi data:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  }

  static async getLastSyncStatus(): Promise<{
    lastSynced?: string;
    recordCount?: {
      vapi_calls: number;
      vapi_assistants: number;
      clients: number;
      calls: number;
    };
  }> {
    try {
      // Get record counts from database
      const [callsCount, assistantsCount, clientsCount, normalizedCallsCount] = await Promise.all([
        supabase.from('vapi_calls').select('id', { count: 'exact', head: true }),
        supabase.from('vapi_assistants').select('id', { count: 'exact', head: true }),
        supabase.from('clients').select('client_id', { count: 'exact', head: true }),
        supabase.from('calls').select('call_id', { count: 'exact', head: true }),
      ]);

      // Get latest timestamp from vapi_calls
      const { data: latestCall } = await supabase
        .from('vapi_calls')
        .select('updated_at')
        .order('updated_at', { ascending: false })
        .limit(1)
        .single();

      return {
        lastSynced: latestCall?.updated_at,
        recordCount: {
          vapi_calls: callsCount.count || 0,
          vapi_assistants: assistantsCount.count || 0,
          clients: clientsCount.count || 0,
          calls: normalizedCallsCount.count || 0,
        },
      };
    } catch (error) {
      console.error('Error getting sync status:', error);
      return {};
    }
  }
}
