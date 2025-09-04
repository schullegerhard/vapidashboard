import { 
  VapiCampaign, 
  VapiCreateCampaignRequest, 
  VapiUpdateCampaignRequest,
  VapiPhoneNumber,
  VapiCreatePhoneNumberRequest,
  VapiUpdatePhoneNumberRequest,
  VapiAssistant,
  VapiCall,
  VapiCsvFile,
  VapiPaginatedResponse,
  VapiKnowledgeBase,
  VapiCreateKnowledgeBaseRequest,
  VapiUpdateKnowledgeBaseRequest,
  VapiKnowledgeBaseFile,
  VapiFile
} from '@/types/vapi';
import { VapiApiKeyService } from './vapiApiKeyService';

const VAPI_BASE_URL = 'https://api.vapi.ai';

class VapiServiceClass {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const apiKey = await VapiApiKeyService.getVapiApiKey();
    
    if (!apiKey) {
      throw new Error('Vapi API key not configured. Please set your API key in Settings.');
    }

    const response = await fetch(`${VAPI_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        ...options.headers,
      },
    });

    if (!response.ok) {
      throw new Error(`VAPI API Error: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  // Campaign methods
  async getCampaigns(): Promise<VapiPaginatedResponse<VapiCampaign>> {
    return this.request<VapiPaginatedResponse<VapiCampaign>>('/campaign');
  }

  async getCampaign(id: string): Promise<VapiCampaign> {
    return this.request<VapiCampaign>(`/campaign/${id}`);
  }

  async createCampaign(campaign: VapiCreateCampaignRequest): Promise<VapiCampaign> {
    // Filter out properties that Vapi API doesn't accept based on API response
    const filteredCampaign = {
      name: campaign.name,
      phoneNumberId: campaign.phoneNumberId,
      assistantId: campaign.assistantId,
      customers: campaign.contacts || [],
      ...(campaign.scheduledAt && { scheduledAt: campaign.scheduledAt })
    };

    return this.request<VapiCampaign>('/campaign', {
      method: 'POST',
      body: JSON.stringify(filteredCampaign),
    });
  }

  async updateCampaign(id: string, updates: VapiUpdateCampaignRequest): Promise<VapiCampaign> {
    return this.request<VapiCampaign>(`/campaign/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }

  async deleteCampaign(id: string): Promise<void> {
    await this.request<void>(`/campaign/${id}`, {
      method: 'DELETE',
    });
  }

  // Phone number methods
  async getPhoneNumbers(): Promise<VapiPhoneNumber[]> {
    return this.request<VapiPhoneNumber[]>('/phone-number');
  }

  async getPhoneNumber(id: string): Promise<VapiPhoneNumber> {
    return this.request<VapiPhoneNumber>(`/phone-number/${id}`);
  }

  async createPhoneNumber(phoneNumber: VapiCreatePhoneNumberRequest): Promise<VapiPhoneNumber> {
    return this.request<VapiPhoneNumber>('/phone-number', {
      method: 'POST',
      body: JSON.stringify(phoneNumber),
    });
  }

  async updatePhoneNumber(id: string, updates: VapiUpdatePhoneNumberRequest): Promise<VapiPhoneNumber> {
    return this.request<VapiPhoneNumber>(`/phone-number/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }

  async deletePhoneNumber(id: string): Promise<void> {
    await this.request<void>(`/phone-number/${id}`, {
      method: 'DELETE',
    });
  }

  // Assistant methods
  async getAssistants(): Promise<VapiAssistant[]> {
    return this.request<VapiAssistant[]>('/assistant');
  }

  async getAssistant(id: string): Promise<VapiAssistant> {
    return this.request<VapiAssistant>(`/assistant/${id}`);
  }

  // Call methods
  async getCallLogs(params?: { limit?: number }): Promise<VapiCall[]> {
    const query = params?.limit ? `?limit=${params.limit}` : '';
    return this.request<VapiCall[]>(`/call${query}`);
  }

  async getCall(id: string): Promise<VapiCall> {
    return this.request<VapiCall>(`/call/${id}`);
  }

  // Legacy file upload method for CSV files
  async uploadCsvFile(file: File): Promise<VapiCsvFile> {
    const apiKey = await VapiApiKeyService.getVapiApiKey();
    
    if (!apiKey) {
      throw new Error('Vapi API key not configured. Please set your API key in Settings.');
    }

    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${VAPI_BASE_URL}/file`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`File upload failed: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  // Knowledge Base methods
  async getKnowledgeBases(): Promise<VapiKnowledgeBase[]> {
    return this.request<VapiKnowledgeBase[]>('/knowledge-base');
  }

  async getKnowledgeBase(id: string): Promise<VapiKnowledgeBase> {
    return this.request<VapiKnowledgeBase>(`/knowledge-base/${id}`);
  }

  async createKnowledgeBase(knowledgeBase: VapiCreateKnowledgeBaseRequest): Promise<VapiKnowledgeBase> {
    return this.request<VapiKnowledgeBase>('/knowledge-base', {
      method: 'POST',
      body: JSON.stringify(knowledgeBase),
    });
  }

  async updateKnowledgeBase(id: string, updates: VapiUpdateKnowledgeBaseRequest): Promise<VapiKnowledgeBase> {
    return this.request<VapiKnowledgeBase>(`/knowledge-base/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    });
  }

  async deleteKnowledgeBase(id: string): Promise<void> {
    await this.request<void>(`/knowledge-base/${id}`, {
      method: 'DELETE',
    });
  }

  async uploadFileToKnowledgeBase(knowledgeBaseId: string, file: File): Promise<VapiKnowledgeBaseFile> {
    const apiKey = await VapiApiKeyService.getVapiApiKey();
    
    if (!apiKey) {
      throw new Error('Vapi API key not configured. Please set your API key in Settings.');
    }

    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${VAPI_BASE_URL}/knowledge-base/${knowledgeBaseId}/file`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`File upload failed: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  // File management methods
  async getFiles(): Promise<VapiFile[]> {
    return this.request<VapiFile[]>('/file');
  }

  async getFile(id: string): Promise<VapiFile> {
    return this.request<VapiFile>(`/file/${id}`);
  }

  async uploadFile(file: File, purpose?: string): Promise<VapiFile> {
    // Fix MIME type detection for common file extensions
    const fileName = file.name.toLowerCase();
    let correctedFile = file;
    
    // Map file extensions to correct MIME types
    const mimeTypeMap: { [key: string]: string } = {
      '.md': 'text/markdown',
      '.markdown': 'text/markdown',
      '.txt': 'text/plain',
      '.csv': 'text/csv',
      '.json': 'application/json',
      '.js': 'text/javascript',
      '.ts': 'application/typescript',
      '.html': 'text/html',
      '.xml': 'application/xml',
      '.yaml': 'application/x-yaml',
      '.yml': 'application/x-yaml',
      '.css': 'text/css',
      '.pdf': 'application/pdf',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    };
    
    // Check if we need to correct the MIME type
    const fileExtension = fileName.substring(fileName.lastIndexOf('.'));
    const correctMimeType = mimeTypeMap[fileExtension];
    
    if (correctMimeType && (file.type === 'application/octet-stream' || file.type === '' || file.type !== correctMimeType)) {
      // Create a new file with the correct MIME type
      correctedFile = new File([file], file.name, {
        type: correctMimeType,
        lastModified: file.lastModified
      });
    }

    const formData = new FormData();
    formData.append('file', correctedFile);
    if (purpose) {
      formData.append('purpose', purpose);
    }

    const apiKey = await VapiApiKeyService.getVapiApiKey();
    
    if (!apiKey) {
      throw new Error('Vapi API key not configured. Please set your API key in Settings.');
    }

    const response = await fetch(`${VAPI_BASE_URL}/file`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`File upload failed: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  async deleteFile(id: string): Promise<void> {
    await this.request<void>(`/file/${id}`, {
      method: 'DELETE',
    });
  }

  // Helper methods for backward compatibility
  async getPhoneNumberById(id: string): Promise<VapiPhoneNumber> {
    return this.getPhoneNumber(id);
  }
}

export const vapiService = new VapiServiceClass();

// Create static instance for backward compatibility
export const VapiService = vapiService;