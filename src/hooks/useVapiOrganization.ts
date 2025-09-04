import { useQuery } from '@tanstack/react-query';
import { VapiOrganizationService, VapiOrganization } from '@/services/vapiOrganizationService';

export function useVapiOrganization() {
  return useQuery({
    queryKey: ['vapiOrganization'],
    queryFn: () => VapiOrganizationService.getOrganizationInfo(),
    enabled: true,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 1,
  });
}