import { supabase } from '@/integrations/supabase/client';

export class VapiApiKeyService {
  static async getVapiApiKey(): Promise<string | null> {
    const { data, error } = await supabase
      .from('vapi_api_keys')
      .select('api_key')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error('Error fetching API key:', error);
      return null;
    }

    return data?.api_key || null;
  }

  static async setVapiApiKey(apiKey: string): Promise<void> {
    const userId = 'bypass-user';
    const { error } = await supabase
      .from('vapi_api_keys')
      .insert({
        user_id: userId,
        api_key: apiKey,
      });

    if (error) {
      throw error;
    }
  }

  static async deleteVapiApiKey(): Promise<void> {
    const { error } = await supabase
      .from('vapi_api_keys')
      .delete()
      .eq('user_id', 'bypass-user');

    if (error) {
      throw error;
    }
  }
}