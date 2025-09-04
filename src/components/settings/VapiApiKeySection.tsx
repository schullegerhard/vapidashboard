import { useState, useEffect } from 'react';
import { Eye, EyeOff, Building2, Save, Trash2, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useVapiApiKeys, useSaveVapiApiKey, useDeleteVapiApiKey } from '@/hooks/useVapiApiKey';

export const VapiApiKeySection = () => {
  const [apiKey, setApiKey] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [showApiKey, setShowApiKey] = useState(false);
  const [isAddingNew, setIsAddingNew] = useState(false);
  
  const { data: apiKeys, isLoading } = useVapiApiKeys();
  const saveApiKey = useSaveVapiApiKey();
  const deleteApiKey = useDeleteVapiApiKey();


  const handleSave = () => {
    if (apiKey.trim()) {
      saveApiKey.mutate({ apiKey: apiKey.trim(), organizationName }, {
        onSuccess: () => {
          setIsAddingNew(false);
          setApiKey('');
          setOrganizationName('');
        }
      });
    }
  };

  const handleDelete = (id: string) => {
    deleteApiKey.mutate(id);
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-pulse">
          <div className="h-6 bg-muted rounded w-1/3 mb-4"></div>
          <div className="h-4 bg-muted rounded w-2/3 mb-6"></div>
          <div className="h-10 bg-muted rounded w-full"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl">
      <div className="mb-6">
        <h1 className="text-2xl font-semibold flex items-center gap-2">
          <Building2 className="h-6 w-6" />
          Add Organization
        </h1>
        <p className="text-muted-foreground mt-1">Manage your organization</p>
      </div>

      <div className="space-y-4">
        {/* Organizations List */}
        {apiKeys && apiKeys.length > 0 && (
          <div className="space-y-3">
            {apiKeys.map((apiKey) => (
              <div key={apiKey.id} className="flex items-center justify-between p-4 border rounded-lg bg-card">
                <div className="flex items-center gap-3">
                  <Building2 className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <div className="font-medium">
                      {apiKey.organization_name || `Organization ${apiKey.id.slice(0, 8)}`}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      Added {new Date(apiKey.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">Active</Badge>
                  <Button 
                    variant="destructive"
                    size="sm"
                    onClick={() => handleDelete(apiKey.id)}
                    disabled={deleteApiKey.isPending}
                    className="flex items-center gap-2"
                  >
                    <Trash2 className="h-4 w-4" />
                    {deleteApiKey.isPending ? 'Deleting...' : 'Delete'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Add New Organization */}
        <Collapsible open={isAddingNew} onOpenChange={setIsAddingNew}>
          <CollapsibleTrigger asChild>
            <Button 
              variant="ghost" 
              className="w-full justify-start p-4 h-auto border border-dashed rounded-lg hover:bg-muted/50"
            >
              <Plus className="h-4 w-4 mr-2" />
              New Organization
            </Button>
          </CollapsibleTrigger>
          
          <CollapsibleContent className="mt-4">
            <Card>
              <CardHeader>
                <CardTitle>Add New Organization</CardTitle>
                <CardDescription>
                  Enter your organization details and Vapi API key
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="new-organization-name">Organization Name</Label>
                  <Input
                    id="new-organization-name"
                    type="text"
                    value={organizationName}
                    onChange={(e) => setOrganizationName(e.target.value)}
                    placeholder="Enter organization name"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="new-api-key">API Key</Label>
                  <div className="relative">
                    <Input
                      id="new-api-key"
                      type={showApiKey ? 'text' : 'password'}
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="Enter your Vapi API key"
                      className="pr-10"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowApiKey(!showApiKey)}
                    >
                      {showApiKey ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <Button 
                    onClick={handleSave}
                    disabled={!apiKey.trim() || saveApiKey.isPending}
                    className="flex items-center gap-2"
                  >
                    <Save className="h-4 w-4" />
                    {saveApiKey.isPending ? 'Saving...' : 'Save Organization'}
                  </Button>
                  
                  <Button 
                    variant="outline"
                    onClick={() => {
                      setIsAddingNew(false);
                      setApiKey('');
                      setOrganizationName('');
                    }}
                  >
                    Cancel
                  </Button>
                </div>
              </CardContent>
            </Card>
          </CollapsibleContent>
        </Collapsible>
      </div>
    </div>
  );
};