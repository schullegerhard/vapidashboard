import { VapiApiKeyService } from './vapiApiKeyService';

export interface VapiAssistant {
  id: string;
  name?: string;
  model?: {
    provider: string;
    model: string;
    messages?: Array<{
      role: string;
      content: string;
    }>;
    tools?: any[];
    toolIds?: string[];
  };
  voice?: {
    provider: string;
    voiceId: string;
  };
  transcriber?: {
    provider: string;
    language: string;
  };
  metadata?: {
    type?: string;
    [key: string]: any;
  };
  firstMessage?: string;
  firstMessageMode?: string;
  silenceTimeoutSeconds?: number;
  maxDurationSeconds?: number;
  backgroundSound?: string;
  endCallMessage?: string;
  endCallPhrases?: string[];
  voicemailMessage?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateAssistantParams {
  name: string;
  model?: {
    provider: string;
    model: string;
    messages?: Array<{
      role: string;
      content: string;
    }>;
    toolIds?: string[];
  };
  voice?: {
    provider: string;
    voiceId: string;
  };
  transcriber?: {
    provider: string;
    language: string;
  };
  firstMessage?: string;
  firstMessageMode?: string;
  silenceTimeoutSeconds?: number;
  maxDurationSeconds?: number;
  backgroundSound?: string;
  endCallMessage?: string;
  endCallPhrases?: string[];
  voicemailMessage?: string;
  metadata?: any;
}

class VapiAssistantService {
  private readonly baseUrl = 'https://api.vapi.ai';

  private async makeRequest(endpoint: string, options: RequestInit = {}) {
    const apiKey = await VapiApiKeyService.getVapiApiKey();
    
    if (!apiKey) {
      throw new Error('Vapi API key not configured. Please set your API key in Settings.');
    }

    const url = `${this.baseUrl}${endpoint}`;
    
    const response = await fetch(url, {
      ...options,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`VAPI API Error (${response.status}): ${errorText}`);
    }

    return response.json();
  }

  async listAssistants(): Promise<VapiAssistant[]> {
    return this.makeRequest('/assistant');
  }

  async getAssistant(id: string): Promise<VapiAssistant> {
    return this.makeRequest(`/assistant/${id}`);
  }

  async createAssistant(params: CreateAssistantParams): Promise<VapiAssistant> {
    return this.makeRequest('/assistant', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  async updateAssistant(id: string, params: Partial<CreateAssistantParams>): Promise<VapiAssistant> {
    return this.makeRequest(`/assistant/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(params),
    });
  }

  async deleteAssistant(id: string): Promise<void> {
    return this.makeRequest(`/assistant/${id}`, {
      method: 'DELETE',
    });
  }
}

export const vapiAssistantService = new VapiAssistantService();