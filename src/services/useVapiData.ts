import { useQuery, UseQueryResult } from '@tanstack/react-query';
import { 
  VapiCall, 
  VapiAssistant, 
  VapiOverview, 
  VapiMetrics, 
  VapiAssistantMetrics,
  VapiChatLog,
  VapiQueryParams 
} from '@/types/vapi';
import { VapiCallAnalysisService } from './vapiCallAnalysisService';

// Custom hook for fetching call logs
export function useCallLogs(params?: VapiQueryParams): UseQueryResult<VapiCall[], Error> {
  return useQuery({
    queryKey: ['callLogs', params],
    queryFn: () => VapiCallAnalysisService.getCallLogs(params),
    staleTime: 120000, // 2 minutes - increased for better performance
    refetchInterval: 300000, // 5 minutes - reduced frequency
    gcTime: 600000, // 10 minutes cache time
    enabled: !!params?.assistantId, // Only fetch when assistant is selected
  });
}

// Custom hook for fetching recent call logs
export function useRecentCallLogs(): UseQueryResult<VapiCall[], Error> {
  return useQuery({
    queryKey: ['recentCallLogs'],
    queryFn: () => VapiCallAnalysisService.getRecentCallLogs(),
    staleTime: 30000,
    refetchInterval: 60000,
  });
}

// Custom hook for fetching chat logs
export function useChatLogs(params?: VapiQueryParams): UseQueryResult<VapiChatLog[], Error> {
  return useQuery({
    queryKey: ['chatLogs', params],
    queryFn: () => VapiCallAnalysisService.getChatLogs(params),
    staleTime: 30000,
    refetchInterval: 60000,
  });
}

// Custom hook for fetching overview data
export function useOverview(): UseQueryResult<VapiOverview, Error> {
  return useQuery({
    queryKey: ['overview'],
    queryFn: () => VapiCallAnalysisService.getOverview(),
    staleTime: 30000,
    refetchInterval: 60000,
  });
}

// Custom hook for fetching detailed metrics
export function useMetrics(): UseQueryResult<VapiMetrics, Error> {
  return useQuery({
    queryKey: ['metrics'],
    queryFn: () => VapiCallAnalysisService.getMetrics(),
    staleTime: 30000,
    refetchInterval: 60000,
  });
}

// Custom hook for fetching assistants
export function useAssistants(params?: VapiQueryParams): UseQueryResult<VapiAssistant[], Error> {
  return useQuery({
    queryKey: ['assistants', params],
    queryFn: () => VapiCallAnalysisService.getAssistants(params),
    staleTime: 600000, // 10 minutes - assistants change less frequently
    refetchInterval: false, // Disable automatic refetch
    gcTime: 1800000, // 30 minutes cache time
  });
}

// Custom hook for fetching a specific call by ID
export function useCall(callId: string): UseQueryResult<VapiCall | null, Error> {
  return useQuery({
    queryKey: ['call', callId],
    queryFn: () => VapiCallAnalysisService.getCallById(callId),
    enabled: !!callId,
    staleTime: 60000,
  });
}

// Custom hook for fetching assistant metrics
export function useAssistantMetrics(assistantId: string): UseQueryResult<VapiAssistantMetrics, Error> {
  return useQuery({
    queryKey: ['assistantMetrics', assistantId],
    queryFn: () => VapiCallAnalysisService.getAssistantMetrics(assistantId),
    enabled: !!assistantId,
    staleTime: 60000,
    refetchInterval: 300000,
  });
}

// Custom hook for fetching all assistant metrics
export function useAllAssistantMetrics(): UseQueryResult<VapiAssistantMetrics[], Error> {
  return useQuery({
    queryKey: ['allAssistantMetrics'],
    queryFn: () => VapiCallAnalysisService.getAllAssistantMetrics(),
    staleTime: 60000,
    refetchInterval: 300000,
  });
}

// Custom hook for fetching calls by date range
export function useCallsByDateRange(startDate: Date, endDate: Date): UseQueryResult<VapiCall[], Error> {
  return useQuery({
    queryKey: ['callsByDateRange', startDate.toISOString(), endDate.toISOString()],
    queryFn: () => VapiCallAnalysisService.getCallsByDateRange(startDate, endDate),
    enabled: !!startDate && !!endDate,
    staleTime: 60000,
  });
}

// Custom hook for fetching calls by status
export function useCallsByStatus(status: string): UseQueryResult<VapiCall[], Error> {
  return useQuery({
    queryKey: ['callsByStatus', status],
    queryFn: () => VapiCallAnalysisService.getCallsByStatus(status),
    enabled: !!status,
    staleTime: 60000,
  });
}

// Custom hook for fetching calls by assistant
export function useCallsByAssistant(assistantId: string): UseQueryResult<VapiCall[], Error> {
  return useQuery({
    queryKey: ['callsByAssistant', assistantId],
    queryFn: () => VapiCallAnalysisService.getCallsByAssistant(assistantId),
    enabled: !!assistantId,
    staleTime: 60000,
  });
}

// Custom hook for fetching a specific assistant
export function useAssistant(assistantId: string): UseQueryResult<VapiAssistant | null, Error> {
  return useQuery({
    queryKey: ['assistant', assistantId],
    queryFn: () => VapiCallAnalysisService.getAssistantById(assistantId),
    enabled: !!assistantId,
    staleTime: 300000, // 5 minutes
  });
}

// Additional exports for compatibility
export const useVapiDashboard = useOverview;
export const useVapiAssistants = useAssistants;
export const useVapiAssistantMetrics = useAssistantMetrics;
export const useVapiCallLogs = useCallLogs;
export const useVapiCall = useCall;
export const useVapiMetrics = useMetrics;