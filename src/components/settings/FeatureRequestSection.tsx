import { useState, useCallback, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Plus, Send, Clock, CheckCircle, XCircle, AlertCircle, Upload, X, ChevronDown, ChevronUp } from 'lucide-react';

interface FeatureRequest {
  id: string;
  title: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  status: 'pending' | 'reviewing' | 'approved' | 'rejected' | 'implemented';
  created_at: string;
  updated_at: string;
  image_url?: string;
  user_email?: string;
}

export function FeatureRequestSection() {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<'low' | 'medium' | 'high'>('medium');
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [expandedRequests, setExpandedRequests] = useState<Set<string>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch feature requests
  const { data: featureRequests, isLoading } = useQuery({
    queryKey: ['feature-requests'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('feature_requests')
        .select(`
          *,
          profiles!feature_requests_user_id_fkey(email)
        `)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return (data || []).map((request: any) => ({
        ...request,
        user_email: request.profiles?.email || 'Unknown'
      })) as FeatureRequest[];
    },
  });

  // Upload image to Supabase storage
  const uploadImage = async (file: File, userId: string): Promise<string | null> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${userId}/${Date.now()}.${fileExt}`;

    const { data, error } = await supabase.storage
      .from('feature-requests')
      .upload(fileName, file);

    if (error) throw error;

    const { data: { publicUrl } } = supabase.storage
      .from('feature-requests')
      .getPublicUrl(fileName);

    return publicUrl;
  };

  // Create feature request mutation
  const createFeatureRequest = useMutation({
    mutationFn: async (newRequest: { title: string; description: string; priority: string; image?: File }) => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      setIsUploading(true);
      let imageUrl: string | null = null;

      // Upload image if provided
      if (newRequest.image) {
        imageUrl = await uploadImage(newRequest.image, user.id);
      }

      const { data, error } = await supabase
        .from('feature_requests')
        .insert({
          user_id: user.id,
          title: newRequest.title,
          description: newRequest.description,
          priority: newRequest.priority,
          image_url: imageUrl,
        })
        .select()
        .single();

      if (error) throw error;
      setIsUploading(false);
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['feature-requests'] });
      setTitle('');
      setDescription('');
      setPriority('medium');
      setSelectedImage(null);
      setImagePreview(null);
      setIsUploading(false);
      setShowForm(false);
      toast({
        title: "Feature request submitted",
        description: "Your feature request has been submitted successfully.",
      });
    },
    onError: (error) => {
      setIsUploading(false);
      toast({
        title: "Error",
        description: "Failed to submit feature request. Please try again.",
        variant: "destructive",
      });
    },
  });

  // Handle image selection
  const handleImageSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please select an image file.",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please select an image smaller than 5MB.",
        variant: "destructive",
      });
      return;
    }

    setSelectedImage(file);
    
    // Create preview
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  }, [toast]);

  // Handle paste
  const handlePaste = useCallback((event: React.ClipboardEvent) => {
    const items = event.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.startsWith('image/')) {
        const file = item.getAsFile();
        if (file) {
          setSelectedImage(file);
          
          // Create preview
          const reader = new FileReader();
          reader.onload = () => {
            setImagePreview(reader.result as string);
          };
          reader.readAsDataURL(file);
        }
        break;
      }
    }
  }, []);

  // Remove selected image
  const removeImage = useCallback(() => {
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      toast({
        title: "Error",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }
    createFeatureRequest.mutate({ title, description, priority, image: selectedImage || undefined });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4" />;
      case 'reviewing':
        return <AlertCircle className="h-4 w-4" />;
      case 'approved':
      case 'implemented':
        return <CheckCircle className="h-4 w-4" />;
      case 'rejected':
        return <XCircle className="h-4 w-4" />;
      default:
        return <Clock className="h-4 w-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'secondary';
      case 'reviewing':
        return 'outline';
      case 'approved':
        return 'default';
      case 'implemented':
        return 'default';
      case 'rejected':
        return 'destructive';
      default:
        return 'secondary';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'destructive';
      case 'medium':
        return 'outline';
      case 'low':
        return 'secondary';
      default:
        return 'secondary';
    }
  };

  const toggleExpanded = (requestId: string) => {
    const newExpanded = new Set(expandedRequests);
    if (newExpanded.has(requestId)) {
      newExpanded.delete(requestId);
    } else {
      newExpanded.add(requestId);
    }
    setExpandedRequests(newExpanded);
  };

  const truncateText = (text: string, maxLength: number) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-semibold">Feature Requests</h1>
          <p className="text-muted-foreground mt-1">
            Submit feature requests for VAPI and track their progress.
          </p>
        </div>
        <Button onClick={() => setShowForm(true)} disabled={showForm}>
          <Plus className="h-4 w-4 mr-2" />
          New Request
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle>Submit New Feature Request</CardTitle>
            <CardDescription>
              Describe the feature you'd like to see added to VAPI.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="title" className="text-sm font-medium mb-2 block">
                  Feature Title *
                </label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Brief title for your feature request..."
                  required
                />
              </div>
              
              <div>
                <label htmlFor="description" className="text-sm font-medium mb-2 block">
                  Description *
                </label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detailed description of the feature, use cases, and benefits..."
                  className="min-h-[120px]"
                  required
                />
              </div>

              <div>
                <label htmlFor="priority" className="text-sm font-medium mb-2 block">
                  Priority
                </label>
                <Select value={priority} onValueChange={(value: 'low' | 'medium' | 'high') => setPriority(value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium mb-2 block">
                  Reference Image (optional)
                </label>
                <div 
                  className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-4 text-center cursor-pointer hover:border-muted-foreground/50 transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                  onPaste={handlePaste}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageSelect}
                    className="hidden"
                  />
                  
                  {imagePreview ? (
                    <div className="relative">
                      <img 
                        src={imagePreview} 
                        alt="Preview" 
                        className="max-h-32 mx-auto rounded"
                      />
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        className="absolute top-0 right-0 h-6 w-6 p-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeImage();
                        }}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
                      <p className="text-sm text-muted-foreground">
                        Click to upload or paste an image
                      </p>
                      <p className="text-xs text-muted-foreground">
                        PNG, JPG, GIF up to 5MB
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <Button type="submit" disabled={createFeatureRequest.isPending || isUploading}>
                  <Send className="h-4 w-4 mr-2" />
                  {isUploading ? 'Uploading...' : createFeatureRequest.isPending ? 'Submitting...' : 'Submit Request'}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowForm(false);
                    setTitle('');
                    setDescription('');
                    setPriority('medium');
                    removeImage();
                  }}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {isLoading ? (
        <div className="text-center py-8">
          <p className="text-muted-foreground">Loading feature requests...</p>
        </div>
      ) : featureRequests && featureRequests.length > 0 ? (
        <ScrollArea className="h-[600px] pr-4">
          <div className="space-y-4">
            {featureRequests.map((request) => {
              const isExpanded = expandedRequests.has(request.id);
              const shouldShowToggle = request.title.length > 50 || request.description.length > 150;
              
              return (
                <Card 
                  key={request.id} 
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => toggleExpanded(request.id)}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-1 flex-1">
                        <div className="flex items-start gap-2">
                          <div className="flex-1">
                            <CardTitle className="text-lg leading-tight">
                              {isExpanded ? request.title : truncateText(request.title, 50)}
                            </CardTitle>
                            <p className={`text-sm text-muted-foreground mt-1 leading-relaxed ${
                              isExpanded ? '' : 'line-clamp-2'
                            }`}>
                              {request.description}
                            </p>
                          </div>
                          {shouldShowToggle && (
                            <div className="shrink-0 mt-1">
                              {isExpanded ? (
                                <ChevronUp className="h-4 w-4 text-muted-foreground" />
                              ) : (
                                <ChevronDown className="h-4 w-4 text-muted-foreground" />
                              )}
                            </div>
                          )}
                        </div>
                         <div className="flex items-center gap-2 mt-2">
                           <Badge variant={getStatusColor(request.status)} className="flex items-center gap-1">
                             {getStatusIcon(request.status)}
                             {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                           </Badge>
                           <Badge variant={getPriorityColor(request.priority)}>
                             {request.priority.charAt(0).toUpperCase() + request.priority.slice(1)} Priority
                           </Badge>
                           <Badge variant="outline" className="text-xs">
                             {request.user_email}
                           </Badge>
                         </div>
                      </div>
                      <p className="text-sm text-muted-foreground ml-4 shrink-0">
                        {new Date(request.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </CardHeader>
                  {isExpanded && request.image_url && (
                    <CardContent>
                      <div className="mt-3">
                        <img 
                          src={request.image_url} 
                          alt="Feature request reference" 
                          className="max-w-full h-auto max-h-48 rounded border"
                        />
                      </div>
                    </CardContent>
                  )}
                </Card>
              );
            })}
          </div>
        </ScrollArea>
      ) : (
        <div className="text-center py-8">
          <p className="text-muted-foreground">No feature requests yet.</p>
          <p className="text-sm text-muted-foreground mt-1">
            Click "New Request" to submit your first feature request.
          </p>
        </div>
      )}
    </div>
  );
}