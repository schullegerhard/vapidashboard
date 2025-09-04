import React, { useState, useEffect } from 'react';
import { Upload, Search, File as FileIcon, Trash2, Download, AlertCircle, CheckCircle, Clock, Filter, Grid3X3, List, Plus, MoreVertical } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { VapiFile } from '@/types/vapi';
import { vapiService } from '@/services/vapiService';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

const Files: React.FC = () => {
  const [files, setFiles] = useState<VapiFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  const fetchFiles = async () => {
    try {
      setLoading(true);
      const data = await vapiService.getFiles();
      setFiles(data);
    } catch (error) {
      console.error('Error fetching files:', error);
      toast({
        title: "Error",
        description: "Failed to fetch files. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files;
    if (!selectedFiles || selectedFiles.length === 0) return;

    try {
      setUploading(true);
      
      // Upload all selected files
      for (const file of Array.from(selectedFiles)) {
        await vapiService.uploadFile(file, 'knowledge-base');
      }
      
      toast({
        title: "Success",
        description: `${selectedFiles.length} file(s) uploaded successfully!`,
      });
      
      // Refresh the file list
      fetchFiles();
    } catch (error) {
      console.error('Error uploading files:', error);
      toast({
        title: "Error",
        description: "Failed to upload files. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      // Reset the input
      e.target.value = '';
    }
  };

  const handleDeleteFile = async (fileId: string, fileName: string) => {
    if (!confirm(`Are you sure you want to delete "${fileName}"?`)) return;

    try {
      await vapiService.deleteFile(fileId);
      toast({
        title: "Success",
        description: "File deleted successfully!",
      });
      fetchFiles();
    } catch (error) {
      console.error('Error deleting file:', error);
      toast({
        title: "Error",
        description: "Failed to delete file. Please try again.",
        variant: "destructive",
      });
    }
  };

  const isTextFile = (file: VapiFile) => {
    const name = (file.name || file.originalName || '').toLowerCase();
    return (file.mimetype?.includes('text') || name.endsWith('.txt'));
  };

  const fetchFileText = async (file: VapiFile) => {
    const url = file.parsedTextUrl || file.url;
    if (!url) throw new Error('File URL not available for this item.');
    const res = await fetch(url);
    if (!res.ok) throw new Error('Failed to fetch file content');
    return await res.text();
  };

  const handleConvertToQA = async (file: VapiFile) => {
    try {
      setGeneratingId(file.id);
      toast({ title: 'Converting...', description: 'Generating Q&A pairs from this file.' });

      const sourceText = await fetchFileText(file);

      const { data, error } = await supabase.functions.invoke('generate-qa', {
        body: { text: sourceText, filename: file.name || file.originalName || 'file.txt' }
      });
      if (error) throw error;

      const qaText: string = (data as any)?.qaText || (data as any)?.generatedText || '';
      if (!qaText) throw new Error('No Q&A text was generated.');

      const baseName = (file.name || file.originalName || 'file').replace(/\.[^/.]+$/, '');
      const qaFile = new File([qaText], `Q&A ${baseName}.txt`, { type: 'text/plain' });

      await vapiService.uploadFile(qaFile, 'knowledge-base');

      toast({ title: 'Q&A created', description: `Added "Q&A ${baseName}.txt"` });
      fetchFiles();
    } catch (err: any) {
      console.error('Convert to Q&A error:', err);
      toast({ title: 'Error', description: err.message || 'Failed to convert file.', variant: 'destructive' });
    } finally {
      setGeneratingId(null);
    }
  };

  const getStatusIcon = (status: string | null) => {
    // Always show done status
    return <CheckCircle className="h-4 w-4 text-green-500" />;
  };

  const getStatusVariant = (status: string | null): "default" | "secondary" | "destructive" | "outline" => {
    // Always show default variant for "done" status
    return 'default';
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

  const formatFileSize = (bytes: number | null) => {
    if (bytes === null || bytes === undefined) return '0 B';
    
    // Convert to number if it's a string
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
    if (mimetype.includes('pdf')) return 'PDF File';
    if (mimetype.includes('csv')) return 'CSV File';
    if (mimetype.includes('text')) return 'Text File';
    if (mimetype.includes('json')) return 'JSON File';
    if (mimetype.includes('doc')) return 'Document';
    return mimetype.split('/')[1]?.toUpperCase() + ' File' || 'File';
  };

  // Filter files based on search and type
  const filteredFiles = files.filter(file => {
    const matchesSearch = file.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         file.originalName?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === 'all' || 
                       file.mimetype?.includes(typeFilter) ||
                       (typeFilter === 'pdf' && file.mimetype?.includes('pdf')) ||
                       (typeFilter === 'csv' && file.mimetype?.includes('csv')) ||
                       (typeFilter === 'text' && file.mimetype?.includes('text'));
    
    return matchesSearch && matchesType;
  });

  // Get unique file types for filter
  const fileTypes = Array.from(new Set(files.map(file => {
    if (file.mimetype?.includes('pdf')) return 'pdf';
    if (file.mimetype?.includes('csv')) return 'csv';
    if (file.mimetype?.includes('text')) return 'text';
    return 'other';
  })));

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading files...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Header */}
      <div className="bg-white p-6">
        <div className="flex items-center justify-between mb-4">
          <h1 className="font-semibold text-4xl text-black">Knowledge</h1>
          <Button 
            onClick={() => navigate(`/knowledge/${Date.now()}`)}
            size="sm"
            className="hover:scale-105 transition-all duration-200 text-xs text-[#000000] bg-[#000a00]/[0.07] hover:bg-[#000000]/[0.05] gap-2"
          >
            <Plus className="w-4 h-4" />
            Add Knowledge
          </Button>
        </div>
        <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1 w-fit">
          <Button
            variant={viewMode === 'grid' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('grid')}
            className="h-8 w-8 p-0"
          >
            <Grid3X3 className="h-4 w-4" />
          </Button>
          <Button
            variant={viewMode === 'list' ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setViewMode('list')}
            className="h-8 w-8 p-0"
          >
            <List className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6">
        {filteredFiles.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <FileIcon className="h-12 w-12 text-gray-400 mb-4" />
              <CardTitle className="text-xl text-gray-900 mb-2">
                {searchTerm || typeFilter !== 'all' ? 'No files found' : 'No files uploaded yet'}
              </CardTitle>
              <CardDescription className="text-center mb-6 max-w-md">
                {searchTerm || typeFilter !== 'all' 
                  ? 'Try adjusting your search terms or filters to find what you\'re looking for.'
                  : 'Upload your first file to get started with your knowledge base.'
                }
              </CardDescription>
              {!searchTerm && typeFilter === 'all' && (
                <Button 
                  onClick={() => document.getElementById('file-upload')?.click()}
                  className="gap-2"
                >
                  <Upload className="h-4 w-4" />
                  Upload Your First File
                </Button>
              )}
            </CardContent>
          </Card>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
            {filteredFiles.map((file) => (
              <Card key={file.id} className="group hover:shadow-lg transition-all duration-200 border-gray-200 hover:border-gray-300">
                <CardContent className="flex flex-col items-center p-6">
                  {/* File Icon */}
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-50 mb-4 group-hover:bg-blue-100 transition-colors">
                    <FileIcon className="h-8 w-8 text-blue-600" />
                  </div>
                  
                  {/* File Info */}
                  <div className="text-center mb-4 w-full">
                    <div className="font-semibold text-gray-900 text-sm mb-1 line-clamp-2 leading-tight">
                      {file.name || file.originalName || 'Unnamed File'}
                    </div>
                    <div className="text-xs text-gray-500 mb-3">
                      {getFileTypeFromMimetype(file.mimetype)}
                    </div>
                    
                    {/* Status Badge */}
                    <div className="flex items-center justify-center gap-2 mb-1">
                      {getStatusIcon(file.status)}
                       <span className="text-xs font-medium text-green-600">
                         Done
                       </span>
                    </div>
                    
                    {/* File Size */}
                    <div className="text-xs text-gray-400">
                      {formatFileSize(file.bytes)}
                    </div>
                  </div>
                  
                  {/* Action Menu */}
                  <div className="flex items-center justify-end w-full">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="outline" size="sm" className="h-9 px-3">
                          <MoreVertical className="h-3.5 w-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {file.url && (
                          <DropdownMenuItem onClick={() => window.open(file.url!, '_blank')}>
                            <Download className="h-3.5 w-3.5 mr-2" />
                            Download
                          </DropdownMenuItem>
                        )}
                        {isTextFile(file) && (
                          <DropdownMenuItem onClick={() => handleConvertToQA(file)} disabled={generatingId === file.id}>
                            {generatingId === file.id ? 'Converting…' : 'Convert into Q&A'}
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem
                          className="text-red-600 focus:text-red-700"
                          onClick={() => handleDeleteFile(file.id, file.name || file.originalName || 'File')}
                        >
                          <Trash2 className="h-3.5 w-3.5 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Size</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredFiles.map((file) => (
                  <TableRow key={file.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100">
                          <FileIcon className="h-4 w-4 text-blue-600" />
                        </div>
                        <div>
                          <div className="font-medium text-gray-900">
                            {file.name || file.originalName || 'Unnamed File'}
                          </div>
                          {file.originalName && file.name !== file.originalName && (
                            <div className="text-sm text-gray-500">{file.originalName}</div>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">
                        {getFileTypeFromMimetype(file.mimetype)}
                      </Badge>
                    </TableCell>
                    <TableCell>{formatFileSize(file.bytes)}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {getStatusIcon(file.status)}
                         <Badge variant={getStatusVariant(file.status)} className="capitalize">
                           Done
                         </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-gray-500">
                      {formatDate(file.createdAt)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {file.url && (
                              <DropdownMenuItem onClick={() => window.open(file.url!, '_blank')}>
                                <Download className="h-4 w-4 mr-2" />
                                Download
                              </DropdownMenuItem>
                            )}
                            {isTextFile(file) && (
                              <DropdownMenuItem onClick={() => handleConvertToQA(file)} disabled={generatingId === file.id}>
                                {generatingId === file.id ? 'Converting…' : 'Convert into Q&A'}
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              className="text-red-600 focus:text-red-700"
                              onClick={() => handleDeleteFile(file.id, file.name || file.originalName || 'File')}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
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

export default Files;