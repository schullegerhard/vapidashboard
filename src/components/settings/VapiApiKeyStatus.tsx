import { useState } from 'react';
import { AlertCircle, CheckCircle, Settings, Eye, EyeOff } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useVapiApiKeys, useSaveVapiApiKey, useDeleteVapiApiKey } from '@/hooks/useVapiApiKey';
import { Link } from 'react-router-dom';

interface VapiApiKeyStatusProps {
  showTitle?: boolean;
  compact?: boolean;
}

export const VapiApiKeyStatus = ({ showTitle = true, compact = false }: VapiApiKeyStatusProps) => {
  const { data: apiKeys, isLoading } = useVapiApiKeys();
  const saveApiKeyMutation = useSaveVapiApiKey();
  const deleteApiKeyMutation = useDeleteVapiApiKey();
  
  const [apiKey, setApiKey] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);

  const hasApiKey = !!(apiKeys && apiKeys.length > 0);

  const handleSave = async () => {
    if (apiKey.trim()) {
      await saveApiKeyMutation.mutateAsync({ apiKey: apiKey.trim(), organizationName: '' });
      setApiKey('');
      setIsExpanded(false);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteApiKeyMutation.mutateAsync(id);
    setApiKey('');
    setIsExpanded(false);
  };

  if (isLoading) {
    return (
      <div className={`animate-pulse ${compact ? 'h-16' : 'h-24'} bg-muted rounded-lg`} />
    );
  }

  if (compact && hasApiKey) {
    return (
      <Alert className="bg-green-50 border-green-200">
        <CheckCircle className="h-4 w-4 text-green-600" />
        <AlertDescription className="text-green-800">
          Vapi API key configured
        </AlertDescription>
      </Alert>
    );
  }

  if (compact && !hasApiKey) {
    return (
      <Alert className="bg-yellow-50 border-yellow-200">
        <AlertCircle className="h-4 w-4 text-yellow-600" />
        <AlertDescription className="text-yellow-800 flex items-center justify-between">
          <span>Vapi API key required</span>
          <Button variant="outline" size="sm" asChild className="ml-2">
            <Link to="/settings">Configure</Link>
          </Button>
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Card className="w-full">
      {showTitle && (
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Vapi API Configuration
          </CardTitle>
          <CardDescription>
            Configure your Vapi API key to access voice assistant features
          </CardDescription>
        </CardHeader>
      )}
      <CardContent className="space-y-4">
        {hasApiKey ? (
          <div className="space-y-4">
            <Alert className="bg-green-50 border-green-200">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                API key is configured and ready to use
                {apiKeys && apiKeys.length > 0 && (
                  <div className="text-xs text-green-600 mt-1">
                    {apiKeys.length} organization{apiKeys.length > 1 ? 's' : ''} configured
                  </div>
                )}
              </AlertDescription>
            </Alert>
            
            {isExpanded && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="new-api-key">Update API Key</Label>
                  <div className="relative">
                    <Input
                      id="new-api-key"
                      type={showApiKey ? 'text' : 'password'}
                      placeholder="Enter new Vapi API key"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowApiKey(!showApiKey)}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    >
                      {showApiKey ? (
                        <EyeOff className="h-4 w-4 text-gray-400" />
                      ) : (
                        <Eye className="h-4 w-4 text-gray-400" />
                      )}
                    </button>
                  </div>
                </div>
                
                <div className="flex gap-2">
                  <Button 
                    onClick={handleSave}
                    disabled={!apiKey.trim() || saveApiKeyMutation.isPending}
                    className="flex-1"
                  >
                    {saveApiKeyMutation.isPending ? 'Saving...' : 'Update API Key'}
                  </Button>
                  <Button variant="outline" onClick={() => setIsExpanded(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
            
            {!isExpanded && (
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setIsExpanded(true)}>
                  Update Key
                </Button>
                <Button variant="outline" asChild>
                  <Link to="/settings">Manage Organizations</Link>
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <Alert className="bg-yellow-50 border-yellow-200">
              <AlertCircle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-800">
                No API key configured. Voice assistant features will not be available until you add your Vapi API key.
              </AlertDescription>
            </Alert>
            
            <div className="space-y-2">
              <Label htmlFor="api-key">Vapi API Key</Label>
              <div className="relative">
                <Input
                  id="api-key"
                  type={showApiKey ? 'text' : 'password'}
                  placeholder="Enter your Vapi API key"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                >
                  {showApiKey ? (
                    <EyeOff className="h-4 w-4 text-gray-400" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-400" />
                  )}
                </button>
              </div>
            </div>
            
            <Button 
              onClick={handleSave}
              disabled={!apiKey.trim() || saveApiKeyMutation.isPending}
              className="w-full"
            >
              {saveApiKeyMutation.isPending ? 'Saving...' : 'Save API Key'}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};