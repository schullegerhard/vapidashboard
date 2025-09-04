import React, { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { VapiAssistant, vapiAssistantService } from '@/services/vapiassistance/vapiAssistantService';
import { useToast } from '@/hooks/use-toast';
import { AssistantFormData } from '../types/assistant';

// Import tab components
import ModelTab from './ModelTab';
import VoiceTab from './VoiceTab';
import TranscriberTab from './TranscriberTab';
import ToolsTab from './ToolsTab';

interface AssistantDetailTabsProps {
  assistant: VapiAssistant;
  onUpdate?: () => void;
  onUpdateAssistant?: (handleUpdate: () => Promise<void>) => void;
}

const AssistantDetailTabs: React.FC<AssistantDetailTabsProps> = ({ 
  assistant,
  onUpdate,
  onUpdateAssistant
}) => {
  const [activeTab, setActiveTab] = useState('model');
  const [isUpdating, setIsUpdating] = useState(false);
  const [formData, setFormData] = useState<AssistantFormData>({
    name: assistant.name || 'Unnamed Assistant',
    model: assistant.model || {
      provider: 'openai',
      model: 'gpt-4',
      messages: []
    },
    voice: assistant.voice || {
      provider: 'playht',
      voiceId: ''
    },
    transcriber: assistant.transcriber || {
      provider: 'deepgram',
      language: 'en'
    },
    tools: assistant.tools || assistant.model?.tools || [],
    analysisSettings: assistant.observabilityPlan,
    advanced: {
      firstMessage: assistant.firstMessage || '',
      firstMessageMode: assistant.firstMessageMode || 'assistant-speaks-first',
      silenceTimeoutSeconds: assistant.silenceTimeoutSeconds || 30,
      maxDurationSeconds: assistant.maxDurationSeconds || 600,
      backgroundSound: assistant.backgroundSound,
      endCallMessage: assistant.endCallMessage,
      endCallPhrases: assistant.endCallPhrases,
      voicemailMessage: assistant.voicemailMessage,
      metadata: assistant.metadata,
      modelOutputInMessagesEnabled: assistant.modelOutputInMessagesEnabled,
      clientMessages: assistant.clientMessages,
      serverMessages: assistant.serverMessages,
      firstMessageInterruptionsEnabled: assistant.firstMessageInterruptionsEnabled,
      backgroundDenoisingEnabled: assistant.backgroundDenoisingEnabled
    }
  });
  const { toast } = useToast();

  useEffect(() => {
    // Update form data when assistant changes
    console.log('Assistant changed:', assistant);
    console.log('Assistant tools:', assistant.tools);
    console.log('Assistant model tools:', assistant.model?.tools);
    console.log('Assistant model toolIds:', assistant.model?.toolIds);
    
    // According to VAPI API, tool IDs for pre-existing tools are stored in model.toolIds
    // Prioritize toolIds from model.toolIds, fallback to tools arrays
    const assistantTools = assistant.model?.toolIds || assistant.tools || assistant.model?.tools || [];
    console.log('Resolved assistant tools:', assistantTools);
    
    setFormData({
      name: assistant.name || 'Unnamed Assistant',
      model: assistant.model || {
        provider: 'openai',
        model: 'gpt-4',
        messages: []
      },
      voice: assistant.voice || {
        provider: 'playht',
        voiceId: ''
      },
      transcriber: assistant.transcriber || {
        provider: 'deepgram',
        language: 'en'
      },
      tools: assistantTools,
      analysisSettings: assistant.observabilityPlan,
      advanced: {
        firstMessage: assistant.firstMessage || '',
        firstMessageMode: assistant.firstMessageMode || 'assistant-speaks-first',
        silenceTimeoutSeconds: assistant.silenceTimeoutSeconds || 30,
        maxDurationSeconds: assistant.maxDurationSeconds || 600,
        backgroundSound: assistant.backgroundSound,
        endCallMessage: assistant.endCallMessage,
        endCallPhrases: assistant.endCallPhrases,
        voicemailMessage: assistant.voicemailMessage,
        metadata: assistant.metadata,
        modelOutputInMessagesEnabled: assistant.modelOutputInMessagesEnabled,
        clientMessages: assistant.clientMessages,
        serverMessages: assistant.serverMessages,
        firstMessageInterruptionsEnabled: assistant.firstMessageInterruptionsEnabled,
        backgroundDenoisingEnabled: assistant.backgroundDenoisingEnabled
      }
    });
  }, [assistant]);

  // Expose handleUpdateAssistant to parent component
  useEffect(() => {
    if (onUpdateAssistant) {
      onUpdateAssistant(handleUpdateAssistant);
    }
  }, [onUpdateAssistant]);

  const updateFormData = (section: keyof AssistantFormData, data: any) => {
    setFormData(prev => ({
      ...prev,
      [section]: data
    }));
  };

  const handleUpdateAssistant = async () => {
    try {
      setIsUpdating(true);
      
      const assistantConfig = {
        name: formData.name,
        // VAPI API explicitly rejects tools property during updates
        // Remove tools from update payload - they might be managed separately
        model: {
          ...formData.model,
          // Use toolIds for referencing pre-existing tools, not tools array
          toolIds: formData.tools && formData.tools.length > 0 
            ? formData.tools.map(tool => {
                if (typeof tool === 'string') {
                  return tool; // Tool ID
                } else if (tool && typeof tool === 'object') {
                  return (tool as any).id; // Extract ID from tool object
                }
                return null;
              }).filter(Boolean)
            : undefined,
        },
        voice: formData.voice,
        transcriber: formData.transcriber,
        firstMessage: formData.advanced.firstMessage,
        firstMessageMode: formData.advanced.firstMessageMode,
        silenceTimeoutSeconds: formData.advanced.silenceTimeoutSeconds,
        maxDurationSeconds: formData.advanced.maxDurationSeconds,
        backgroundSound: formData.advanced.backgroundSound,
        endCallMessage: formData.advanced.endCallMessage,
        endCallPhrases: formData.advanced.endCallPhrases,
        voicemailMessage: formData.advanced.voicemailMessage,
        metadata: formData.advanced.metadata,
        observabilityPlan: formData.analysisSettings,
      };

      console.log('Updating assistant with config (using toolIds):', assistantConfig);
      console.log('Form data tools (mapped to toolIds):', formData.tools);
      console.log('Tool IDs being sent to VAPI:', assistantConfig.model.toolIds);
      
      const updatedAssistant = await vapiAssistantService.updateAssistant(assistant.id, assistantConfig);
      console.log('Updated assistant response:', updatedAssistant);
      console.log('Updated assistant tools:', updatedAssistant.tools);
      console.log('Updated assistant model tools:', updatedAssistant.model?.tools);
      console.log('Updated assistant model toolIds:', updatedAssistant.model?.toolIds);
      
      toast({
        title: "Assistant Updated!",
        description: `${formData.name} has been updated successfully.`,
      });
      
      if (onUpdate) onUpdate();
      
    } catch (error) {
      console.error('Error updating assistant:', error);
      toast({
        title: "Error updating assistant",
        description: error instanceof Error ? error.message : "Failed to update assistant",
        variant: "destructive"
      });
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-gray-50">
      {/* Professional Tab Navigation */}
      <div className="border-b border-gray-200 bg-white px-6 py-4 shadow-sm flex-shrink-0">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4 bg-gray-100 p-1 rounded-lg border border-gray-200">
            <TabsTrigger 
              value="model" 
              className="text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm data-[state=active]:border data-[state=active]:border-gray-200"
            >
              Model
            </TabsTrigger>
            <TabsTrigger 
              value="voice" 
              className="text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm data-[state=active]:border data-[state=active]:border-gray-200"
            >
              Voice
            </TabsTrigger>
            <TabsTrigger 
              value="transcriber" 
              className="text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm data-[state=active]:border data-[state=active]:border-gray-200"
            >
              Transcriber
            </TabsTrigger>
            <TabsTrigger 
              value="tools" 
              className="text-sm font-medium data-[state=active]:bg-white data-[state=active]:text-gray-900 data-[state=active]:shadow-sm data-[state=active]:border data-[state=active]:border-gray-200"
            >
              Tools
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Tab Content Area */}
      <div className="flex-1 overflow-hidden">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full">
          <ScrollArea className="h-full">
            <TabsContent value="model" className="m-0 p-6">
              <ModelTab 
                data={formData} 
                updateFormData={updateFormData}
              />
            </TabsContent>

            <TabsContent value="voice" className="m-0 p-6">
              <VoiceTab 
                data={formData} 
                updateFormData={updateFormData}
              />
            </TabsContent>

            <TabsContent value="transcriber" className="m-0 p-6">
              <TranscriberTab 
                data={formData} 
                updateFormData={updateFormData}
              />
            </TabsContent>

            <TabsContent value="tools" className="m-0 p-6">
              <ToolsTab 
                data={formData} 
                updateFormData={updateFormData}
                assistant={assistant}
                onAssistantUpdate={onUpdate}
              />
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </div>
    </div>
  );
};

export default AssistantDetailTabs; 