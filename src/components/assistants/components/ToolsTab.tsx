import React, { useState, useEffect } from 'react';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AssistantFormData } from '../types/assistant';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Settings, Code, ExternalLink, Calendar, Mail, Zap, Plus, Trash2, RefreshCw, Phone, PhoneCall, Hash } from 'lucide-react';
import { VapiToolUnion, VapiFunctionTool, VapiApiRequestTool, VapiMakeTool, VapiCalendlyTool, VapiEmailTool, vapiAssistantService } from '@/services/vapiassistance/vapiAssistantService';
import { useToast } from '@/hooks/use-toast';
import RightSidePanelToolTab from './RightSidePanelToolTab';

interface ToolsTabProps {
  data: AssistantFormData;
  updateFormData: (section: keyof AssistantFormData, data: any) => void;
  assistant?: { id: string }; // Add assistant prop for auto-saving
  onAssistantUpdate?: () => void; // Callback when assistant is updated
}

// Tool definition for available tools from VAPI API - Updated to match VAPI structure
interface AvailableTool {
  id: string;
  name: string;
  type: string; // Allow any tool type from VAPI
  description?: string;
  orgId?: string;
  createdAt?: string;
  updatedAt?: string;
}

const ToolsTab: React.FC<ToolsTabProps> = ({ data, updateFormData, assistant, onAssistantUpdate }) => {
  const [expandedTools, setExpandedTools] = useState<Record<string, boolean>>({});
  const [createToolOpen, setCreateToolOpen] = useState(false);
  const [selectedToolType, setSelectedToolType] = useState<string>('function');
  const [editingTool, setEditingTool] = useState<VapiToolUnion | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [availableTools, setAvailableTools] = useState<AvailableTool[]>([]);
  const [selectedTools, setSelectedTools] = useState<string[]>([]);
  const [loadingTools, setLoadingTools] = useState(false);
  const [toolsError, setToolsError] = useState<string | null>(null);
  const { toast } = useToast();

  // Predefined functions state
  const [predefinedFunctions, setPredefinedFunctions] = useState({
    endCallFunction: false,
    dialKeypad: false,
    forwardingPhoneNumber: ''
  });

  // Form state for creating/editing tools
  const [toolForm, setToolForm] = useState({
    name: '',
    description: '',
    async: true,
    strict: true,
    serverUrl: '',
    secretToken: '',
    timeout: 20,
    headers: {} as Record<string, string>,
    parameters: {
      type: 'object' as const,
      properties: {} as Record<string, any>,
      required: [] as string[]
    } as { type: 'object'; properties: Record<string, any>; required?: string[] }
  });

  // Load available tools from VAPI API
  useEffect(() => {
    loadAvailableTools();
  }, []);

  // Initialize selected tools from form data
  useEffect(() => {
    console.log('Form data tools changed:', data.tools);
    console.log('Available tools for matching:', availableTools.map(t => ({ id: t.id, name: t.name })));
    
    if (data.tools && data.tools.length > 0) {
      const toolIds = data.tools.map(tool => {
        // Handle both cases: tool objects and tool IDs
        if (typeof tool === 'string') {
          // Tool is already an ID (loaded from VAPI API)
          console.log('Found tool ID (string):', tool);
          return tool;
        } else if (tool && typeof tool === 'object') {
          // Tool is an object (added locally)
          if ((tool as any).id) {
            console.log('Found tool ID from object:', (tool as any).id);
            return (tool as any).id;
          }
          // Fallback: try to match by name
          const matchedTool = availableTools.find(available => available.name === tool.name);
          console.log('Trying to match tool by name:', tool.name, 'matched:', matchedTool?.id);
          return matchedTool?.id || `tool-${tool.name}`;
        }
        return null;
      }).filter(Boolean) as string[];
      
      console.log('Resolved tool IDs:', toolIds);
      console.log('Setting selected tools to:', toolIds);
      setSelectedTools(toolIds);
    } else {
      console.log('No tools in form data, clearing selected tools');
      setSelectedTools([]);
    }
  }, [data.tools, availableTools]);

  // Initialize predefined functions from assistant data
  useEffect(() => {
    if (data.advanced) {
      setPredefinedFunctions({
        endCallFunction: data.advanced.endCallFunctionEnabled || false,
        dialKeypad: data.advanced.dialKeypadEnabled || false,
        forwardingPhoneNumber: data.advanced.forwardingPhoneNumber || ''
      });
    }
  }, [data.advanced]);

  // Fetch predefined functions from VAPI for the selected assistant using the VAPI API key
  useEffect(() => {
    const fetchPredefined = async () => {
      if (!assistant?.id) return;
      try {
        const remote = await vapiAssistantService.getAssistant(assistant.id);
        const tools = (remote?.model?.tools as any[]) || [];
        
        // Check for endCall function
        const hasEndCall = tools.some(t => t?.type === 'endCall');
        
        // Check for dtmf function (dial keypad)
        const hasDtmf = tools.some(t => t?.type === 'dtmf');
        
        // Check for transferCall function and extract phone number
        const transferTool = tools.find(t => t?.type === 'transferCall');
        let forwardingNumber = '';
        
        if (transferTool?.destinations && Array.isArray(transferTool.destinations)) {
          // Look for the first phone number destination
          const phoneDestination = transferTool.destinations.find((dest: any) => 
            dest?.type === 'number' && dest?.number
          );
          forwardingNumber = phoneDestination?.number || '';
        }
        
        const fetched = {
          endCallFunction: hasEndCall,
          dialKeypad: hasDtmf,
          forwardingPhoneNumber: forwardingNumber
        };
        
        setPredefinedFunctions(prev => ({ ...prev, ...fetched }));
      } catch (err: any) {
        console.error('Error fetching predefined functions from VAPI:', err);
        toast({
          title: 'Failed to load Predefined Functions',
          description: err?.message || 'Please verify your VAPI API key in Settings.',
          variant: 'destructive'
        });
      }
    };

    fetchPredefined();
  }, [assistant?.id]);

  // Helper function to get a meaningful tool name based on type
  const getToolDisplayName = (tool: any): string => {
    // First try the name property
    if (tool.name && tool.name.trim()) {
      return tool.name.trim();
    }

    // If no name, create a meaningful name based on type
    const toolType = tool.type;
    switch (toolType) {
      case 'function':
        return tool.function?.name ? `Function: ${tool.function.name}` : 'Custom Function';
      case 'apiRequest':
        return tool.url ? `API: ${new URL(tool.url).hostname}` : 'API Request';
      case 'dtmf':
        return 'DTMF Input';
      case 'endCall':
        return 'End Call';
      case 'ghl':
        return 'GoHighLevel';
      case 'transferCall':
        return 'Transfer Call';
      case 'bash':
        return 'Bash Command';
      case 'computer':
        return 'Computer Tool';
      case 'textEditor':
        return 'Text Editor';
      case 'query':
        return 'Query Tool';
      case 'googleCalendarCreateEvent':
        return 'Google Calendar: Create Event';
      case 'googleSheetsRowAppend':
        return 'Google Sheets: Append Row';
      case 'googleCalendarCheckAvailability':
        return 'Google Calendar: Check Availability';
      case 'slackSendMessage':
        return 'Slack: Send Message';
      case 'smsSend':
        return 'SMS Send';
      case 'mcp':
        return 'MCP Tool';
      case 'goHighLevelCalendarAvailability':
        return 'GHL: Calendar Availability';
      case 'goHighLevelCalendarEventCreate':
        return 'GHL: Create Calendar Event';
      case 'goHighLevelContactCreate':
        return 'GHL: Create Contact';
      case 'goHighLevelContactGet':
        return 'GHL: Get Contact';
      case 'make':
        return 'Make.com Integration';
      case 'calendly':
        return 'Calendly Scheduler';
      case 'email':
        return 'Email Sender';
      default:
        return `${toolType.charAt(0).toUpperCase() + toolType.slice(1)} Tool`;
    }
  };

  const loadAvailableTools = async () => {
    try {
      setLoadingTools(true);
      setToolsError(null);
      const tools = await vapiAssistantService.listTools();
      console.log('Loaded tools from API:', tools);
      console.log('Number of tools loaded:', tools.length);
      
      // Transform VAPI tools to our AvailableTool interface with proper naming
      const transformedTools: AvailableTool[] = tools.map(tool => ({
        id: tool.id || `tool-${Date.now()}-${Math.random()}`,
        name: getToolDisplayName(tool),
        type: tool.type,
        description: tool.description || `${tool.type} tool`,
        orgId: (tool as any).orgId,
        createdAt: (tool as any).createdAt,
        updatedAt: (tool as any).updatedAt
      }));
      
      console.log('Transformed tools:', transformedTools);
      console.log('Tool IDs available:', transformedTools.map(t => t.id));
      setAvailableTools(transformedTools);
    } catch (error) {
      console.error('Error loading available tools:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to load tools';
      setToolsError(errorMessage);
      
      if (errorMessage.includes('API key not configured')) {
        toast({
          title: "VAPI API Key Required",
          description: "Please configure your VAPI API key in environment variables to fetch tools.",
          variant: "destructive"
        });
      } else {
        toast({
          title: "Error loading tools",
          description: errorMessage,
          variant: "destructive"
        });
      }
    } finally {
      setLoadingTools(false);
    }
  };

  const toggleToolExpansion = (toolType: string) => {
    setExpandedTools(prev => ({
      ...prev,
      [toolType]: !prev[toolType]
    }));
  };

  const availableToolsForSelect = [
    {
      type: 'function',
      name: 'Custom Function',
      description: 'Execute custom JavaScript functions',
      icon: Code,
      template: {
        type: 'function' as const,
        name: 'Custom Function',
        description: 'Execute custom logic',
        id: '',
        orgId: '',
        createdAt: '',
        updatedAt: '',
        function: {
          name: 'myFunction',
          description: 'Custom function description',
          parameters: {
            type: 'object' as const,
            properties: {},
            required: []
          }
        }
      } as Partial<VapiFunctionTool>
    },
    {
      type: 'apiRequest',
      name: 'API Request',
      description: 'Call external APIs and webhooks',
      icon: ExternalLink,
      template: {
        type: 'apiRequest' as const,
        name: 'API Call',
        description: 'Make an API request',
        id: '',
        orgId: '',
        createdAt: '',
        updatedAt: '',
        method: 'POST' as const,
        url: '',
        timeoutSeconds: 20,
        headers: {},
        body: {}
      } as Partial<VapiApiRequestTool>
    }
  ];

  // Legacy functions removed - tools are now handled by ID selection

  const handleSelectTool = (toolId: string) => {
    console.log('Tool selection changed:', toolId);
    console.log('Current selected tools:', selectedTools);
    console.log('Current form data tools:', data.tools);
    
    if (selectedTools.includes(toolId)) {
      // Remove tool
      const newSelectedTools = selectedTools.filter(id => id !== toolId);
      setSelectedTools(newSelectedTools);
      console.log('Removing tool, new selected tools:', newSelectedTools);
      
      // Remove from form data - handle both tool objects and tool IDs
      const currentTools = data.tools || [];
      const newTools = currentTools.filter(tool => {
        if (typeof tool === 'string') {
          return tool !== toolId;
        } else if (tool && typeof tool === 'object') {
          return (tool as any).id !== toolId;
        }
        return true;
      });
      console.log('New form data tools after removal:', newTools);
      updateFormData('tools', newTools);
    } else {
      // Add tool - just store the tool ID
      const newSelectedTools = [...selectedTools, toolId];
      setSelectedTools(newSelectedTools);
      console.log('Adding tool, new selected tools:', newSelectedTools);
      
      // Add to form data as tool ID (VAPI expects tool IDs, not full objects)
      const currentTools = data.tools || [];
      const newTools = [...currentTools, toolId];
      console.log('New form data tools after addition:', newTools);
      updateFormData('tools', newTools);
    }
  };

  const removeTool = (toolId: string) => {
    handleSelectTool(toolId); // This will remove it since it's already selected
  };

  const handlePredefinedFunctionChange = (functionName: keyof typeof predefinedFunctions, value: boolean | string) => {
    const newPredefinedFunctions = { ...predefinedFunctions, [functionName]: value };
    setPredefinedFunctions(newPredefinedFunctions);
    
    // Update form data with predefined function settings
    updateFormData('advanced', {
      ...data.advanced,
      endCallFunctionEnabled: newPredefinedFunctions.endCallFunction,
      dialKeypadEnabled: newPredefinedFunctions.dialKeypad,
      forwardingPhoneNumber: newPredefinedFunctions.forwardingPhoneNumber
    });
  };

  const openCreateTool = () => {
    setToolForm({
      name: '',
      description: '',
      async: true,
      strict: true,
      serverUrl: '',
      secretToken: '',
      timeout: 20,
      headers: {},
      parameters: {
        type: 'object',
        properties: {},
        required: []
      }
    });
    setEditingTool(null);
    setIsEditing(false);
    setCreateToolOpen(true);
  };

  const openEditTool = (tool: VapiToolUnion) => {
    setToolForm({
      name: tool.name || '',
      description: tool.description || '',
      async: true,
      strict: true,
      serverUrl: '',
      secretToken: '',
      timeout: 20,
      headers: {},
      parameters: tool.type === 'function' ? (tool as VapiFunctionTool).function?.parameters || { type: 'object' as const, properties: {}, required: [] as string[] } : { type: 'object' as const, properties: {}, required: [] as string[] }
    });
    setEditingTool(tool);
    setIsEditing(true);
    setSelectedToolType(tool.type);
    setCreateToolOpen(true);
  };

  const handleSaveTool = async () => {
    const currentTools = data.tools || [];
    
    try {
      if (isEditing && editingTool) {
        // Update existing tool via VAPI API
        const toolId = (editingTool as any).id;
        if (toolId) {
          let updateData: any;
          
          if (editingTool.type === 'function') {
            // For function tools, name and description should ONLY be inside the function object
            updateData = {
              function: {
                name: toolForm.name.toLowerCase().replace(/\s+/g, '_'),
                description: toolForm.description,
                parameters: toolForm.parameters
              }
            };
          } else {
            // For non-function tools, include at top level
            updateData = {
              name: toolForm.name,
              description: toolForm.description
            };
          }
          
          console.log('Updating tool with data:', updateData);
          
          await vapiAssistantService.updateTool(toolId, updateData);
          
          // No need to update local form data since we store tool IDs, not objects
          // The tool details will be refreshed from availableTools list
          
          // Refresh available tools list
          await loadAvailableTools();
          
          toast({
            title: "Tool Updated",
            description: `${toolForm.name} has been updated successfully.`,
          });
        }
      } else {
        // Create new tool via VAPI API
        const toolTemplate = availableToolsForSelect.find(t => t.type === selectedToolType)?.template;
        if (toolTemplate) {
          let newToolData: any;
          
          if (selectedToolType === 'function') {
            // For function tools, name and description should ONLY be inside the function object
            newToolData = {
              type: 'function',
              function: {
                name: toolForm.name.toLowerCase().replace(/\s+/g, '_') || 'myFunction',
                description: toolForm.description || 'Custom function description',
                parameters: toolForm.parameters
              }
            };
          } else if (selectedToolType === 'apiRequest') {
            // For API request tools, include top-level properties
            newToolData = {
              type: 'apiRequest',
              name: toolForm.name || 'API Call',
              description: toolForm.description || 'Make an API request',
              method: 'POST',
              url: toolForm.serverUrl || '',
              timeoutSeconds: toolForm.timeout || 20,
              headers: toolForm.headers || {},
              body: {}
            };
          } else {
            // Default fallback
            newToolData = {
              ...toolTemplate,
              ...(toolTemplate.type !== 'function' && {
                name: toolForm.name || toolTemplate.name,
                description: toolForm.description || toolTemplate.description
              })
            };
          }
          
          console.log('Creating tool with data:', newToolData);
          
          // Create tool via VAPI API
          const createdTool = await vapiAssistantService.createTool(newToolData);
          console.log('Tool created via API:', createdTool);
          
          // Add tool ID to form data and selected tools
          const newTools = [...currentTools, createdTool.id];
          updateFormData('tools', newTools);
          setSelectedTools(prev => [...prev, createdTool.id]);
          
          // Auto-save the assistant with the new tool to ensure persistence
          if (assistant?.id) {
            try {
              console.log('Auto-saving assistant with new tool...');
              const assistantConfig = {
                model: {
                  ...data.model,
                  toolIds: newTools.map(tool => {
                    if (typeof tool === 'string') {
                      return tool; // Tool ID
                    } else if (tool && typeof tool === 'object') {
                      return (tool as any).id; // Extract ID from tool object
                    }
                    return null;
                  }).filter(Boolean)
                }
              };
              
              await vapiAssistantService.updateAssistant(assistant.id, assistantConfig);
              console.log('Assistant auto-saved with new tool');
              
              // Refresh available tools list
              await loadAvailableTools();
              
              // Notify parent component that assistant was updated
              onAssistantUpdate?.();
              
              toast({
                title: "Tool Created & Assistant Updated",
                description: `${toolForm.name} has been created and automatically added to your assistant.`,
              });
            } catch (autoSaveError) {
              console.error('Failed to auto-save assistant with new tool:', autoSaveError);
              
              // Refresh available tools list even if auto-save failed
              await loadAvailableTools();
              
              toast({
                title: "Tool Created",
                description: `${toolForm.name} has been created, but you need to manually click "Update Assistant" to save the association.`,
                variant: "default"
              });
            }
          } else {
            // No assistant ID provided, just refresh tools and show standard success
            await loadAvailableTools();
            
            toast({
              title: "Tool Created",
              description: `${toolForm.name} has been created successfully.`,
            });
          }
        }
      }
      
      setCreateToolOpen(false);
    } catch (error) {
      console.error('Error saving tool:', error);
      toast({
        title: "Error saving tool",
        description: error instanceof Error ? error.message : "Failed to save tool",
        variant: "destructive"
      });
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
  };

  const getSelectedToolsDetails = () => {
    return selectedTools.map(toolId => {
      const availableTool = availableTools.find(tool => tool.id === toolId);
      
      // Handle case where data.tools might contain tool IDs (strings) or tool objects
      let formTool: any = null;
      if (data.tools) {
        formTool = data.tools.find(tool => {
          if (typeof tool === 'string') {
            return tool === toolId;
          } else if (tool && typeof tool === 'object') {
            return (tool as any).id === toolId;
          }
          return false;
        });
      }
      
      return {
        id: toolId,
        name: availableTool?.name || (typeof formTool === 'object' ? formTool?.name : undefined) || 'Unknown Tool',
        type: availableTool?.type || (typeof formTool === 'object' ? formTool?.type : undefined) || 'function',
        description: availableTool?.description || (typeof formTool === 'object' ? formTool?.description : undefined) || ''
      };
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Predefined Functions Section */}
      <Card className="bg-white border border-gray-200 shadow-sm">
        <CardHeader className="pb-4">
          <CardTitle className="text-gray-900 text-lg font-semibold flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Predefined Functions
          </CardTitle>
          <CardDescription className="text-gray-500">
            Built-in functions for common use cases. You can enable them and configure them below.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Enable End Call Function */}
          <div className="flex items-center justify-between p-4 rounded-lg border">
            <div className="flex items-center gap-3">
              <Phone className="h-5 w-5 text-muted-foreground" />
              <div>
                <Label className="text-sm font-medium">Enable End Call Function</Label>
                <p className="text-xs text-muted-foreground">
                  This will allow the assistant to end the call from its side. (Best for gpt-4 and bigger models.)
                </p>
              </div>
            </div>
            <Switch
              checked={predefinedFunctions.endCallFunction}
              onCheckedChange={(checked) => handlePredefinedFunctionChange('endCallFunction', checked)}
            />
          </div>

          {/* Dial Keypad */}
          <div className="flex items-center justify-between p-4 rounded-lg border">
            <div className="flex items-center gap-3">
              <Hash className="h-5 w-5 text-muted-foreground" />
              <div>
                <Label className="text-sm font-medium">Dial Keypad</Label>
                <p className="text-xs text-muted-foreground">
                  This sets whether the assistant can dial digits on the keypad.
                </p>
              </div>
            </div>
            <Switch
              checked={predefinedFunctions.dialKeypad}
              onCheckedChange={(checked) => handlePredefinedFunctionChange('dialKeypad', checked)}
            />
          </div>

          {/* Forwarding Phone Number */}
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <PhoneCall className="h-5 w-5 text-muted-foreground" />
              <Label className="text-sm font-medium">Forwarding Phone Number</Label>
            </div>
            <Input
              placeholder="+91 63884 49807"
              value={predefinedFunctions.forwardingPhoneNumber}
              onChange={(e) => handlePredefinedFunctionChange('forwardingPhoneNumber', e.target.value)}
              className="ml-8"
            />
          </div>
        </CardContent>
      </Card>

      {/* Tools Overview */}
      <Card className="bg-white border border-gray-200 shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div>
          <CardTitle className="text-gray-900 text-lg font-semibold flex items-center gap-2">
            <Settings className="h-5 w-5" />
                Tools
          </CardTitle>
          <CardDescription className="text-gray-500">
                Tools enable voicebots to perform actions during calls. Add tools from the Tools Library to connect with Make.com or GHL workflows, or create custom tools with your backend.
              </CardDescription>
            </div>
            <Button 
              disabled
              className="bg-gray-300 text-gray-500 cursor-not-allowed flex items-center gap-2"
            >
              <Plus className="h-4 w-4" />
              Create New Tool
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Select Tools */}
      <Card className="bg-white border border-gray-200 shadow-sm">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-gray-900 text-lg font-semibold">Select Tools</CardTitle>
              <CardDescription className="text-gray-500">
                Choose from available tools to add to your assistant.
          </CardDescription>
            </div>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={loadAvailableTools}
              disabled={loadingTools}
              className="flex items-center gap-2"
            >
              <RefreshCw className={`h-4 w-4 ${loadingTools ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </CardHeader>
        <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
              <Label className="text-sm font-medium text-gray-700">Available Tools</Label>
              {toolsError ? (
                <div className="text-center py-4">
                  <p className="text-red-500 text-sm mb-2">{toolsError}</p>
                  <Button variant="outline" size="sm" onClick={loadAvailableTools}>
                    Retry
                  </Button>
                </div>
              ) : (
                <Select disabled>
                  <SelectTrigger className="w-full border-gray-300 bg-gray-50 text-gray-600 cursor-not-allowed">
                    <SelectValue placeholder={loadingTools ? "Loading tools..." : "Select a tool to add..."} />
                      </SelectTrigger>
                  <SelectContent>
                    {availableTools.length === 0 && !loadingTools ? (
                      <div className="p-4 text-center text-gray-500">
                        No tools available. Create tools first using the "Create New Tool" button.
                      </div>
                    ) : (
                      availableTools
                        .filter(tool => !selectedTools.includes(tool.id))
                        .map(tool => (
                          <SelectItem key={tool.id} value={tool.id}>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{tool.name}</span>
                              <span className="text-xs text-gray-500">({tool.type})</span>
                            </div>
                          </SelectItem>
                        ))
                    )}
                      </SelectContent>
                    </Select>
              )}
                </div>
          </div>
        </CardContent>
      </Card>

      {/* Selected Tools List */}
      {selectedTools.length > 0 && (
        <Card className="bg-white border border-gray-200 shadow-sm">
              <CardHeader className="pb-4">
            <CardTitle className="text-gray-900 text-lg font-semibold">Selected Tools</CardTitle>
            <CardDescription className="text-gray-500">
              Tools currently added to your assistant.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {getSelectedToolsDetails().map(tool => (
                <div key={tool.id} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg bg-green-50">
                  <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                      <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                      <span className="text-sm font-medium text-gray-700">Enabled</span>
                    </div>
                    <div>
                      <div className="font-medium text-gray-900">{tool.name}</div>
                      <div className="text-sm text-gray-500 font-mono">{tool.id}</div>
                      {tool.description && (
                        <div className="text-xs text-gray-600 mt-1">{tool.description}</div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled
                      className="text-gray-400 cursor-not-allowed"
                    >
                      <Settings className="h-4 w-4" />
                    </Button>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    disabled
                    className="text-gray-400 cursor-not-allowed"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                  </div>
                </div>
          ))}
        </div>
          </CardContent>
        </Card>
      )}

      {/* Right Side Panel Tool Tab */}
      <RightSidePanelToolTab
        open={createToolOpen}
        onClose={() => setCreateToolOpen(false)}
        isEditing={isEditing}
        toolForm={toolForm}
        setToolForm={setToolForm}
        onSave={handleSaveTool}
      />
    </div>
  );
};

export default ToolsTab; 