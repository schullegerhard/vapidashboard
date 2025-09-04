import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from './useAuth';
import { useToast } from './use-toast';

interface VapiApiKey {
  id: string;
  user_id: string;
  api_key: string;
  organization_name?: string;
  organization_id?: string;
  created_at: string;
  updated_at: string;
}

export function useVapiApiKeys() {
  return useQuery({
    queryKey: ['vapiApiKeys'],
    queryFn: async () => {
      // Mock implementation - API keys functionality disabled
      return [] as VapiApiKey[];
    },
  });
}

export function useSaveVapiApiKey() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async ({ apiKey, organizationName }: { apiKey: string; organizationName?: string }) => {
      // Mock implementation - save API key functionality disabled
      return null;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vapiApiKeys'] });
      toast({
        title: "Success",
        description: "Organization added successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: `Failed to save API key: ${error.message}`,
        variant: "destructive",
      });
    },
  });
}

export function useDeleteVapiApiKey() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async (id: string) => {
      // Mock implementation - delete API key functionality disabled
      return null;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vapiApiKeys'] });
      toast({
        title: "Success",
        description: "Organization deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: `Failed to delete organization: ${error.message}`,
        variant: "destructive",
      });
    },
  });
}