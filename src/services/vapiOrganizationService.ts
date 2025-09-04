import { VapiApiKeyService } from './vapiApiKeyService';

export interface VapiOrganization {
  orgId: string;
  name?: string;
}

export class VapiOrganizationService {
  static async getOrganizationInfo(): Promise<VapiOrganization | null> {
    try {
      const apiKey = await VapiApiKeyService.getVapiApiKey();
      
      if (!apiKey) {
        return null;
      }

      // Try to get organization info by fetching assistants (which includes orgId)
      const response = await fetch('https://api.vapi.ai/assistant', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        console.error('Failed to fetch organization info:', response.statusText);
        return null;
      }

      const assistants = await response.json();
      
      // Extract orgId from the first assistant if available
      if (assistants && assistants.length > 0 && assistants[0].orgId) {
        return {
          orgId: assistants[0].orgId,
          name: `Organization ${assistants[0].orgId.slice(0, 8)}`, // Fallback name
        };
      }

      // If no assistants, try to get info from calls
      const callsResponse = await fetch('https://api.vapi.ai/call?limit=1', {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      });

      if (callsResponse.ok) {
        const calls = await callsResponse.json();
        if (calls && calls.length > 0 && calls[0].orgId) {
          return {
            orgId: calls[0].orgId,
            name: `Organization ${calls[0].orgId.slice(0, 8)}`, // Fallback name
          };
        }
      }

      return null;
    } catch (error) {
      console.error('Error fetching organization info:', error);
      return null;
    }
  }
}