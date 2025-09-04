import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { vapiService } from '@/services/vapiService';
import { VapiCreatePhoneNumberRequest, VapiUpdatePhoneNumberRequest } from '@/types/vapi';
import { toast } from '@/hooks/use-toast';

export function usePhoneNumbers() {
  return useQuery({
    queryKey: ['phoneNumbers'],
    queryFn: () => vapiService.getPhoneNumbers(),
  });
}

export function usePhoneNumber(id: string) {
  return useQuery({
    queryKey: ['phoneNumber', id],
    queryFn: () => vapiService.getPhoneNumber(id),
    enabled: !!id,
  });
}

export function useCreatePhoneNumber() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (phoneNumber: VapiCreatePhoneNumberRequest) => 
      vapiService.createPhoneNumber(phoneNumber),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['phoneNumbers'] });
      toast({
        title: "Success",
        description: "Phone number created successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to create phone number: ${error.message}`,
        variant: "destructive",
      });
    },
  });
}

export function useUpdatePhoneNumber() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: VapiUpdatePhoneNumberRequest }) => 
      vapiService.updatePhoneNumber(id, updates),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['phoneNumbers'] });
      queryClient.invalidateQueries({ queryKey: ['phoneNumber', id] });
      toast({
        title: "Success",
        description: "Phone number updated successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to update phone number: ${error.message}`,
        variant: "destructive",
      });
    },
  });
}

export function useDeletePhoneNumber() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (id: string) => vapiService.deletePhoneNumber(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['phoneNumbers'] });
      toast({
        title: "Success",
        description: "Phone number deleted successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: `Failed to delete phone number: ${error.message}`,
        variant: "destructive",
      });
    },
  });
}