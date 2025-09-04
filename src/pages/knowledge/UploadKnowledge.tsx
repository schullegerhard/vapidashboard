import React, { useState } from 'react';
import { Upload, ArrowLeft, FileText, FileIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useNavigate, useParams } from 'react-router-dom';
import { vapiService } from '@/services/vapiService';
import { useToast } from '@/hooks/use-toast';

const UploadKnowledge: React.FC = () => {
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const navigate = useNavigate();
  const { id } = useParams();
  const { toast } = useToast();

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    
    // Show selected files before uploading
    setSelectedFiles(Array.from(files));
  };

  const startUpload = async () => {
    if (selectedFiles.length === 0) return;

    try {
      setUploading(true);
      
      // Upload all selected files
      for (const file of selectedFiles) {
        await vapiService.uploadFile(file, 'knowledge-base');
      }
      
      toast({
        title: "Success",
        description: `${selectedFiles.length} file(s) uploaded successfully!`,
      });
      
      // Navigate back to knowledge page
      navigate('/knowledge');
    } catch (error) {
      console.error('Error uploading files:', error);
      toast({
        title: "Error",
        description: "Failed to upload files. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFileUpload(e.target.files);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFileUpload(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
  };

  // Get file icon based on type
  const getFileIcon = (file: File) => {
    if (file.type.includes('pdf')) return <FileText className="h-4 w-4" />;
    return <FileIcon className="h-4 w-4" />;
  };

  // Format file size
  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  return (
    <div className="flex h-full flex-col bg-background">
      {/* Header */}
      <div className="bg-white p-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/knowledge')}
            className="h-8 w-8 p-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <h1 className="text-xl font-semibold">Upload Knowledge</h1>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 overflow-auto">
        <div className="max-w-3xl mx-auto">
          {/* Drop zone */}
          <div 
            className={`relative rounded-lg transition-all duration-200 ${
              dragOver 
                ? 'border-primary bg-primary/5 border-dashed' 
                : 'bg-background hover:bg-accent/30 border-dashed'
            } border-2 border-muted-foreground/20 hover:border-primary/40`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
          >
            <div className="p-8 text-center">
              <div className="mx-auto w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                <Upload className="h-6 w-6 text-primary" />
              </div>
              <h3 className="text-lg font-medium mb-2">Drag files here</h3>
              <p className="text-muted-foreground text-sm mb-4">
                or
              </p>
              
              <input
                id="file-upload"
                type="file"
                className="hidden"
                onChange={handleInputChange}
                multiple
                accept=".pdf,.doc,.docx,.txt,.md,.csv,.json"
                disabled={uploading}
              />
              <Button 
                onClick={() => document.getElementById('file-upload')?.click()}
                disabled={uploading}
                variant="secondary"
                size="sm"
                className="px-4"
              >
                Browse Files
              </Button>
              
              <div className="mt-4 text-xs text-muted-foreground">
                Supported: PDF, DOC, DOCX, TXT, MD, CSV, JSON
              </div>
            </div>
          </div>
          
          {/* Selected files list */}
          {selectedFiles.length > 0 && (
            <div className="mt-6">
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-sm font-medium">{selectedFiles.length} file(s) selected</h3>
                {!uploading && (
                  <Button 
                    size="sm"
                    variant="ghost" 
                    className="h-7 text-xs"
                    onClick={() => setSelectedFiles([])}
                  >
                    Clear all
                  </Button>
                )}
              </div>
              
              <div className="space-y-2 mb-6">
                {selectedFiles.map((file, index) => (
                  <div key={index} className="flex items-center justify-between bg-accent/20 rounded-md p-2 pr-3">
                    <div className="flex items-center gap-2 overflow-hidden">
                      <div className="flex-shrink-0 w-8 h-8 rounded bg-primary/10 flex items-center justify-center">
                        {getFileIcon(file)}
                      </div>
                      <div className="overflow-hidden">
                        <p className="text-sm font-medium truncate">{file.name}</p>
                        <p className="text-xs text-muted-foreground">{formatFileSize(file.size)}</p>
                      </div>
                    </div>
                    {!uploading && (
                      <Button
                        variant="ghost" 
                        size="sm" 
                        className="h-6 w-6 p-0 hover:bg-red-50 hover:text-red-500"
                        onClick={() => removeFile(index)}
                      >
                        ×
                      </Button>
                    )}
                  </div>
                ))}
              </div>
              
              <Button 
                onClick={startUpload}
                disabled={uploading || selectedFiles.length === 0}
                className="w-full gap-2"
              >
                <Upload className="h-4 w-4" />
                {uploading ? 'Uploading...' : `Upload ${selectedFiles.length} file(s)`}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default UploadKnowledge;