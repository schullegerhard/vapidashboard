import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

export function useUserApiKeys(userId?: string) {
  return useQuery({
    queryKey: ['userApiKeys', userId],
    queryFn: async () => {
      if (!userId) return null;
      
      const { data, error } = await supabase
        .from('vapi_api_keys')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      
      if (error) {
        throw error;
      }
      
      return data;
    },
    enabled: !!userId,
  });
}

export function useGrantApiKeyAccess() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ 
      apiKeyId, 
      grantToUserId 
    }: { 
      apiKeyId: string; 
      grantToUserId: string; 
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error('User not authenticated');
      }

      // First, get the API key details to store in the access table
      const { data: apiKeyData, error: apiKeyError } = await supabase
        .from('vapi_api_keys')
        .select('api_key, organization_name')
        .eq('id', apiKeyId)
        .single();

      if (apiKeyError) {
        throw new Error(`Failed to fetch API key details: ${apiKeyError.message}`);
      }

      const { data, error } = await supabase
        .from('user_api_access')
        .insert({
          granted_by_user_id: user.id,
          granted_to_user_id: grantToUserId,
          api_key_id: apiKeyId,
          api_key: apiKeyData.api_key,
          organization_name: apiKeyData.organization_name
        })
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: (_data, variables) => {
      // Optimistically update cache so UI reflects immediately
      queryClient.setQueryData<Record<string, string[]>>(['userApiAccess'], (prev) => {
        const map = { ...(prev || {}) };
        const userId = variables.grantToUserId;
        const apiKeyId = variables.apiKeyId;
        const set = new Set([...(map[userId] || []), apiKeyId]);
        map[userId] = Array.from(set);
        return map;
      });
      queryClient.invalidateQueries({ queryKey: ['userApiAccess'] });
      queryClient.invalidateQueries({ queryKey: ['allUsers'] });
      queryClient.invalidateQueries({ queryKey: ['vapiApiKeys'] });
      queryClient.invalidateQueries({ queryKey: ['grantedApiKeys'] });
      toast({
        title: "Success",
        description: "API key access granted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to grant access: ${error.message}`,
        variant: "destructive",
      });
    },
  });
}

export function useRevokeApiKeyAccess() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ 
      apiKeyId, 
      revokeFromUserId 
    }: { 
      apiKeyId: string; 
      revokeFromUserId: string; 
    }) => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error('User not authenticated');
      }

      const { error } = await supabase
        .from('user_api_access')
        .delete()
        .eq('granted_by_user_id', user.id)
        .eq('granted_to_user_id', revokeFromUserId)
        .eq('api_key_id', apiKeyId);
      
      if (error) throw error;
    },
    onSuccess: (_data, variables) => {
      // Optimistically update cache so UI reflects immediately
      queryClient.setQueryData<Record<string, string[]>>(['userApiAccess'], (prev) => {
        const map = { ...(prev || {}) };
        const userId = variables.revokeFromUserId;
        const apiKeyId = variables.apiKeyId;
        const remaining = (map[userId] || []).filter((id) => id !== apiKeyId);
        map[userId] = remaining;
        return map;
      });
      queryClient.invalidateQueries({ queryKey: ['userApiAccess'] });
      queryClient.invalidateQueries({ queryKey: ['allUsers'] });
      queryClient.invalidateQueries({ queryKey: ['vapiApiKeys'] });
      queryClient.invalidateQueries({ queryKey: ['grantedApiKeys'] });
      toast({
        title: "Success",
        description: "API key access revoked successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to revoke access: ${error.message}`,
        variant: "destructive",
      });
    },
  });
}

export function useUserApiAccess() {
  return useQuery({
    queryKey: ['userApiAccess'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_api_access')
        .select(`
          *,
          api_key:vapi_api_keys!api_key_id(*)
        `);
      
      if (error) {
        throw error;
      }
      
      // Transform data to match the expected format
      const accessMap: Record<string, string[]> = {};
      data?.forEach((access) => {
        if (!accessMap[access.granted_to_user_id]) {
          accessMap[access.granted_to_user_id] = [];
        }
        accessMap[access.granted_to_user_id].push(access.api_key_id);
      });
      
      return accessMap;
    },
  });
}