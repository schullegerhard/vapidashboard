import React from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { ArrowLeft, Save, Code, Plus, X } from 'lucide-react';

interface ToolFormData {
  name: string;
  description: string;
  async: boolean;
  strict: boolean;
  serverUrl: string;
  secretToken: string;
  timeout: number;
  headers: Record<string, string>;
  parameters: {
    type: 'object';
    properties: Record<string, any>;
    required?: string[];
  };
}

interface RightSidePanelToolTabProps {
  open: boolean;
  onClose: () => void;
  isEditing: boolean;
  toolForm: ToolFormData;
  setToolForm: React.Dispatch<React.SetStateAction<ToolFormData>>;
  onSave: () => void;
}

const RightSidePanelToolTab: React.FC<RightSidePanelToolTabProps> = ({
  open,
  onClose,
  isEditing,
  toolForm,
  setToolForm,
  onSave
}) => {
  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent 
        className="w-full p-0 !max-w-none !w-[75vw]" 
        style={{ width: '75vw !important', maxWidth: '75vw !important', minWidth: '75vw' }}
        side="right"
      >
        <SheetHeader className="hidden">
          <SheetTitle>{isEditing ? 'Edit Tool' : 'Create New Tool'}</SheetTitle>
        </SheetHeader>

        {/* Tool Header */}
        <div className="p-6 border-b bg-gradient-to-r from-orange-50 to-orange-100/50">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="h-8 w-8"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-orange-200 rounded-lg">
                  <Code className="h-6 w-6 text-orange-700" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    {isEditing ? toolForm.name || 'Edit Tool' : 'function_tool'}
                  </h2>
                  {!isEditing && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <span className="font-mono">function</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" className="flex items-center gap-2">
                <Code className="h-4 w-4" />
                Code
              </Button>
              <Button 
                onClick={onSave}
                className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2"
              >
                <Save className="h-4 w-4" />
                Save
              </Button>
            </div>
          </div>
        </div>

        {/* Tool Configuration */}
        <div className="p-6 space-y-6 overflow-y-auto max-h-[calc(100vh-120px)]">
          {/* Basic Information */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="tool-name" className="text-base font-semibold">Tool Name</Label>
              <Input
                id="tool-name"
                value={toolForm.name}
                onChange={(e) => setToolForm({ ...toolForm, name: e.target.value })}
                className="mt-2"
                placeholder="Enter tool name"
              />
            </div>
            
            <div>
              <Label htmlFor="tool-description" className="text-base font-semibold">Description</Label>
              <div className="mt-2 relative">
                <Textarea
                  id="tool-description"
                  value={toolForm.description}
                  onChange={(e) => setToolForm({ ...toolForm, description: e.target.value })}
                  placeholder="Describe the tool in a few sentences"
                  rows={4}
                  maxLength={1000}
                />
                <span className="absolute bottom-2 right-2 text-xs text-gray-400">
                  {toolForm.description.length}/1000
                </span>
              </div>
            </div>
          </div>

          {/* Options */}
          <div className="space-y-4">
            <h3 className="text-base font-semibold">Options</h3>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="font-medium">Async</Label>
                  <p className="text-sm text-gray-500">Tool executes asynchronously</p>
                </div>
                <Switch
                  checked={toolForm.async}
                  onCheckedChange={(checked) => setToolForm({ ...toolForm, async: checked })}
                />
              </div>
              
              <div className="flex items-center justify-between">
                <div>
                  <Label className="font-medium">Strict</Label>
                  <p className="text-sm text-gray-500">Enforces strict parameter validation</p>
                </div>
                <Switch
                  checked={toolForm.strict}
                  onCheckedChange={(checked) => setToolForm({ ...toolForm, strict: checked })}
                />
              </div>
            </div>
          </div>

          {/* Parameters */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Parameters</h3>
              <div className="flex items-center gap-2">
                <span className="text-sm text-gray-500">Visual Editor</span>
                <Switch defaultChecked />
                <span className="text-sm text-gray-500">JSON</span>
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label className="font-medium">Properties</Label>
                <Button variant="outline" size="sm" className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  Add Property
                </Button>
              </div>
              
              <div className="border border-dashed border-gray-300 rounded-lg p-8 text-center text-gray-500">
                No properties configured. Click "Add Property" to add your first property.
              </div>
            </div>
          </div>

          {/* Server Settings */}
          <div className="space-y-4">
            <h3 className="text-base font-semibold">Server Settings</h3>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="server-url">Server URL</Label>
                <Input
                  id="server-url"
                  value={toolForm.serverUrl}
                  onChange={(e) => setToolForm({ ...toolForm, serverUrl: e.target.value })}
                  placeholder="https://api.example.com/function"
                  className="mt-1"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="secret-token">Secret Token</Label>
                  <Input
                    id="secret-token"
                    type="password"
                    value={toolForm.secretToken}
                    onChange={(e) => setToolForm({ ...toolForm, secretToken: e.target.value })}
                    placeholder="•••••••••••••••••••••••••••••••••"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="timeout">Timeout (seconds)</Label>
                  <Input
                    id="timeout"
                    type="number"
                    value={toolForm.timeout}
                    onChange={(e) => setToolForm({ ...toolForm, timeout: parseInt(e.target.value) || 20 })}
                    className="mt-1"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* HTTP Headers */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">HTTP Headers</h3>
              <Button variant="outline" size="sm" className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Add Header
              </Button>
            </div>
            
            <p className="text-sm text-gray-500">Custom HTTP headers to include in API requests to your server</p>
            
            <div className="border border-dashed border-gray-300 rounded-lg p-8 text-center text-gray-500">
              No headers configured. Click "Add Header" to add your first header.
            </div>
          </div>

          {/* Messages */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold">Messages</h3>
              <Button variant="outline" size="sm" className="flex items-center gap-2">
                <Plus className="h-4 w-4" />
                Add Message
              </Button>
            </div>
            
            <p className="text-sm text-gray-500">Configure messages to be spoken during different stages of tool execution</p>
            
            <div className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-medium">Request Start</h4>
                <Button variant="ghost" size="sm">
                  <X className="h-4 w-4" />
                </Button>
              </div>
              
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <input type="radio" id="default" name="request-start" defaultChecked className="text-green-600" />
                  <Label htmlFor="default">Default (server will use default message)</Label>
                </div>
                <div className="flex items-center gap-2">
                  <input type="radio" id="none" name="request-start" />
                  <Label htmlFor="none">None (no message will be spoken)</Label>
                </div>
                <div className="flex items-center gap-2">
                  <input type="radio" id="custom" name="request-start" />
                  <Label htmlFor="custom">Custom</Label>
                </div>
              </div>
              
              <div className="mt-4">
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="wait-message" />
                  <Label htmlFor="wait-message" className="text-sm">Wait for message to be spoken before triggering tool call</Label>
                </div>
              </div>
              
              <div className="mt-4">
                <div className="flex items-center justify-between">
                  <Label className="font-medium">Conditions</Label>
                  <Button variant="outline" size="sm" className="flex items-center gap-2">
                    <Plus className="h-4 w-4" />
                    Add Condition
                  </Button>
                </div>
                <p className="text-sm text-gray-400 italic mt-1">No conditions defined</p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button onClick={onSave} className="bg-blue-600 hover:bg-blue-700">
              {isEditing ? 'Save Changes' : 'Create Tool'}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default RightSidePanelToolTab; 