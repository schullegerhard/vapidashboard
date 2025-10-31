import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './useAuth';
import { useToast } from './use-toast';
import { supabase } from '@/integrations/supabase/client';

interface VapiApiKey {
  id: string;
  user_id: string;
  api_key: string;
  organization_name?: string;
  organization_id?: string;
  created_at: string;
  updated_at: string;
}

export function useVapiApiKeys() {
  return useQuery({
    queryKey: ['vapiApiKeys'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('vapi_api_keys')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as VapiApiKey[];
    },
  });
}

export function useSaveVapiApiKey() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async ({ apiKey, organizationName }: { apiKey: string; organizationName?: string }) => {
      const userId = 'bypass-user';
      const { data, error } = await supabase
        .from('vapi_api_keys')
        .insert({
          user_id: userId,
          api_key: apiKey,
          organization_name: organizationName,
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vapiApiKeys'] });
      toast({
        title: "Success",
        description: "API key saved successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: `Failed to save API key: ${error.message}`,
        variant: "destructive",
      });
    },
  });
}

export function useDeleteVapiApiKey() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('vapi_api_keys')
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vapiApiKeys'] });
      toast({
        title: "Success",
        description: "API key deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: `Failed to delete API key: ${error.message}`,
        variant: "destructive",
      });
    },
  });
}