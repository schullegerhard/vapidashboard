import { supabase } from '@/integrations/supabase/client';
import { VapiApiKeyService } from '../vapiApiKeyService';

export interface VapiAssistant {
  id: string;
  orgId: string;
  createdAt: string;
  updatedAt: string;
  name?: string;
  model?: {
    messages?: Array<{
      content: string;
      role: 'assistant' | 'user' | 'system';
    }>;
    provider?: string;
    model?: string;
    tools?: any[];
    toolIds?: string[]; // Array of tool IDs for referencing pre-existing tools
    temperature?: number;
    maxTokens?: number;
    knowledgeBase?: {
      fileIds: string[];
      provider: string;
    };
  };
  voice?: {
    provider?: string;
    voiceId?: string;
    model?: string; // For ElevenLabs model selection
  };
  transcriber?: {
    provider?: string;
    language?: string;
    model?: string;
    confidenceThreshold?: number;
    enableUniversalStreamingApi?: boolean;
    formatTurns?: boolean;
    endOfTurnConfidenceThreshold?: number;
    minEndOfTurnSilenceWhenConfident?: number;
    wordFinalizationMaxWaitTime?: number;
    maxTurnSilence?: number;
    realtimeUrl?: string;
    wordBoost?: string[];
    endUtteranceSilenceThreshold?: number;
    disablePartialTranscripts?: boolean;
    fallbackPlan?: any;
  };
  tools?: VapiToolUnion[];
  firstMessage?: string;
  firstMessageInterruptionsEnabled?: boolean;
  firstMessageMode?: 'assistant-speaks-first' | 'assistant-speaks-first-with-model-generated-message' | 'assistant-waits-for-user';
  voicemailDetection?: any;
  clientMessages?: string[];
  serverMessages?: string[];
  silenceTimeoutSeconds?: number;
  maxDurationSeconds?: number;
  backgroundSound?: string;
  modelOutputInMessagesEnabled?: boolean;
  transportConfigurations?: any[];
  observabilityPlan?: any;
  credentials?: any[];
  hooks?: any[];
  voicemailMessage?: string;
  endCallMessage?: string;
  endCallPhrases?: string[];
  compliancePlan?: any;
  metadata?: Record<string, any>;
  backgroundSpeechDenoisingPlan?: any;
  artifactPlan?: any;
  messagePlan?: any;
  startSpeakingPlan?: any;
  stopSpeakingPlan?: any;
  monitorPlan?: any;
  credentialIds?: string[];
  server?: any;
  keypadInputPlan?: any;
  backgroundDenoisingEnabled?: boolean;
}

// Tool interfaces - Updated to match VAPI API structure
export interface VapiToolBase {
  id: string;
  orgId: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  description?: string;
}

export interface VapiFunctionTool extends VapiToolBase {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: {
      type: 'object';
      properties: Record<string, any>;
      required?: string[];
    };
  };
}

export interface VapiApiRequestTool extends VapiToolBase {
  type: 'apiRequest';
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  url: string;
  timeoutSeconds?: number;
  headers?: Record<string, string>;
  body?: Record<string, any>;
  messages?: Array<{
    contents?: Array<{
      type: string;
      text: string;
      language?: string;
    }>;
    type: string;
    blocking?: boolean;
    content?: string;
    conditions?: Array<{
      operator: string;
      param: string;
      value: string;
    }>;
  }>;
  backoffPlan?: {
    type: string;
    maxRetries?: number;
    baseDelaySeconds?: number;
  };
  variableExtractionPlan?: {
    schema?: Record<string, any>;
    aliases?: Array<{
      key: string;
      value: string;
    }>;
  };
}

export interface VapiDtmfTool extends VapiToolBase {
  type: 'dtmf';
}

export interface VapiEndCallTool extends VapiToolBase {
  type: 'endCall';
}

export interface VapiGhlTool extends VapiToolBase {
  type: 'ghl';
}

export interface VapiTransferCallTool extends VapiToolBase {
  type: 'transferCall';
}

export interface VapiBashTool extends VapiToolBase {
  type: 'bash';
}

export interface VapiComputerTool extends VapiToolBase {
  type: 'computer';
}

export interface VapiTextEditorTool extends VapiToolBase {
  type: 'textEditor';
}

export interface VapiQueryTool extends VapiToolBase {
  type: 'query';
}

export interface VapiGoogleCalendarCreateEventTool extends VapiToolBase {
  type: 'googleCalendarCreateEvent';
}

export interface VapiGoogleSheetsRowAppendTool extends VapiToolBase {
  type: 'googleSheetsRowAppend';
}

export interface VapiGoogleCalendarCheckAvailabilityTool extends VapiToolBase {
  type: 'googleCalendarCheckAvailability';
}

export interface VapiSlackSendMessageTool extends VapiToolBase {
  type: 'slackSendMessage';
}

export interface VapiSmsSendTool extends VapiToolBase {
  type: 'smsSend';
}

export interface VapiMcpTool extends VapiToolBase {
  type: 'mcp';
}

export interface VapiGoHighLevelCalendarAvailabilityTool extends VapiToolBase {
  type: 'goHighLevelCalendarAvailability';
}

export interface VapiGoHighLevelCalendarEventCreateTool extends VapiToolBase {
  type: 'goHighLevelCalendarEventCreate';
}

export interface VapiGoHighLevelContactCreateTool extends VapiToolBase {
  type: 'goHighLevelContactCreate';
}

export interface VapiGoHighLevelContactGetTool extends VapiToolBase {
  type: 'goHighLevelContactGet';
}

// Legacy tool interfaces for backward compatibility
export interface VapiMakeTool extends VapiToolBase {
  type: 'make';
  webhookUrl: string;
  headers?: Record<string, string>;
}

export interface VapiCalendlyTool extends VapiToolBase {
  type: 'calendly';
  calendlyUrl: string;
  eventType?: string;
}

export interface VapiEmailTool extends VapiToolBase {
  type: 'email';
  provider: 'sendgrid' | 'mailgun' | 'smtp';
  from: string;
  subject?: string;
  body?: string;
}

export type VapiToolUnion = 
  | VapiFunctionTool 
  | VapiApiRequestTool 
  | VapiDtmfTool
  | VapiEndCallTool
  | VapiGhlTool
  | VapiTransferCallTool
  | VapiBashTool
  | VapiComputerTool
  | VapiTextEditorTool
  | VapiQueryTool
  | VapiGoogleCalendarCreateEventTool
  | VapiGoogleSheetsRowAppendTool
  | VapiGoogleCalendarCheckAvailabilityTool
  | VapiSlackSendMessageTool
  | VapiSmsSendTool
  | VapiMcpTool
  | VapiGoHighLevelCalendarAvailabilityTool
  | VapiGoHighLevelCalendarEventCreateTool
  | VapiGoHighLevelContactCreateTool
  | VapiGoHighLevelContactGetTool
  | VapiMakeTool 
  | VapiCalendlyTool 
  | VapiEmailTool;

export interface CreateAssistantParams {
  name?: string;
  model?: VapiAssistant['model'];
  voice?: VapiAssistant['voice'];
  transcriber?: VapiAssistant['transcriber'];
  tools?: (VapiToolUnion | string)[];
  fileIds?: string[];
  firstMessage?: string;
  firstMessageInterruptionsEnabled?: boolean;
  firstMessageMode?: VapiAssistant['firstMessageMode'];
  voicemailDetection?: any;
  clientMessages?: string[];
  serverMessages?: string[];
  silenceTimeoutSeconds?: number;
  maxDurationSeconds?: number;
  backgroundSound?: string;
  modelOutputInMessagesEnabled?: boolean;
  transportConfigurations?: any[];
  observabilityPlan?: any;
  credentials?: any[];
  hooks?: any[];
  voicemailMessage?: string;
  endCallMessage?: string;
  endCallPhrases?: string[];
  compliancePlan?: any;
  metadata?: Record<string, any>;
  backgroundSpeechDenoisingPlan?: any;
  artifactPlan?: any;
  messagePlan?: any;
  startSpeakingPlan?: any;
  stopSpeakingPlan?: any;
  monitorPlan?: any;
  credentialIds?: string[];
  server?: any;
  keypadInputPlan?: any;
  backgroundDenoisingEnabled?: boolean;
}

export interface VapiModel {
  id: string;
  name: string;
  provider: string;
  responseTime?: number;
  cost?: number;
  description?: string;
  tags?: string[];
}

class VapiAssistantService {
  private baseUrl = 'https://api.vapi.ai';
  private apiKey: string | null = null;

  private async getApiKey(): Promise<string> {
    // Get API key from user_vapi_keys table for current user
    const apiKey = await VapiApiKeyService.getVapiApiKey();
    this.apiKey = apiKey;
    return this.apiKey;
  }
    
  public resetApiKey(): void {
    this.apiKey = null;
  }

  private async makeRequest(endpoint: string, options: RequestInit = {}) {
    const apiKey = await this.getApiKey();
    
    const response = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('VAPI API Error:', response.status, errorText);
      throw new Error(`VAPI API error (${response.status}): ${response.statusText}. ${errorText}`);
    }

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      return response.json();
    }
    
    return response.text();
  }

  async listAssistants(): Promise<VapiAssistant[]> {
    try {
      console.log('Fetching assistants from VAPI API...');
      const data = await this.makeRequest('/assistant');
      console.log('VAPI API Response:', data);
      
      // Handle different response formats
      if (Array.isArray(data)) {
        return data;
      } else if (data && typeof data === 'object' && data.assistants) {
        return data.assistants;
      } else if (data && typeof data === 'object' && data.data) {
        return data.data;
      }
      
      return data || [];
    } catch (error) {
      console.error('Error fetching assistants from VAPI:', error);
      
      // Check if it's an API key configuration issue
      if (error instanceof Error && error.message.includes('API key not configured')) {
        throw error; // Re-throw to show proper error message
      }
      
      // Check if it's an API authentication error
      if (error instanceof Error && (error.message.includes('401') || error.message.includes('Unauthorized'))) {
        throw new Error('Invalid VAPI API key. Please check your API key configuration in Settings > VAPI API Key.');
      }
      
      // For other errors, provide more specific error message
      throw new Error(`Failed to fetch assistants: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async createAssistant(params: CreateAssistantParams): Promise<VapiAssistant> {
    console.log('Creating assistant with params:', params);
    return this.makeRequest('/assistant', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  async getAssistant(id: string): Promise<VapiAssistant> {
    console.log('Fetching assistant:', id);
    return this.makeRequest(`/assistant/${id}`);
  }

  async updateAssistant(id: string, params: Partial<CreateAssistantParams>): Promise<VapiAssistant> {
    console.log('Updating assistant:', id, params);
    return this.makeRequest(`/assistant/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(params),
    });
  }

  async deleteAssistant(id: string): Promise<void> {
    console.log('Deleting assistant:', id);
    await this.makeRequest(`/assistant/${id}`, {
      method: 'DELETE',
    });
  }

  async getAvailableModels(provider?: string): Promise<VapiModel[]> {
    try {
      console.log('Fetching available models from VAPI API...');
      const endpoint = provider ? `/models?provider=${provider}` : '/models';
      const data = await this.makeRequest(endpoint);
      console.log('VAPI Models Response:', data);
      
      // Handle different response formats
      if (Array.isArray(data)) {
        return data;
      } else if (data && typeof data === 'object' && data.models) {
        return data.models;
      } else if (data && typeof data === 'object' && data.data) {
        return data.data;
      }
      
      return data || [];
    } catch (error) {
      console.error('Error fetching models from VAPI:', error);
      
      // Return comprehensive fallback models if API fails
      if (provider === 'openai') {
        return [
          // GPT 4.1 Series
          { id: 'gpt-4.1', name: 'GPT 4.1', provider: 'openai', responseTime: 700, cost: 0.02 },
          { id: 'gpt-4.1-mini', name: 'GPT 4.1 Mini', provider: 'openai', responseTime: 770, cost: 0.01 },
          { id: 'gpt-4.1-nano', name: 'GPT 4.1 Nano', provider: 'openai', responseTime: 510, cost: 0.01, tags: ['cheapest'] },
          
          // GPT 4.5 Series
          { id: 'gpt-4.5-preview', name: 'GPT 4.5 Preview', provider: 'openai', responseTime: 940, cost: 0.04 },
          
          // GPT 4o Series
          { id: 'gpt-4o-mini-cluster', name: 'GPT 4o Mini Cluster', provider: 'openai', responseTime: 390, cost: 0.01, tags: ['fastest'] },
          { id: 'gpt-4o-cluster', name: 'GPT 4o Cluster', provider: 'openai', responseTime: 600, cost: 0.02 },
          { id: 'chatgpt-4o-latest-cluster', name: 'ChatGPT 4o (latest) Cluster', provider: 'openai', responseTime: 500, cost: 0.02 },
          { id: 'gpt-4o-mini-realtime-cluster', name: 'GPT 4o Mini Realtime Cluster', provider: 'openai', responseTime: 400, cost: 0.04 },
          { id: 'gpt-4o-realtime-cluster', name: 'GPT 4o Realtime Cluster', provider: 'openai', responseTime: 500, cost: 0.16 },
          
          // GPT o3 Series
          { id: 'gpt-o3-cluster', name: 'GPT o3 Cluster', provider: 'openai', responseTime: 1570, cost: 0.01 },
          { id: 'gpt-o3-mini-cluster', name: 'GPT o3 Mini Cluster', provider: 'openai', responseTime: 2400, cost: 0.01 },
          
          // GPT o4 Series
          { id: 'gpt-o4-mini-cluster', name: 'GPT o4 Mini Cluster', provider: 'openai', responseTime: 1460, cost: 0.04 },
          
          // GPT o1 Series
          { id: 'gpt-o1-cluster', name: 'GPT o1 Cluster', provider: 'openai', responseTime: 4700, cost: 0.12 },
          { id: 'gpt-o1-mini-cluster', name: 'GPT o1 Mini Cluster', provider: 'openai', responseTime: 1460, cost: 0.02 },
        ];
      }
      
      throw new Error(`Failed to fetch models: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async listTools(): Promise<VapiToolUnion[]> {
    try {
      console.log('Fetching tools from VAPI API...');
      const data = await this.makeRequest('/tool');
      console.log('VAPI Tools Response:', data);
      
      // Handle different response formats
      if (Array.isArray(data)) {
        return data;
      } else if (data && typeof data === 'object' && data.tools) {
        return data.tools;
      } else if (data && typeof data === 'object' && data.data) {
        return data.data;
      }
      
      return data || [];
    } catch (error) {
      console.error('Error fetching tools from VAPI:', error);
      
      // Check if it's an API key configuration issue
      if (error instanceof Error && error.message.includes('API key not configured')) {
        throw error; // Re-throw to show proper error message
      }
      
      // Check if it's an API authentication error
      if (error instanceof Error && (error.message.includes('401') || error.message.includes('Unauthorized'))) {
        throw new Error('Invalid VAPI API key. Please check your API key configuration in Settings > VAPI API Key.');
      }
      
      // For other errors, provide more specific error message
      throw new Error(`Failed to fetch tools: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  async createTool(params: Partial<VapiToolUnion>): Promise<VapiToolUnion> {
    console.log('Creating tool with params:', params);
    return this.makeRequest('/tool', {
      method: 'POST',
      body: JSON.stringify(params),
    });
  }

  async getTool(id: string): Promise<VapiToolUnion> {
    console.log('Fetching tool:', id);
    return this.makeRequest(`/tool/${id}`);
  }

  async updateTool(id: string, params: Partial<VapiToolUnion>): Promise<VapiToolUnion> {
    console.log('Updating tool:', id, params);
    return this.makeRequest(`/tool/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(params),
    });
  }

  async deleteTool(id: string): Promise<void> {
    console.log('Deleting tool:', id);
    await this.makeRequest(`/tool/${id}`, {
      method: 'DELETE',
    });
  }
}

export const vapiAssistantService = new VapiAssistantService();