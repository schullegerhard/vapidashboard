import { supabase } from '@/integrations/supabase/client';

export class VapiApiKeyService {
  static async getVapiApiKey(): Promise<string | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        return null;
      }

      // Priority 1: Check for ACTIVE granted/user-selected API key in user_api_access
      const { data: grantedAccess, error: grantedError } = await supabase
        .from('user_api_access')
        .select('api_key')
        .eq('granted_to_user_id', user.id)
        .eq('active', true)
        .order('updated_at', { ascending: false })
        .maybeSingle();

      if (grantedError) {
        console.error('Error fetching active granted API key:', grantedError);
      } else if (grantedAccess?.api_key) {
        console.log('Using ACTIVE API key from user_api_access table');
        return grantedAccess.api_key;
      }

      // Priority 2: Check user's own API keys in vapi_api_keys table
      const { data, error } = await supabase
        .from('vapi_api_keys')
        .select('api_key')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      
      if (error) {
        console.error('Error fetching user API key:', error);
        return null;
      }
      
      if (data?.api_key) {
        console.log('Using user\'s own API key from vapi_api_keys table');
      }
      
      return data?.api_key || null;
    } catch (error) {
      console.error('Error in getVapiApiKey:', error);
      return null;
    }
  }

  static async setVapiApiKey(apiKey: string): Promise<void> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error('User not authenticated');
      }

      // First try to update existing key
      const { data: existingKey } = await supabase
        .from('vapi_api_keys')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (existingKey) {
        // Update existing key
        const { error } = await supabase
          .from('vapi_api_keys')
          .update({ api_key: apiKey })
          .eq('user_id', user.id);
        
        if (error) throw error;
      } else {
        // Insert new key
        const { error } = await supabase
          .from('vapi_api_keys')
          .insert({ user_id: user.id, api_key: apiKey });
        
        if (error) throw error;
      }
    } catch (error) {
      console.error('Error setting API key:', error);
      throw error;
    }
  }

  static async deleteVapiApiKey(): Promise<void> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error('User not authenticated');
      }

      const { error } = await supabase
        .from('vapi_api_keys')
        .delete()
        .eq('user_id', user.id);
      
      if (error) throw error;
    } catch (error) {
      console.error('Error deleting API key:', error);
      throw error;
    }
  }
}