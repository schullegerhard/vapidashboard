// Assistant types (already have these in assistant.ts)
export interface VapiAssistant {
  id: string;
  orgId: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  voice: {
    voiceId: string;
    provider: string;
    model?: string;
    stability?: number;
    similarityBoost?: number;
  };
  model: {
    model: string;
    messages: Array<{
      role: string;
      content: string;
    }>;
    provider: string;
    toolIds?: string[];
  };
  firstMessage: string;
  voicemailMessage?: string;
  endCallMessage?: string;
  transcriber: {
    language: string;
    provider: string;
    model?: string;
  };
  silenceTimeoutSeconds: number;
  maxDurationSeconds: number;
  firstMessageMode: string;
  isServerUrlSecretSet: boolean;
}

// Campaign types
export interface VapiCampaign {
  id: string;
  orgId: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  type: 'manual' | 'live' | 'scheduled';
  status: 'draft' | 'scheduled' | 'running' | 'paused' | 'completed' | 'cancelled';
  phoneNumberId?: string;
  phoneNumber?: VapiPhoneNumber;
  assistantId?: string;
  assistant?: VapiAssistant;
  csvFileId?: string;
  csvFile?: VapiCsvFile;
  contacts?: VapiContact[];
  scheduledAt?: string;
  startedAt?: string;
  endedAt?: string;
  totalContacts?: number;
  calledContacts?: number;
  successfulCalls?: number;
  failedCalls?: number;
  totalCost?: number;
  settings?: VapiCampaignSettings;
}

export interface VapiCampaignSettings {
  maxConcurrentCalls?: number;
  retryAttempts?: number;
  retryDelay?: number; // in minutes
  callTimeoutSeconds?: number;
  enableVoicemail?: boolean;
  voicemailMessage?: string;
  enableCallback?: boolean;
  callbackNumber?: string;
  businessHours?: VapiBusinessHours;
}

export interface VapiBusinessHours {
  enabled: boolean;
  timezone?: string;
  monday?: VapiDaySchedule;
  tuesday?: VapiDaySchedule;
  wednesday?: VapiDaySchedule;
  thursday?: VapiDaySchedule;
  friday?: VapiDaySchedule;
  saturday?: VapiDaySchedule;
  sunday?: VapiDaySchedule;
}

export interface VapiDaySchedule {
  enabled: boolean;
  startTime: string; // HH:MM format
  endTime: string; // HH:MM format
}

export interface VapiContact {
  id: string;
  name: string;
  phoneNumber: string;
  email?: string;
  metadata?: Record<string, any>;
  status: 'pending' | 'called' | 'completed' | 'failed' | 'skipped';
  callId?: string;
  callStatus?: string;
  callStartedAt?: string;
  callEndedAt?: string;
  callDuration?: number;
  callCost?: number;
  attempts?: number;
  lastAttemptAt?: string;
  nextAttemptAt?: string;
}

export interface VapiCsvFile {
  id: string;
  name: string;
  size: number;
  uploadedAt: string;
  processedAt?: string;
  totalRows?: number;
  validRows?: number;
  invalidRows?: number;
  status: 'uploading' | 'processing' | 'completed' | 'failed';
  errorMessage?: string;
  url?: string;
}

export interface VapiPhoneNumber {
  id: string;
  orgId: string;
  createdAt: string;
  updatedAt: string;
  name?: string;
  number: string;
  provider: 'twilio' | 'vonage' | 'vapi' | 'telnyx';
  providerAccountId?: string;
  providerApplicationId?: string;
  enabled: boolean;
  inboundEnabled?: boolean;
  outboundEnabled?: boolean;
  voicemailEnabled?: boolean;
  cost?: number;
  metadata?: Record<string, any>;
}

// Phone number creation request types
export interface VapiCreateFreePhoneNumberRequest {
  type: 'free-vapi-number';
  areaCode?: string;
  name?: string;
}

export interface VapiCreateFreeSipPhoneNumberRequest {
  type: 'free-vapi-sip';
  sipIdentifier: string;
  label?: string;
  username: string;
  password: string;
}

export interface VapiCreateTwilioPhoneNumberRequest {
  provider: 'twilio';
  number: string;
  twilioAccountSid: string;
  twilioAuthToken: string;
  twilioPhoneNumberSid?: string;
  name?: string;
}

export interface VapiCreateVonagePhoneNumberRequest {
  type: 'vonage';
  number: string;
  apiKey: string;
  apiSecret: string;
  label?: string;
}

export interface VapiCreateTelnyxPhoneNumberRequest {
  type: 'telnyx';
  number: string;
  apiKey: string;
  label?: string;
}

export interface VapiCreateBYOSipPhoneNumberRequest {
  type: 'byo-sip';
  number: string;
  sipTrunkCredential: string;
  label?: string;
  allowNonE164?: boolean;
}

export type VapiCreatePhoneNumberRequest = 
  | VapiCreateFreePhoneNumberRequest 
  | VapiCreateFreeSipPhoneNumberRequest 
  | VapiCreateTwilioPhoneNumberRequest 
  | VapiCreateVonagePhoneNumberRequest 
  | VapiCreateTelnyxPhoneNumberRequest 
  | VapiCreateBYOSipPhoneNumberRequest;

export interface VapiUpdatePhoneNumberRequest {
  name?: string;
  enabled?: boolean;
  inboundEnabled?: boolean;
  outboundEnabled?: boolean;
  voicemailEnabled?: boolean;
  metadata?: Record<string, any>;
}

export interface VapiCreateCampaignRequest {
  name: string;
  type: 'manual' | 'live' | 'scheduled';
  phoneNumberId?: string;
  assistantId?: string;
  csvFileId?: string;
  contacts?: Omit<VapiContact, 'id' | 'status' | 'callId' | 'callStatus' | 'callStartedAt' | 'callEndedAt' | 'callDuration' | 'callCost' | 'attempts' | 'lastAttemptAt' | 'nextAttemptAt'>[];
  scheduledAt?: string;
  settings?: VapiCampaignSettings;
}

export interface VapiUpdateCampaignRequest {
  name?: string;
  type?: 'manual' | 'live' | 'scheduled';
  status?: 'draft' | 'scheduled' | 'running' | 'paused' | 'completed' | 'cancelled';
  phoneNumberId?: string;
  assistantId?: string;
  csvFileId?: string;
  scheduledAt?: string;
  settings?: VapiCampaignSettings;
}

export interface VapiCallEndReason {
  reason: string;
  count: number;
}

export interface VapiCostBreakdown {
  totalCost: number;
  voiceCost: number;
  transcriptionCost: number;
  llmCost: number;
  transport?: number;
  stt?: number;
  llm?: number;
  tts?: number;
  vapi?: number;
  chat?: number;
  total?: number;
  llmPromptTokens?: number;
  llmCompletionTokens?: number;
  ttsCharacters?: number;
}

export interface VapiCampaignMetrics {
  campaignId: string;
  campaignName: string;
  totalContacts: number;
  calledContacts: number;
  successfulCalls: number;
  failedCalls: number;
  pendingCalls: number;
  successRate: number;
  averageCallDuration: number;
  totalCost: number;
  costPerContact: number;
  startedAt?: string;
  endedAt?: string;
  status: string;
  callEndReasons: VapiCallEndReason[];
  costBreakdown: VapiCostBreakdown;
}

// Paginated response types
export interface VapiPaginatedResponse<T> {
  results: T[];
  metadata: {
    totalItems: number;
    itemsPerPage: number;
    currentPage: number;
  };
}

// Additional types for dashboard and analysis
export interface VapiMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  message?: string;
  time?: number;
  timestamp?: string;
  secondsFromStart?: number;
  duration?: number;
}

export interface VapiCost {
  component: string;
  amount: number;
  cost?: number;
  type?: string;
  provider?: string;
  minutes?: number;
}

export interface VapiCallAnalysisParams {
  timePeriod?: number; // days
  assistantId?: string;
  concurrentCallsPeriod?: 'Day' | 'Week' | 'Month';
}

export interface VapiCallAnalysisMetrics {
  callEndReasons: VapiCallEndReason[];
  assistantDurations: VapiAssistantDuration[];
  costBreakdown: VapiCostComponent[];
  successEvaluation: VapiSuccessEvaluation[];
  unsuccessfulCalls: VapiUnsuccessfulCall[];
  concurrentCalls: VapiConcurrentCall[];
  totalCost: number;
  successRate: number;
  averageCallDuration: number;
  totalCalls: number;
  timePeriod: string;
  generatedAt: string;
}

export interface VapiAssistantDuration {
  assistantId: string;
  assistantName: string;
  averageDuration: number;
  totalCalls: number;
  totalMinutes: number;
}

export interface VapiCostComponent {
  component: 'LLM' | 'STT' | 'TTS' | 'VAPI' | 'Transport';
  cost: number;
  percentage: number;
}

export interface VapiSuccessEvaluation {
  result: 'true' | 'false' | 'unknown';
  count: number;
  percentage: number;
}

export interface VapiUnsuccessfulCall {
  id: string;
  assistantId: string;
  assistantName: string;
  createdAt: string;
  endedReason: string;
  duration?: number;
  cost?: number;
}

export interface VapiConcurrentCall {
  timestamp: string;
  count: number;
  period: 'day' | 'week' | 'month';
}

export interface VapiAssistantMetrics {
  assistantId: string;
  assistantName: string;
  totalCalls: number;
  successfulCalls: number;
  failedCalls: number;
  averageCallDuration: number;
  totalCost: number;
  costBreakdown: VapiCostBreakdown;
  lastCallAt?: string;
  callsToday: number;
  callsThisWeek: number;
  callsThisMonth: number;
  successRate: number;
}

export interface VapiOverview {
  totalCalls: number;
  totalChatSessions: number;
  totalCost: number;
  averageCallDuration: number;
  successfulCalls: number;
  failedCalls: number;
  costBreakdown: VapiCostBreakdown;
  callsToday: number;
  callsThisWeek: number;
  callsThisMonth: number;
  recentActivity: Array<{
    id: string;
    type: 'call';
    timestamp: string;
    status: string;
    duration?: number;
    cost?: number;
  }>;
}

export interface VapiMetrics {
  calls: {
    total: number;
    today: number;
    thisWeek: number;
    thisMonth: number;
    successful: number;
    failed: number;
    averageDuration: number;
  };
  costs: {
    total: number;
    today: number;
    thisWeek: number;
    thisMonth: number;
    breakdown: VapiCostBreakdown;
  };
  usage: {
    minutesUsed: number;
    messagesExchanged: number;
    activeAssistants: number;
    peakConcurrentCalls: number;
  };
  performance: {
    averageResponseTime: number;
    successRate: number;
    customerSatisfaction?: number;
    uptime: number;
  };
}

export interface VapiChatLog {
  id: string;
  createdAt: string;
  updatedAt: string;
  messages: VapiMessage[];
  status: string;
}

export interface VapiQueryParams {
  limit?: number;
  offset?: number;
  createdAtGe?: string;
  createdAtLe?: string;
  status?: string;
  assistantId?: string;
}

// Call types
export interface VapiCall {
  id: string;
  orgId: string;
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  endedAt?: string;
  status: 'queued' | 'ringing' | 'in-progress' | 'forwarding' | 'ended';
  endedReason?: string;
  type: 'inbound' | 'outbound' | 'web';
  phoneNumberId?: string;
  assistantId?: string;
  squadId?: string;
  campaignId?: string;
  customer?: {
    number?: string;
    name?: string;
  };
  phoneCallProvider?: string;
  phoneCallProviderId?: string;
  cost?: number;
  costs?: VapiCost[];
  costBreakdown?: VapiCostBreakdown;
  transcript?: string;
  recordingUrl?: string;
  stereoRecordingUrl?: string;
  analysis?: any;
  messages?: VapiMessage[];
  artifact?: {
    recording?: {
      recordingUrl?: string;
      stereoRecordingUrl?: string;
    };
    transcript?: string;
    summary?: string;
    successEvaluation?: string;
    recordingUrl?: string;
    video?: {
      recordingUrl?: string;
    };
    audio?: {
      recordingUrl?: string;
    };
    [key: string]: any;
  };
  summary?: string;
  video?: {
    recordingUrl?: string;
  };
  audio?: {
    recordingUrl?: string;
  };
}

// Knowledge Base types
export interface VapiKnowledgeBase {
  id: string;
  orgId: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  provider: 'trieve';
  status: 'processing' | 'ready' | 'error';
  numDocuments?: number;
  size?: number;
  errorMessage?: string;
}

export interface VapiCreatePlan {
  type: 'create' | 'import';
}

export interface VapiCreateKnowledgeBaseRequest {
  name: string;
  provider: 'trieve';
  createPlan: VapiCreatePlan;
}

export interface VapiUpdateKnowledgeBaseRequest {
  name?: string;
}

export interface VapiKnowledgeBaseFile {
  id: string;
  name: string;
  size: number;
  type: string;
  uploadedAt: string;
  processedAt?: string;
  status: 'uploading' | 'processing' | 'completed' | 'failed';
  errorMessage?: string;
  url?: string;
}

// File types for VAPI file management
export interface VapiFile {
  id: string;
  orgId: string;
  createdAt: string;
  updatedAt: string;
  object: 'file' | null;
  status: 'processing' | 'done' | 'failed' | null;
  name: string | null;
  originalName: string | null;
  bytes: number | null;
  purpose: string | null;
  mimetype: string | null;
  key: string | null;
  path: string | null;
  bucket: string | null;
  url: string | null;
  parsedTextUrl: string | null;
  parsedTextBytes: number | null;
  metadata: Record<string, any> | null;
}