import React from 'react';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AssistantFormData } from '../types/assistant';
import { ChevronDown, Mic } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';

interface TranscriberTabProps {
  data: AssistantFormData;
  updateFormData: (section: keyof AssistantFormData, data: any) => void;
}

const TranscriberTab: React.FC<TranscriberTabProps> = ({ data, updateFormData }) => {
  const updateTranscriber = (updates: any) => {
    updateFormData('transcriber', {
      ...data.transcriber,
      ...updates
    });
  };

  const updateTranscriberProvider = (provider: string) => {
    // Clean transcriber object when changing providers
    const cleanTranscriber: any = {
      provider: provider,
      language: 'en'
    };
    
    // Set default model based on provider
    if (provider === 'deepgram') {
      cleanTranscriber.model = 'nova-2';
    }
    
    updateFormData('transcriber', cleanTranscriber);
  };

  const languages = [
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Spanish' },
    { code: 'fr', name: 'French' },
    { code: 'de', name: 'German' },
    { code: 'it', name: 'Italian' },
    { code: 'pt', name: 'Portuguese' },
    { code: 'ru', name: 'Russian' },
    { code: 'ja', name: 'Japanese' },
    { code: 'ko', name: 'Korean' },
    { code: 'zh', name: 'Chinese (Mandarin)' },
    { code: 'ar', name: 'Arabic' },
    { code: 'hi', name: 'Hindi' },
    { code: 'th', name: 'Thai' },
    { code: 'vi', name: 'Vietnamese' },
    { code: 'nl', name: 'Dutch' },
    { code: 'pl', name: 'Polish' },
    { code: 'tr', name: 'Turkish' },
    { code: 'sv', name: 'Swedish' },
    { code: 'da', name: 'Danish' },
    { code: 'no', name: 'Norwegian' },
    { code: 'fi', name: 'Finnish' },
    { code: 'multi', name: 'Multi-language' },
  ];

  const getModelsForProvider = (provider: string) => {
    switch (provider) {
      case 'deepgram':
        return [
          { id: 'nova-2', name: 'Nova 2' },
          { id: 'nova-3', name: 'Nova 3' },
          { id: 'nova-3-general', name: 'Nova 3 General' },
          { id: 'nova-3-medical', name: 'Nova 3 Medical' },
          { id: 'nova-2-general', name: 'Nova 2 General' },
          { id: 'nova-2-meeting', name: 'Nova 2 Meeting' },
          { id: 'nova-2-phonecall', name: 'Nova 2 Phonecall' },
          { id: 'nova-2-finance', name: 'Nova 2 Finance' },
          { id: 'nova-2-conversational-ai', name: 'Nova 2 Conversational AI' },
          { id: 'nova-2-voicemail', name: 'Nova 2 Voicemail' },
          { id: 'nova-2-video', name: 'Nova 2 Video' },
          { id: 'nova-2-medical', name: 'Nova 2 Medical' },
          { id: 'nova-2-drive-thru', name: 'Nova 2 Drive Thru' },
          { id: 'nova-2-automotive', name: 'Nova 2 Automotive' },
        ];
      case 'assembly-ai':
        return [
          { id: 'best', name: 'Best' },
          { id: 'nano', name: 'Nano' },
        ];
      case 'gladia':
        return [
          { id: 'fast', name: 'Fast' },
          { id: 'accurate', name: 'Accurate' },
        ];
      case 'azure':
        return [
          { id: 'standard', name: 'Standard' },
          { id: 'premium', name: 'Premium' },
        ];
      default:
        return [];
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Transcriber */}
      <Collapsible defaultOpen>
        <CollapsibleTrigger asChild>
          <Card className="bg-white border border-gray-200 shadow-sm cursor-pointer hover:bg-gray-50 transition-colors">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-gray-900 text-lg font-semibold flex items-center gap-2">
                  <Mic className="h-5 w-5" />
                  Transcriber
                </CardTitle>
                <ChevronDown className="h-4 w-4 text-gray-400" />
              </div>
              <CardDescription className="text-gray-500">
                This section allows you to configure the transcription settings for the assistant.
              </CardDescription>
            </CardHeader>
          </Card>
        </CollapsibleTrigger>
        <CollapsibleContent>
          <Card className="bg-white border border-gray-200 shadow-sm mt-2">
            <CardContent className="pt-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">Provider</Label>
                  <Select 
                    value={data.transcriber?.provider || 'deepgram'} 
                    disabled
                  >
                    <SelectTrigger className="w-full border-gray-300 focus:border-blue-500 focus:ring-blue-500">
                      <SelectValue placeholder="Select Provider" />
                    </SelectTrigger>
                    <SelectContent className="bg-white border border-gray-200">
                      <SelectItem value="deepgram">Deepgram</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label className="text-sm font-medium text-gray-700">Language</Label>
                  <Select 
                    value={data.transcriber?.language || 'en'} 
                    disabled
                  >
                    <SelectTrigger className="w-full border-gray-300 focus:border-blue-500 focus:ring-blue-500">
                      <SelectValue placeholder="Select Language" />
                    </SelectTrigger>
                    <SelectContent className="bg-white border border-gray-200">
                      {languages.map((language) => (
                        <SelectItem key={language.code} value={language.code}>
                          {language.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {data.transcriber?.language === 'multi' && (
                <div className="text-xs text-gray-500 p-3 bg-blue-50 rounded-md border border-blue-200">
                  <strong>Pro tip:</strong> If you want to support both English and Spanish, you can set the language to <strong>multi</strong> and use <strong>ElevenLabs Turbo 2.5</strong> in the <strong>Voice</strong> tab.
                </div>
              )}

              <div className="space-y-2">
                <Label className="text-sm font-medium text-gray-700">Model</Label>
                <Select 
                  value={data.transcriber?.model || ''} 
                  disabled
                >
                  <SelectTrigger className="w-full border-gray-300 focus:border-blue-500 focus:ring-blue-500">
                    <SelectValue placeholder="Select Model" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border border-gray-200">
                    {data.transcriber?.provider && getModelsForProvider(data.transcriber.provider).map((model: any) => (
                      <SelectItem key={model.id} value={model.id}>
                        {model.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
};

export default TranscriberTab; 