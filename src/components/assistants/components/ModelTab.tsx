import React, { useState, useEffect } from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AssistantFormData } from '../types/assistant';
import { Clock, DollarSign, MessageCircle, Expand, File, Loader2, X, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { vapiAssistantService, VapiModel } from '@/services/vapiassistance/vapiAssistantService';
import { Badge } from '@/components/ui/badge';
import { VapiFile } from '@/types/vapi';
import { vapiService } from '@/services/vapiService';
import { useToast } from '@/hooks/use-toast';

interface ModelTabProps {
  data: AssistantFormData;
  updateFormData: (section: keyof AssistantFormData, data: any) => void;
}

const ModelTab: React.FC<ModelTabProps> = ({ data, updateFormData }) => {
  const [availableModels, setAvailableModels] = useState<VapiModel[]>([]);
  const [loadingModels, setLoadingModels] = useState(false);
  const [systemPromptDialogOpen, setSystemPromptDialogOpen] = useState(false);
  const [availableFiles, setAvailableFiles] = useState<VapiFile[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<string[]>([]);
  const [loadingFiles, setLoadingFiles] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (data.model?.provider) {
      fetchModels(data.model.provider);
    }
    loadAvailableFiles();
  }, [data.model?.provider]);

  // Initialize selected files from knowledgeBase
  useEffect(() => {
    if (data.model?.knowledgeBase?.fileIds) {
      setSelectedFiles(data.model.knowledgeBase.fileIds);
    } else {
      setSelectedFiles([]);
    }
  }, [data.model?.knowledgeBase?.fileIds]);

  const loadAvailableFiles = async () => {
    try {
      setLoadingFiles(true);
      const files = await vapiService.getFiles();
      setAvailableFiles(files);
    } catch (error) {
      console.error('Error loading files:', error);
      toast({
        title: "Error loading files",
        description: "Failed to load available files.",
        variant: "destructive"
      });
    } finally {
      setLoadingFiles(false);
    }
  };

  const fetchModels = async (provider: string) => {
    try {
      setLoadingModels(true);
      const models = await vapiAssistantService.getAvailableModels(provider);
      setAvailableModels(models);
    } catch (error) {
      console.error('Error fetching models:', error);
      // Fallback models will be used
      setAvailableModels([]);
    } finally {
      setLoadingModels(false);
    }
  };


  const updateModel = (updates: any) => {
    updateFormData('model', {
      ...data.model,
      ...updates
    });
  };

  const updateAssistantName = (name: string) => {
    updateFormData('name', name);
  };

  const updateMessage = (index: number, content: string) => {
    const messages = [...(data.model?.messages || [])];
    messages[index] = { ...messages[index], content };
    updateModel({ messages });
  };

  const addMessage = () => {
    const messages = [...(data.model?.messages || [])];
    messages.push({ role: 'system', content: '' });
    updateModel({ messages });
  };

  const removeMessage = (index: number) => {
    const messages = [...(data.model?.messages || [])];
    messages.splice(index, 1);
    updateModel({ messages });
  };

  const updateMessageRole = (index: number, role: 'system') => {
    const messages = [...(data.model?.messages || [])];
    messages[index] = { ...messages[index], role };
    updateModel({ messages });
  };

  // Format response time display
  const formatResponseTime = (ms?: number) => {
    if (!ms) return '';
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(1)}s`;
  };

  // Format cost display
  const formatCost = (cost?: number) => {
    if (!cost) return '';
    return `$${cost.toFixed(2)}`;
  };

  const handleSelectFile = (fileId: string) => {
    if (selectedFiles.includes(fileId)) {
      // Remove file
      const newSelectedFiles = selectedFiles.filter(id => id !== fileId);
      setSelectedFiles(newSelectedFiles);
      updateKnowledgeBase(newSelectedFiles);
    } else {
      // Add file
      const newSelectedFiles = [...selectedFiles, fileId];
      setSelectedFiles(newSelectedFiles);
      updateKnowledgeBase(newSelectedFiles);
    }
  };

  const removeFile = (fileId: string) => {
    handleSelectFile(fileId);
  };

  const updateKnowledgeBase = (fileIds: string[]) => {
    updateModel({
      knowledgeBase: fileIds.length > 0 ? {
        fileIds,
        provider: 'google'
      } : undefined
    });
  };

  const formatFileSize = (bytes: number | null) => {
    if (bytes === null || bytes === undefined) return '0 B';
    
    const numBytes = typeof bytes === 'string' ? parseInt(bytes, 10) : bytes;
    
    if (isNaN(numBytes) || numBytes < 0) return '0 B';
    
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = numBytes;
    let unitIndex = 0;
    
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    
    return `${size.toFixed(1)} ${units[unitIndex]}`;
  };

  const getFileTypeFromMimetype = (mimetype: string | null) => {
    if (!mimetype) return 'Unknown';
    if (mimetype.includes('pdf')) return 'PDF';
    if (mimetype.includes('csv')) return 'CSV';
    if (mimetype.includes('text')) return 'TXT';
    if (mimetype.includes('json')) return 'JSON';
    if (mimetype.includes('doc')) return 'DOC';
    return mimetype.split('/')[1]?.toUpperCase() || 'File';
  };


  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Assistant Name */}
      <Card className="bg-white border border-gray-200 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-gray-900 text-lg font-semibold">Assistant Name</CardTitle>
          <CardDescription className="text-gray-500">
            Configure the behavior of the assistant.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Label htmlFor="assistant-name" className="text-sm font-medium text-gray-700">Name</Label>
            <Input
              id="assistant-name"
              value={data.name}
              readOnly
              className="w-full border-gray-300 bg-gray-50 text-gray-600 cursor-not-allowed"
              placeholder="Enter assistant name"
            />
          </div>
        </CardContent>
      </Card>

      {/* Model Configuration */}
      <Card className="bg-white border border-gray-200 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-gray-900 text-lg font-semibold">Model</CardTitle>
          <CardDescription className="text-gray-500">
            Configure the behavior of the assistant.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="provider" className="text-sm font-medium text-gray-700">Provider</Label>
              <Select 
                value={data.model?.provider || 'openai'} 
                disabled
              >
                <SelectTrigger className="w-full border-gray-300 focus:border-blue-500 focus:ring-blue-500">
                  <SelectValue placeholder="Select Provider" />
                </SelectTrigger>
                <SelectContent className="bg-white border border-gray-200">
                  <SelectItem value="openai">OpenAI</SelectItem>
                  <SelectItem value="google">Google</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="model" className="text-sm font-medium text-gray-700">Model</Label>
              <Select 
                value={data.model?.model || ''} 
                disabled
              >
                <SelectTrigger className="w-full border-gray-300 focus:border-blue-500 focus:ring-blue-500">
                  <SelectValue placeholder={loadingModels ? "Loading models..." : "Select Model"} />
                </SelectTrigger>
                <SelectContent className="bg-white border border-gray-200 max-h-96 overflow-y-auto">
                  {availableModels.length > 0 ? (
                    <div className="space-y-0">
                      {availableModels.map((model) => (
                        <SelectItem key={model.id} value={model.id} className="py-2.5 px-3 hover:bg-gray-50">
                          <div className="flex items-center justify-between w-full gap-4">
                            <div className="flex items-center gap-2 flex-1">
                              <span className="font-medium text-gray-900">{model.name}</span>
                              <div className="flex gap-1">
                                {model.tags && model.tags.includes('cheapest') && (
                                  <Badge variant="secondary" className="text-xs bg-green-100 text-green-700 border-green-200 px-2 py-0">
                                    Cheapest
                                  </Badge>
                                )}
                                {model.tags && model.tags.includes('fastest') && (
                                  <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-700 border-blue-200 px-2 py-0">
                                    Fastest
                                  </Badge>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-4 text-xs text-gray-600">
                              {model.responseTime && (
                                <span className="flex items-center gap-1 min-w-[60px]">
                                  <Clock className="h-3 w-3 text-gray-400" />
                                  <span className="font-mono">{formatResponseTime(model.responseTime)}</span>
                                </span>
                              )}
                              {model.cost !== undefined && (
                                <span className="flex items-center gap-1 min-w-[50px]">
                                  <DollarSign className="h-3 w-3 text-gray-400" />
                                  <span className="font-mono">{formatCost(model.cost)}</span>
                                </span>
                              )}
                            </div>
                          </div>
                        </SelectItem>
                      ))}
                    </div>
                  ) : (
                    <>
                      {/* Fallback models when API doesn't provide them */}
                      {data.model?.provider === 'openai' && (
                        <>
                          <SelectItem value="gpt-4o">GPT-4o</SelectItem>
                          <SelectItem value="gpt-4o-mini">GPT-4o Mini</SelectItem>
                          <SelectItem value="gpt-4-turbo">GPT-4 Turbo</SelectItem>
                          <SelectItem value="gpt-3.5-turbo">GPT-3.5 Turbo</SelectItem>
                        </>
                      )}
                      {data.model?.provider === 'google' && (
                        <>
                          <SelectItem value="gemini-1.5-pro">Gemini 1.5 Pro</SelectItem>
                          <SelectItem value="gemini-1.5-flash">Gemini 1.5 Flash</SelectItem>
                          <SelectItem value="gemini-1.5-flash-lite">Gemini 1.5 Flash Lite</SelectItem>
                          <SelectItem value="gemini-1.0-pro">Gemini 1.0 Pro</SelectItem>
                          <SelectItem value="gemma-3-via-openrouter">Gemma-3 (via OpenRouter)</SelectItem>
                        </>
                      )}
                    </>
                  )}
                </SelectContent>
              </Select>
              {availableModels.length === 0 && !loadingModels && (data.model?.provider === 'openai' || data.model?.provider === 'google') && (
                <p className="text-xs text-amber-600 mt-1">
                  No models available. Please check VAPI configuration.
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* First Message Configuration */}
      <Card className="bg-white border border-gray-200 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-gray-900 text-lg font-semibold flex items-center gap-2">
            <MessageCircle className="h-5 w-5" />
            First Message
          </CardTitle>
          <CardDescription className="text-gray-500">
            Configure how the assistant starts conversations.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">First Message Mode</Label>
            <Select 
              value={data.advanced?.firstMessageMode || 'assistant-speaks-first'} 
              disabled
            >
              <SelectTrigger className="w-full border-gray-300 focus:border-blue-500 focus:ring-blue-500">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-white border border-gray-200">
                <SelectItem value="assistant-speaks-first">Assistant Speaks First</SelectItem>
                <SelectItem value="assistant-speaks-first-with-model-generated-message">
                  Assistant Speaks First (Model Generated)
                </SelectItem>
                <SelectItem value="assistant-waits-for-user">Assistant Waits for User</SelectItem>
              </SelectContent>
            </Select>
            <div className="text-xs text-gray-500">
              Choose how the assistant initiates conversations
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">First Message</Label>
            <Textarea
              value={data.advanced?.firstMessage || ''}
              readOnly
              className="w-full border-gray-300 bg-gray-50 text-gray-600 cursor-not-allowed"
              placeholder="Hello! How can I help you today?"
              rows={3}
            />
            <div className="text-xs text-gray-500">
              The first message the assistant will say (can also be a URL to an audio file)
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Messages */}
      <Card className="bg-white border border-gray-200 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-gray-900 text-lg font-semibold">Messages</CardTitle>
          <CardDescription className="text-gray-500">
            Configure the conversation history and system prompts.
          </CardDescription>
        </CardHeader>
                <CardContent>
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium text-gray-700">System Prompt</Label>
                <Dialog open={systemPromptDialogOpen} onOpenChange={setSystemPromptDialogOpen}>
                  <DialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0 text-gray-400 hover:text-gray-600"
                    >
                      <Expand className="h-4 w-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[80vh]">
                    <DialogHeader>
                      <DialogTitle>System Prompt</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <Textarea
                        value={data.model?.messages?.[0]?.content || ''}
                        readOnly
                        className="w-full border-gray-300 bg-gray-50 text-gray-600 cursor-not-allowed"
                        placeholder="You are a helpful AI assistant..."
                        rows={20}
                      />
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
              <Textarea
                value={data.model?.messages?.[0]?.content || ''}
                readOnly
                className="w-full border-gray-300 bg-gray-50 text-gray-600 cursor-not-allowed"
                placeholder="You are a helpful AI assistant..."
                rows={14}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Advanced Model Settings */}
      <Card className="bg-white border border-gray-200 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-gray-900 text-lg font-semibold">Advanced Settings</CardTitle>
          <CardDescription className="text-gray-500">
            Optional advanced model configuration
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">Temperature</Label>
              <Input
                type="number"
                min="0"
                max="2"
                step="0.1"
                value={data.model?.temperature || ''}
                readOnly
                className="w-full border-gray-300 bg-gray-50 text-gray-600 cursor-not-allowed"
                placeholder="0.7"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">Max Tokens</Label>
              <Input
                type="number"
                min="1"
                value={data.model?.maxTokens || ''}
                readOnly
                className="w-full border-gray-300 bg-gray-50 text-gray-600 cursor-not-allowed"
                placeholder="1000"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Knowledge Files Section */}
      <Card className="bg-white border border-gray-200 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-gray-900 text-lg font-semibold flex items-center gap-2">
            <File className="h-5 w-5" />
            Knowledge Files
          </CardTitle>
          <CardDescription className="text-gray-500">
            Select files to provide context and knowledge to your assistant
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* File Selection Dropdown */}
          <div className="space-y-2">
            <Label className="text-sm font-medium text-gray-700">Select Files</Label>
            <Select value="" onValueChange={handleSelectFile}>
              <SelectTrigger className="w-full border-gray-300 focus:border-blue-500 focus:ring-blue-500 bg-white">
                <SelectValue placeholder={loadingFiles ? "Loading files..." : "Select Files"} />
              </SelectTrigger>
              <SelectContent className="bg-white border border-gray-200 max-h-96 overflow-y-auto z-50">
                {loadingFiles ? (
                  <SelectItem value="loading" disabled>Loading files...</SelectItem>
                ) : availableFiles.length === 0 ? (
                  <SelectItem value="no-files" disabled>No files available</SelectItem>
                ) : (
                  availableFiles
                    .filter(file => !selectedFiles.includes(file.id))
                    .map((file) => (
                      <SelectItem key={file.id} value={file.id} className="py-2.5 px-3 hover:bg-gray-50">
                        <div className="flex items-center justify-between w-full gap-4">
                          <div className="flex items-center gap-2 flex-1">
                            <File className="h-4 w-4 text-blue-600" />
                            <div>
                              <span className="font-medium text-gray-900">{file.name || file.originalName || 'Unnamed File'}</span>
                              <div className="text-xs text-gray-500 mt-0.5">
                                {getFileTypeFromMimetype(file.mimetype)} • {formatFileSize(file.bytes)}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            <CheckCircle className="h-3 w-3 text-green-500" />
                            <span className="text-xs text-green-600">Ready</span>
                          </div>
                        </div>
                      </SelectItem>
                    ))
                )}
              </SelectContent>
            </Select>
            <div className="text-xs text-gray-500">
              Select knowledge files to enhance your assistant's capabilities
            </div>
          </div>

          {/* Selected Files Display */}
          {selectedFiles.length > 0 && (
            <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">
                Selected Files ({selectedFiles.length})
              </Label>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {selectedFiles.map((fileId) => {
                  const file = availableFiles.find(f => f.id === fileId);
                  if (!file) return null;
                  
                  return (
                    <div key={fileId} className="flex items-center justify-between bg-blue-50 rounded-lg p-3 border border-blue-200">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100">
                          <File className="h-4 w-4 text-blue-600" />
                        </div>
                        <div>
                          <div className="font-medium text-gray-900 text-sm">
                            {file.name || file.originalName || 'Unnamed File'}
                          </div>
                          <div className="text-xs text-gray-500">
                            {getFileTypeFromMimetype(file.mimetype)} • {formatFileSize(file.bytes)}
                          </div>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeFile(fileId)}
                        className="h-8 w-8 p-0 text-gray-400 hover:text-red-500 hover:bg-red-50"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {selectedFiles.length === 0 && (
            <div className="text-center py-6 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
              <File className="h-8 w-8 text-gray-400 mx-auto mb-2" />
              <p className="text-sm text-gray-600 mb-1">No files selected</p>
              <p className="text-xs text-gray-500">
                Add knowledge files to improve your assistant's responses
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ModelTab; 