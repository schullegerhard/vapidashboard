import React, { useState, useEffect } from 'react';
import { Plus, Search, Database, Clock, AlertCircle, CheckCircle, File } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { VapiKnowledgeBase } from '@/types/vapi';
import { vapiService } from '@/services/vapiService';
import { useToast } from '@/hooks/use-toast';

interface KnowledgeBasesListProps {
  onCreateKnowledgeBase: () => void;
  onViewKnowledgeBase: (knowledgeBaseId: string) => void;
  refreshTrigger: number;
}

const KnowledgeBasesList: React.FC<KnowledgeBasesListProps> = ({
  onCreateKnowledgeBase,
  onViewKnowledgeBase,
  refreshTrigger
}) => {
  const [knowledgeBases, setKnowledgeBases] = useState<VapiKnowledgeBase[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const { toast } = useToast();

  const fetchKnowledgeBases = async () => {
    try {
      setLoading(true);
      const data = await vapiService.getKnowledgeBases();
      setKnowledgeBases(data);
    } catch (error) {
      console.error('Error fetching knowledge bases:', error);
      toast({
        title: "Error",
        description: "Failed to fetch knowledge bases. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKnowledgeBases();
  }, [refreshTrigger]);

  const filteredKnowledgeBases = knowledgeBases.filter(kb =>
    kb.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'ready':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'processing':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusVariant = (status: string): "default" | "secondary" | "destructive" | "outline" => {
    switch (status) {
      case 'ready':
        return 'default';
      case 'processing':
        return 'secondary';
      case 'error':
        return 'destructive';
      default:
        return 'outline';
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatFileSize = (bytes?: number) => {
    if (!bytes) return 'N/A';
    const units = ['B', 'KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = 0;
    
    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }
    
    return `${size.toFixed(1)} ${units[unitIndex]}`;
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading knowledge bases...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Header */}
      <div className="border-b bg-white p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">Knowledge Bases</h1>
            <p className="text-gray-600">Manage your AI assistant's knowledge repositories</p>
          </div>
          <Button onClick={onCreateKnowledgeBase} className="gap-2">
            <Plus className="h-4 w-4" />
            Create Knowledge Base
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="border-b bg-white p-6">
        <div className="flex items-center gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <Input
              placeholder="Search knowledge bases..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6">
        {filteredKnowledgeBases.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <Database className="h-12 w-12 text-gray-400 mb-4" />
              <CardTitle className="text-xl text-gray-900 mb-2">
                {searchTerm ? 'No knowledge bases found' : 'No knowledge bases yet'}
              </CardTitle>
              <CardDescription className="text-center mb-6 max-w-md">
                {searchTerm 
                  ? 'Try adjusting your search terms to find what you\'re looking for.'
                  : 'Create your first knowledge base to start building your AI assistant\'s knowledge repository.'
                }
              </CardDescription>
              {!searchTerm && (
                <Button onClick={onCreateKnowledgeBase} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Create Your First Knowledge Base
                </Button>
              )}
            </CardContent>
          </Card>
        ) : (
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Documents</TableHead>
                  <TableHead>Size</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredKnowledgeBases.map((kb) => (
                  <TableRow 
                    key={kb.id} 
                    className="cursor-pointer hover:bg-gray-50"
                    onClick={() => onViewKnowledgeBase(kb.id)}
                  >
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100">
                          <File className="h-4 w-4 text-blue-600" />
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">{kb.name}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="capitalize">
                        {kb.provider}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(kb.status)}
                        <Badge variant={getStatusVariant(kb.status)} className="capitalize">
                          {kb.status}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>{kb.numDocuments || 0}</TableCell>
                    <TableCell>{formatFileSize(kb.size)}</TableCell>
                    <TableCell className="text-gray-500">
                      {formatDate(kb.createdAt)}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation();
                          onViewKnowledgeBase(kb.id);
                        }}
                      >
                        View Details
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        )}
      </div>
    </div>
  );
};

export default KnowledgeBasesList;