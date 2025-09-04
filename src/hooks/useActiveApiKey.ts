// Simplified hook without API key context
import { useVapiApiKeys } from '@/hooks/useVapiApiKey';
import { useUserApiKeys } from '@/hooks/useUserApiKeys';
import { useAuth } from '@/hooks/useAuth';
import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

// Hook to get API keys granted to the current user with actual API key values
function useGrantedApiKeys() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['grantedApiKeys', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];
      
      const { data, error } = await supabase
        .from('user_api_access')
        .select('*')
        .eq('granted_to_user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Error fetching granted API keys:', error);
        return [];
      }
      
      // Transform to match the expected format with API key details
      return data?.map(access => ({
        id: access.id,
        api_key_id: access.api_key_id,
        api_key: access.api_key,
        organization_name: access.organization_name,
        created_at: access.created_at,
        active: access.active
      })) || [];
    },
    enabled: !!user?.id,
  });
}

export function useActiveApiKey() {
  // Return null since we don't have API key context anymore
  const activeApiKey = null;
  const { user } = useAuth();
  const { data: userApiKeys } = useVapiApiKeys();
  const { data: grantedApiKeys } = useGrantedApiKeys();

  // If user has manually selected an API key, use that
  if (activeApiKey) {
    return activeApiKey.api_key || activeApiKey;
  }

  // Otherwise, automatically select the best available API key
  const autoSelectedKey = useMemo(() => {
    // Priority 1: Active API key from granted keys
    const activeGrantedKey = grantedApiKeys?.find(key => key.active);
    if (activeGrantedKey) {
      console.log('Using active granted API key:', activeGrantedKey.api_key);
      return activeGrantedKey.api_key;
    }

    // Priority 2: Any granted API keys
    if (grantedApiKeys && grantedApiKeys.length > 0) {
      console.log('Using granted API key:', grantedApiKeys[0].api_key);
      return grantedApiKeys[0].api_key;
    }

    // Priority 3: User's own API keys
    if (userApiKeys && userApiKeys.length > 0) {
      console.log('Using user\'s own API key:', userApiKeys[0].api_key);
      return userApiKeys[0].api_key;
    }

    return null;
  }, [grantedApiKeys, userApiKeys]);

  return autoSelectedKey;
}