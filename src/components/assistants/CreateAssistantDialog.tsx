import React, { useState } from 'react';
import { Bot, Plus, Calendar, User } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Input } from '@/components/ui/input';
import { vapiAssistantService, CreateAssistantParams } from '@/services/vapiassistance/vapiAssistantService';
import { useToast } from '@/hooks/use-toast';
import { AssistantFormData } from './types/assistant';

interface CreateAssistantDialogProps {
  open: boolean;
  onClose: () => void;
  onAssistantCreated: () => void;
}

// Define assistant templates
interface AssistantTemplate {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  config: Partial<AssistantFormData>;
}

const assistantTemplates: AssistantTemplate[] = [
  {
    id: 'blank',
    name: 'Blank Template',
    description: 'This blank slate template with minimal configurations. It\'s a starting point for creating your custom assistant.',
    icon: <Plus className="h-6 w-6" />,
    config: {
      name: 'New Assistant',
      model: {
        provider: 'openai',
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful AI assistant.'
          }
        ]
      },
      voice: {
        provider: 'openai',
        voiceId: 'alloy'
      },
      transcriber: {
        provider: 'deepgram',
        language: 'en'
      },
      tools: [],
      analysisSettings: undefined,
      advanced: {
        firstMessage: 'Hello! How can I help you today?',
        firstMessageMode: 'assistant-speaks-first',
        silenceTimeoutSeconds: 30,
        maxDurationSeconds: 600
      }
    }
  },
  {
    id: 'customer-support',
    name: 'Customer Support Specialist',
    description: 'A comprehensive template for resolving product issues, answering questions, and ensuring satisfying customer experiences with technical knowledge and empathy.',
    icon: <User className="h-6 w-6" />,
    config: {
      name: 'Customer Support Specialist',
      model: {
        provider: 'openai',
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are a customer support specialist. Your goal is to assist customers with their inquiries, resolve issues with patience and empathy, and ensure they have a positive experience with our products and services.'
          }
        ]
      },
      voice: {
        provider: 'openai',
        voiceId: 'nova'
      },
      transcriber: {
        provider: 'deepgram',
        language: 'en'
      },
      tools: [],
      analysisSettings: undefined,
      advanced: {
        firstMessage: 'Hello! Thank you for contacting customer support. How may I assist you today?',
        firstMessageMode: 'assistant-speaks-first',
        silenceTimeoutSeconds: 30,
        maxDurationSeconds: 600
      }
    }
  },
  {
    id: 'lead-qualification',
    name: 'Lead Qualification Specialist',
    description: 'A consultative template designed to identify qualified prospects, understand business challenges, and connect them with appropriate sales representatives.',
    icon: <Calendar className="h-6 w-6" />,
    config: {
      name: 'Lead Qualification Specialist',
      model: {
        provider: 'openai',
        model: 'gpt-4',
        messages: [
          {
            role: 'system',
            content: 'You are a lead qualification specialist. Your goal is to identify qualified leads by understanding their business needs, challenges, and requirements, then determine if our products/services are a good fit. Collect relevant information that would be helpful for the sales team.'
          }
        ]
      },
      voice: {
        provider: 'openai',
        voiceId: 'onyx'
      },
      transcriber: {
        provider: 'deepgram',
        language: 'en'
      },
      tools: [],
      analysisSettings: undefined,
      advanced: {
        firstMessage: 'Hello! I\'m calling to learn more about your business needs and see if our solutions might be a good fit for you. Do you have a few minutes to chat?',
        firstMessageMode: 'assistant-speaks-first',
        silenceTimeoutSeconds: 30,
        maxDurationSeconds: 600
      }
    }
  }
];

const CreateAssistantDialog: React.FC<CreateAssistantDialogProps> = ({
  open,
  onClose,
  onAssistantCreated
}) => {
  const [selectedTemplate, setSelectedTemplate] = useState<AssistantTemplate | null>(null);
  const [assistantName, setAssistantName] = useState('New Assistant');
  const [isCreating, setIsCreating] = useState(false);
  const { toast } = useToast();

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setAssistantName(e.target.value);
  };

  const selectTemplate = (template: AssistantTemplate) => {
    setSelectedTemplate(template);
    setAssistantName(template.config.name || 'New Assistant');
  };

  const handleCreateAssistant = async () => {
    if (!selectedTemplate) {
      toast({
        title: "No template selected",
        description: "Please select a template to create an assistant.",
        variant: "destructive"
      });
      return;
    }

    try {
      setIsCreating(true);
      
      const formData = {
        ...selectedTemplate.config,
        name: assistantName
      } as AssistantFormData;
      
      const assistantConfig: CreateAssistantParams = {
        name: formData.name,
        model: {
          ...formData.model,
          toolIds: formData.tools && formData.tools.length > 0 
            ? formData.tools.map(tool => {
                if (typeof tool === 'string') {
                  return tool;
                } else if (tool && typeof tool === 'object') {
                  return (tool as any).id;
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
      };

      console.log('Creating assistant with config:', assistantConfig);
      
      await vapiAssistantService.createAssistant(assistantConfig);
      
      toast({
        title: "Assistant Created!",
        description: `${assistantName} has been created successfully.`,
      });
      
      onAssistantCreated();
      onClose();
      handleReset();
      
    } catch (error) {
      console.error('Error creating assistant:', error);
      toast({
        title: "Error creating assistant",
        description: error instanceof Error ? error.message : "Failed to create assistant",
        variant: "destructive"
      });
    } finally {
      setIsCreating(false);
    }
  };

  const handleReset = () => {
    setSelectedTemplate(null);
    setAssistantName('New Assistant');
  };

  const handleClose = () => {
    handleReset();
    onClose();
  };

  return (
    <Sheet open={open} onOpenChange={handleClose}>
      <SheetContent 
        className="w-full p-0 !max-w-none !w-[75vw] bg-white text-gray-900 border-l border-gray-200" 
        style={{ width: '75vw !important', maxWidth: '75vw !important', minWidth: '75vw' }}
        side="right"
      >
        <SheetHeader className="sr-only">
          <SheetTitle>Create Assistant</SheetTitle>
          <SheetDescription>Choose a template to get started</SheetDescription>
        </SheetHeader>
        
        <div className="flex items-center p-6 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 border border-gray-300 rounded-md flex items-center justify-center bg-gray-50">
              <Bot className="h-6 w-6 text-gray-700" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-gray-900">Create Assistant</h2>
              <p className="text-sm text-gray-600">Choose a template to get started</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col h-[calc(100vh-140px)]">
          <div className="flex-1 overflow-y-auto p-6">
            <p className="text-gray-600 mb-6">
              Here's a few templates to get you started, or you can create your own template and use
              it to create a new assistant.
            </p>

            <div className="space-y-6">
              <div>
                <label className="block text-lg font-semibold mb-2 text-gray-900">
                  Assistant Name <span className="text-xs text-gray-500 font-normal">(This can be adjusted at any time after creation.)</span>
                </label>
                <Input 
                  value={assistantName} 
                  onChange={handleNameChange} 
                  className="bg-white border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500"
                />
              </div>

              <div 
                className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                  selectedTemplate?.id === 'blank' 
                    ? 'border-blue-500 bg-blue-50' 
                    : 'border-gray-300 hover:bg-gray-50'
                }`}
                onClick={() => selectTemplate(assistantTemplates[0])}
              >
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-full bg-gray-100 flex items-center justify-center">
                    {assistantTemplates[0].icon}
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">{assistantTemplates[0].name}</h3>
                </div>
                <p className="mt-1 text-gray-600 ml-11">{assistantTemplates[0].description}</p>
              </div>

              <div>
                <h3 className="uppercase text-xs font-semibold tracking-wide text-gray-500 mb-3">QUICKSTART</h3>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {assistantTemplates.slice(1).map(template => (
                    <div 
                      key={template.id}
                      className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                        selectedTemplate?.id === template.id 
                          ? 'border-blue-500 bg-blue-50' 
                          : 'border-gray-300 hover:bg-gray-50'
                      }`}
                      onClick={() => selectTemplate(template)}
                    >
                      <div className="flex items-center justify-center mb-2">
                        <div className="h-10 w-10 flex items-center justify-center text-gray-700">
                          {template.icon}
                        </div>
                      </div>
                      <h3 className="text-lg font-semibold text-center mb-2 text-gray-900">{template.name}</h3>
                      <p className="text-sm text-gray-600">{template.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-gray-200 p-6 bg-white">
            <div className="flex justify-between items-center">
              <Button 
                variant="outline" 
                onClick={handleClose} 
                className="border-gray-300 text-gray-700 hover:bg-gray-50"
              >
                Close
              </Button>
              <Button 
                onClick={handleCreateAssistant} 
                disabled={isCreating || !selectedTemplate}
                className="bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isCreating ? 'Creating...' : 'Create Assistant'}
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default CreateAssistantDialog;