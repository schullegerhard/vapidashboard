import { CreateAssistantParams, VapiToolUnion } from '@/services/vapiassistance/vapiAssistantService';

export interface AssistantFormData {
  name: string;
  model: CreateAssistantParams['model'];
  voice: CreateAssistantParams['voice'];
  transcriber: CreateAssistantParams['transcriber'];
  tools: (VapiToolUnion | string)[];
  analysisSettings: CreateAssistantParams['observabilityPlan'];
  advanced: {
    firstMessage?: string;
    firstMessageMode?: CreateAssistantParams['firstMessageMode'];
    silenceTimeoutSeconds?: number;
    maxDurationSeconds?: number;
    backgroundSound?: string;
    customBackgroundSoundUrl?: string;
    endCallMessage?: string;
    endCallPhrases?: string[];
    voicemailMessage?: string;
    metadata?: Record<string, any>;
    modelOutputInMessagesEnabled?: boolean;
    firstMessageInterruptionsEnabled?: boolean;
    backgroundDenoisingEnabled?: boolean;
    serverUrl?: string;
    serverSecret?: string;
    clientMessages?: string[];
    serverMessages?: string[];
    endCallFunctionEnabled?: boolean;
    dialKeypadEnabled?: boolean;
    forwardingPhoneNumber?: string;
  };
} 