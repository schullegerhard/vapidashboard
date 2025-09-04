import React, { useState, useEffect } from 'react';
import { ArrowLeft, Upload, File, Trash2, Download, AlertCircle, CheckCircle, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { VapiKnowledgeBase, VapiKnowledgeBaseFile } from '@/types/vapi';
import { vapiService } from '@/services/vapiService';
import { useToast } from '@/hooks/use-toast';

interface KnowledgeBaseDetailProps {
  knowledgeBaseId: string;
  onBack: () => void;
}

const KnowledgeBaseDetail: React.FC<KnowledgeBaseDetailProps> = ({
  knowledgeBaseId,
  onBack
}) => {
  const [knowledgeBase, setKnowledgeBase] = useState<VapiKnowledgeBase | null>(null);
  const [files, setFiles] = useState<VapiKnowledgeBaseFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const fetchKnowledgeBase = async () => {
    try {
      setLoading(true);
      const data = await vapiService.getKnowledgeBase(knowledgeBaseId);
      setKnowledgeBase(data);
      // Note: VAPI API might not have a direct endpoint for files, 
      // this is a placeholder structure based on typical patterns
      // setFiles(await vapiService.getKnowledgeBaseFiles(knowledgeBaseId));
    } catch (error) {
      console.error('Error fetching knowledge base:', error);
      toast({
        title: "Error",
        description: "Failed to fetch knowledge base details. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchKnowledgeBase();
  }, [knowledgeBaseId]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploading(true);
      await vapiService.uploadFileToKnowledgeBase(knowledgeBaseId, file);
      
      toast({
        title: "Success",
        description: "File uploaded successfully!",
      });
      
      // Refresh the knowledge base data
      fetchKnowledgeBase();
    } catch (error) {
      console.error('Error uploading file:', error);
      toast({
        title: "Error",
        description: "Failed to upload file. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      // Reset the input
      e.target.value = '';
    }
  };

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

  const formatFileSize = (bytes: number) => {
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
          <p className="mt-2 text-gray-600">Loading knowledge base...</p>
        </div>
      </div>
    );
  }

  if (!knowledgeBase) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Knowledge Base Not Found</h2>
          <p className="text-gray-600 mb-4">The requested knowledge base could not be found.</p>
          <Button onClick={onBack}>Go Back</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Header */}
      <div className="border-b bg-white p-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={onBack}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-semibold text-gray-900">{knowledgeBase.name}</h1>
              <div className="flex items-center gap-2">
                {getStatusIcon(knowledgeBase.status)}
                <Badge variant={getStatusVariant(knowledgeBase.status)} className="capitalize">
                  {knowledgeBase.status}
                </Badge>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Label htmlFor="file-upload" className="cursor-pointer">
              <Button disabled={uploading} className="gap-2">
                <Upload className="h-4 w-4" />
                {uploading ? 'Uploading...' : 'Upload Files'}
              </Button>
            </Label>
            <Input
              id="file-upload"
              type="file"
              className="hidden"
              onChange={handleFileUpload}
              accept=".pdf,.doc,.docx,.txt,.md,.csv,.json"
              multiple
            />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6 space-y-6">
        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-gray-900">
                {knowledgeBase.numDocuments || 0}
              </div>
              <div className="text-sm text-gray-600">Documents</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-gray-900">
                {knowledgeBase.size ? formatFileSize(knowledgeBase.size) : 'N/A'}
              </div>
              <div className="text-sm text-gray-600">Total Size</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-gray-900 capitalize">
                {knowledgeBase.provider}
              </div>
              <div className="text-sm text-gray-600">Provider</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-gray-900">
                {formatDate(knowledgeBase.createdAt).split(',')[0]}
              </div>
              <div className="text-sm text-gray-600">Created</div>
            </CardContent>
          </Card>
        </div>

        {/* Files Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <File className="h-5 w-5" />
              Files
            </CardTitle>
            <CardDescription>
              Manage the documents in this knowledge base
            </CardDescription>
          </CardHeader>
          <CardContent>
            {files.length === 0 ? (
              <div className="text-center py-12">
                <File className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">No files uploaded yet</h3>
                <p className="text-gray-600 mb-4">
                  Upload your first document to start building your knowledge base.
                </p>
                <Label htmlFor="file-upload-empty" className="cursor-pointer">
                  <Button className="gap-2">
                    <Upload className="h-4 w-4" />
                    Upload Files
                  </Button>
                </Label>
                <Input
                  id="file-upload-empty"
                  type="file"
                  className="hidden"
                  onChange={handleFileUpload}
                  accept=".pdf,.doc,.docx,.txt,.md,.csv,.json"
                  multiple
                />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Uploaded</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {files.map((file) => (
                    <TableRow key={file.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <File className="h-4 w-4 text-gray-500" />
                          <span className="font-medium">{file.name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{file.type}</Badge>
                      </TableCell>
                      <TableCell>{formatFileSize(file.size)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {getStatusIcon(file.status)}
                          <Badge variant={getStatusVariant(file.status)} className="capitalize">
                            {file.status}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-gray-500">
                        {formatDate(file.uploadedAt)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {file.url && (
                            <Button variant="ghost" size="sm">
                              <Download className="h-4 w-4" />
                            </Button>
                          )}
                          <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default KnowledgeBaseDetail;