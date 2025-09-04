import React, { useState } from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AssistantFormData } from '../types/assistant';
import { Link } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';

interface VoiceTabProps {
  data: AssistantFormData;
  updateFormData: (section: keyof AssistantFormData, data: any) => void;
}

const VoiceTab: React.FC<VoiceTabProps> = ({ data, updateFormData }) => {
  const [addVoiceIdManually, setAddVoiceIdManually] = useState(false);
  
  const updateVoice = (updates: any) => {
    updateFormData('voice', {
      ...data.voice,
      ...updates
    });
  };

  const updateVoiceProvider = (provider: string) => {
    // Clean voice object when changing providers to avoid property conflicts
    const cleanVoice: any = {
      provider: provider,
      voiceId: ''
    };
    
    // Only add provider-specific properties when appropriate
    if (provider === '11labs') {
      cleanVoice.model = 'eleven_turbo_v2_5'; // Default ElevenLabs model
    }
    
    updateFormData('voice', cleanVoice);
  };

  const popularVoices = {
    '11labs': [
      // Official ElevenLabs voices with verified IDs
      { id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam', description: 'Male, Deep', gender: 'Male' },
      { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah', description: 'Soft, young female voice', gender: 'Female' },
      { id: 'VR6AewLTigWG4xSOukaG', name: 'Antoni', description: 'Male, Confident', gender: 'Male' },
      { id: 'TxGEqnHWrfWFTfGW9XjX', name: 'Josh', description: 'Male, Casual', gender: 'Male' },
      { id: '21m00Tcm4TlvDq8ikWAM', name: 'Rachel', description: 'Female, Calm', gender: 'Female' },
      { id: 'Xb7hH8MSUJpSbSDYk0k2', name: 'Alice', description: 'Confident, British female', gender: 'Female' },
      { id: 'IKne3meq5aSn9XLyUdCD', name: 'Charlie', description: 'Natural Australian male', gender: 'Male' },
      { id: 'onwK4e9ZLuTAKqWW03F9', name: 'Daniel', description: 'Authoritative British male', gender: 'Male' },
      { id: 'bIHbv24MWmeRgasZH58o', name: 'Will', description: 'Friendly young American male', gender: 'Male' },
      { id: 'cgSgspJ2msm6clMCkdW9', name: 'Jessica', description: 'Expressive young American female', gender: 'Female' },
      { id: 'cjVigY5qzO86Huf0OWal', name: 'Eric', description: 'Friendly middle-aged American male', gender: 'Male' },
      { id: 'iP95p4xoKVk53GoZ742B', name: 'Chris', description: 'Casual middle-aged American male', gender: 'Male' },
      { id: 'nPczCjzI2devNBz1zQrb', name: 'Brian', description: 'Deep American male', gender: 'Male' },
      { id: 'pFZP5JQG7iQjIQuC4Bku', name: 'Lily', description: 'Warm British female', gender: 'Female' },
      { id: 'pqHfZKP75CvOlQylNhV4', name: 'Bill', description: 'Trustworthy older American male', gender: 'Male' },
      { id: 'CwhRBWXzGAHq8TQ4Fs17', name: 'Roger', description: 'Confident middle-aged American male', gender: 'Male' },
      { id: 'FGY2WhTYpPnrIDTdsKH5', name: 'Laura', description: 'Upbeat young American female', gender: 'Female' },
      { id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George', description: 'Warm middle-aged British male', gender: 'Male' },
      { id: 'N2lVS1w4EtoT3dr4eOWO', name: 'Callum', description: 'Intense middle-aged Transatlantic male', gender: 'Male' },
      { id: 'SAz9YHcvj6GT2YYXdXww', name: 'River', description: 'Confident middle-aged non-binary American', gender: 'Non-binary' },
      { id: 'TX3LPaxmHKxFdv7VOQHJ', name: 'Liam', description: 'Articulate young American male', gender: 'Male' },
      { id: 'XB0fDUnXU5powFXDhCwa', name: 'Charlotte', description: 'Seductive young Swedish female', gender: 'Female' },
      { id: 'XrExE9yKIg1WjnnlVkGX', name: 'Matilda', description: 'Friendly middle-aged American female', gender: 'Female' },
      { id: '9BWtsMINqrJLrRacOk9x', name: 'Aria', description: 'Expressive middle-aged American female', gender: 'Female' },
      // Popular community voices (using placeholder IDs for trending voices)
      { id: 'Beth_community_id', name: 'Beth', description: 'gentle and nurturing', gender: 'Female' },
      { id: 'Kina_community_id', name: 'Kina', description: 'cute happy girl - perfect for social media', gender: 'Female' },
      { id: 'Kira_community_id', name: 'Kira', description: 'authentic storytelling voice', gender: 'Female' },
      { id: 'Claire_community_id', name: 'Claire', description: 'middle age fresh, very realistic', gender: 'Female' },
      { id: 'Christina_community_id', name: 'Christina', description: 'calming yoga instructor', gender: 'Female' },
    ],
    openai: [
      { id: 'alloy', name: 'Alloy - Balanced', description: 'Balanced', gender: undefined },
      { id: 'echo', name: 'Echo - Clear', description: 'Clear', gender: undefined },
      { id: 'fable', name: 'Fable - Expressive', description: 'Expressive', gender: undefined },
      { id: 'onyx', name: 'Onyx - Deep', description: 'Deep', gender: undefined },
      { id: 'nova', name: 'Nova - Bright', description: 'Bright', gender: undefined },
      { id: 'shimmer', name: 'Shimmer - Soft', description: 'Soft', gender: undefined },
    ],
    vapi: [
      { id: 'Cole', name: 'Cole - 22 year old white male - Deeper tone - Calming - Professional', description: '22 year old white male - Deeper tone - Calming - Professional', gender: undefined },
      { id: 'Harry', name: 'Harry - 24 year old white male - Clear - Energetic - Professional', description: '24 year old white male - Clear - Energetic - Professional', gender: undefined },
      { id: 'Spencer', name: 'Spencer - 26 year old - Female - Energetic - Quippy - Lighthearted - Cheeky - Amused', description: '26 year old - Female - Energetic - Quippy - Lighthearted - Cheeky - Amused', gender: undefined },
      { id: 'Neha', name: 'Neha - 30 year old - Female - Indian - Professional - Charming', description: '30 year old - Female - Indian - Professional - Charming', gender: undefined },
      { id: 'Kylie', name: 'Kylie - Age 23 - Female - American', description: 'Age 23 - Female - American', gender: undefined },
      { id: 'Savannah', name: 'Savannah - 25 years old female - American - Southern accent', description: '25 years old female - American - Southern accent', gender: undefined },
      { id: 'Elliot', name: 'Elliot - 25 years old male - Canadian - Soothing - Friendly - Professional', description: '25 years old male - Canadian - Soothing - Friendly - Professional', gender: undefined },
      { id: 'Rohan', name: 'Rohan - Male voice', description: 'Male voice', gender: undefined },
      { id: 'Lily', name: 'Lily - Female voice', description: 'Female voice', gender: undefined },
      { id: 'Hans', name: 'Hans - Male voice', description: 'Male voice', gender: undefined },
      { id: 'Paige', name: 'Paige - Female voice', description: 'Female voice', gender: undefined },
    ]
  };

  const getVoicesForProvider = (provider: string) => {
    return popularVoices[provider as keyof typeof popularVoices] || [];
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Voice Configuration */}
      <Card className="bg-white border border-gray-200 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-gray-900 text-lg font-semibold flex items-center gap-2">
            <Link className="h-5 w-5" />
            Voice Configuration
          </CardTitle>
          <CardDescription className="text-gray-500">
            Select a voice from the list, or sync your voice library if it's missing. If errors persist, enable custom voice and add a voice ID.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">Provider</Label>
            <Select 
                value={data.voice?.provider || '11labs'} 
                onValueChange={updateVoiceProvider}
            >
              <SelectTrigger className="w-full border-gray-300 focus:border-blue-500 focus:ring-blue-500">
                <SelectValue placeholder="Select Provider" />
              </SelectTrigger>
              <SelectContent className="bg-white border border-gray-200">
                  <SelectItem value="11labs">11labs</SelectItem>
                <SelectItem value="openai">OpenAI</SelectItem>
                  <SelectItem value="vapi">VAPI</SelectItem>
              </SelectContent>
            </Select>
          </div>

              <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">Voice</Label>
                <Select 
                  value={data.voice?.voiceId || ''} 
                  onValueChange={(value) => updateVoice({ voiceId: value })}
                disabled={addVoiceIdManually}
                >
                  <SelectTrigger className="w-full border-gray-300 focus:border-blue-500 focus:ring-blue-500">
                    <SelectValue placeholder="Select a voice" />
                  </SelectTrigger>
                  <SelectContent className="bg-white border border-gray-200">
                  {data.voice?.provider && getVoicesForProvider(data.voice.provider).map((voice: any) => (
                      <SelectItem key={voice.id} value={voice.id}>
                      {data.voice?.provider === '11labs' && voice.gender ? (
                        <div className="flex flex-col items-start text-left">
                          <span className="font-medium text-sm">{voice.name}</span>
                          <span className="text-xs text-gray-500">{voice.gender}</span>
                        </div>
                      ) : (
                        <span>{voice.name}</span>
                      )}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              </div>

          <div className="flex items-center space-x-2">
            <Checkbox 
              id="add-voice-manually" 
              checked={addVoiceIdManually}
              onCheckedChange={(checked) => setAddVoiceIdManually(checked === true)}
            />
            <Label htmlFor="add-voice-manually" className="text-sm font-medium text-gray-700">
              Add Voice ID Manually
            </Label>
          </div>

          {addVoiceIdManually && (
            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">Custom Voice ID</Label>
            <Input
              value={data.voice?.voiceId || ''}
              onChange={(e) => updateVoice({ voiceId: e.target.value })}
              className="w-full border-gray-300 focus:border-blue-500 focus:ring-blue-500"
              placeholder={
                  data.voice?.provider === '11labs' ? 'Enter ElevenLabs voice ID' :
                data.voice?.provider === 'openai' ? 'Enter OpenAI voice ID' :
                  data.voice?.provider === 'vapi' ? 'Enter VAPI voice ID' :
                  'Enter custom voice ID'
              }
            />
          </div>
          )}

          {data.voice?.provider === '11labs' && (
            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">Model</Label>
              <div className="text-xs text-gray-500 mb-2">
                This is the model that will be used.
              </div>
              <Select 
                value={data.voice?.model || 'eleven_turbo_v2_5'}
                onValueChange={(value) => updateVoice({ model: value })}
              >
                <SelectTrigger className="w-full border-gray-300 focus:border-blue-500 focus:ring-blue-500">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-white border border-gray-200">
                  <SelectItem value="eleven_multilingual_v2">
                    <div className="flex flex-col items-start text-left">
                      <span className="font-medium">Eleven Multilingual v2</span>
                      <span className="text-xs text-gray-500">Our state of the art multilingual speech synthesis model, able to generate life-like speech in 29 languages.</span>
                </div>
                  </SelectItem>
                  <SelectItem value="eleven_turbo_v2">
                    <div className="flex flex-col items-start text-left">
                      <span className="font-medium">Eleven Turbo v2</span>
                      <span className="text-xs text-gray-500">Our cutting-edge turbo model is ideally suited for tasks demanding extremely low latency.</span>
                </div>
                  </SelectItem>
                  <SelectItem value="eleven_turbo_v2_5">
                    <div className="flex flex-col items-start text-left">
                      <span className="font-medium">Eleven Turbo v2.5</span>
                      <span className="text-xs text-gray-500">Enhanced version of our turbo model with improved performance and quality.</span>
              </div>
                  </SelectItem>
                  <SelectItem value="eleven_flash_v2">
                    <div className="flex flex-col items-start text-left">
                      <span className="font-medium">Eleven Flash v2</span>
                      <span className="text-xs text-gray-500">Our newest model, Flash, generates speech in ~75ms (excluding network/application latency).</span>
                </div>
                  </SelectItem>
                  <SelectItem value="eleven_flash_v2_5">
                    <div className="flex flex-col items-start text-left">
                      <span className="font-medium">Eleven Flash v2.5</span>
                      <span className="text-xs text-gray-500">Latest version of our fastest model with enhanced speed and quality.</span>
                </div>
                  </SelectItem>
                  <SelectItem value="eleven_monolingual_v1">
                    <div className="flex flex-col items-start text-left">
                      <span className="font-medium">Eleven English v1</span>
                      <span className="text-xs text-gray-500">Use our standard English language model to generate speech in a variety of voices, styles and moods.</span>
              </div>
                  </SelectItem>
                </SelectContent>
              </Select>
              </div>
          )}
            </CardContent>
          </Card>
    </div>
  );
};

export default VoiceTab; 