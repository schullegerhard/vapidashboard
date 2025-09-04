import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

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
      
      if (error) {
        throw error;
      }
      
      return data as VapiApiKey[] | null;
    },
  });
}

export function useSaveVapiApiKey() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ apiKey, organizationName }: { apiKey: string; organizationName?: string }) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Fetch organization ID from Vapi API
      let organizationId: string | null = null;
      try {
        // Try organization endpoint first
        let response = await fetch('https://api.vapi.ai/organization', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json',
          },
        });

        if (response.ok) {
          const orgData = await response.json();
          if (orgData && orgData.id) {
            organizationId = orgData.id;
          }
        } else {
          // Fallback to assistants endpoint if organization endpoint fails
          response = await fetch('https://api.vapi.ai/assistant', {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${apiKey}`,
              'Content-Type': 'application/json',
            },
          });

          if (response.ok) {
            const assistants = await response.json();
            if (assistants && assistants.length > 0 && assistants[0].orgId) {
              organizationId = assistants[0].orgId;
            }
          }
        }
      } catch (error) {
        console.warn('Could not fetch organization ID:', error);
      }

      // Always insert new key (allow multiple organizations)
      const { data, error } = await supabase
        .from('vapi_api_keys')
        .insert({ 
          user_id: user.id, 
          api_key: apiKey,
          organization_name: organizationName,
          organization_id: organizationId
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
        description: "Organization added successfully",
      });
    },
    onError: (error) => {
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
        description: "Organization deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to delete organization: ${error.message}`,
        variant: "destructive",
      });
    },
  });
}
