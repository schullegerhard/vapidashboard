import { supabase } from '@/integrations/supabase/client';

export class VapiApiKeyService {
  static async getVapiApiKey(): Promise<string | null> {
    // Return the hardcoded Vapi private API key
    return '4956e580-d361-45de-ac4d-2ff107f798f1';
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