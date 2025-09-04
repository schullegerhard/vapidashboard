import { useQuery } from '@tanstack/react-query';

export interface VapiOrganization {
  id: string;
  name: string;
}

export function useVapiOrganization() {
  return useQuery({
    queryKey: ['vapiOrganization'],
    queryFn: async (): Promise<VapiOrganization | null> => {
      // Mock implementation - organization functionality disabled
      return null;
    },
    enabled: true,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 1,
  });
}