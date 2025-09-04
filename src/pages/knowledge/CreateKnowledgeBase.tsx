import React, { useState } from 'react';
import { ArrowLeft, Database } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { VapiCreateKnowledgeBaseRequest } from '@/types/vapi';
import { vapiService } from '@/services/vapiService';
import { useToast } from '@/hooks/use-toast';

interface CreateKnowledgeBaseProps {
  onBack: () => void;
  onKnowledgeBaseCreated: () => void;
}

const CreateKnowledgeBase: React.FC<CreateKnowledgeBaseProps> = ({
  onBack,
  onKnowledgeBaseCreated
}) => {
  const [formData, setFormData] = useState<VapiCreateKnowledgeBaseRequest>({
    name: '',
    provider: 'trieve',
    createPlan: {
      type: 'create'
    },
  });
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleInputChange = (field: keyof VapiCreateKnowledgeBaseRequest, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name.trim()) {
      toast({
        title: "Validation Error",
        description: "Knowledge base name is required.",
        variant: "destructive",
      });
      return;
    }

    try {
      setLoading(true);
      await vapiService.createKnowledgeBase(formData);
      
      toast({
        title: "Success",
        description: "Knowledge base created successfully!",
      });
      
      onKnowledgeBaseCreated();
    } catch (error) {
      console.error('Error creating knowledge base:', error);
      toast({
        title: "Error",
        description: "Failed to create knowledge base. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Header */}
      <div className="border-b bg-white p-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Create Knowledge Base</h1>
            <p className="text-gray-600">Set up a new knowledge repository for your AI assistant</p>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6">
        <div className="mx-auto max-w-2xl">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  Basic Information
                </CardTitle>
                <CardDescription>
                  Configure the basic settings for your knowledge base
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Knowledge Base Name *</Label>
                  <Input
                    id="name"
                    placeholder="e.g., Product Documentation, FAQ, Support Articles"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    required
                  />
                  <p className="text-sm text-gray-500">
                    This knowledge base will use Trieve as the provider for document storage and retrieval.
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Information Card */}
            <Card className="border-blue-200 bg-blue-50/50">
              <CardContent className="pt-6">
                <div className="flex items-start gap-3">
                  <Database className="h-5 w-5 text-blue-600 mt-0.5" />
                  <div>
                    <h3 className="font-medium text-blue-900 mb-1">Next Steps</h3>
                    <p className="text-sm text-blue-700">
                      After creating your knowledge base, you'll be able to upload documents and files 
                      to build your AI assistant's knowledge repository.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <div className="flex items-center justify-end gap-3 pt-6 border-t">
              <Button type="button" variant="outline" onClick={onBack}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? 'Creating...' : 'Create Knowledge Base'}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateKnowledgeBase;