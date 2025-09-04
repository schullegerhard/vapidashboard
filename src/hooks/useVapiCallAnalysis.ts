import { useQuery, UseQueryResult } from '@tanstack/react-query';
import { VapiCallAnalysisMetrics, VapiCallAnalysisParams } from '@/types/vapi';
import { VapiCallAnalysisService } from '@/services/vapiCallAnalysisService';

/**
 * Custom hook for fetching call analysis metrics
 * @param params - Parameters for filtering and configuring the analysis
 * @returns Query result with call analysis metrics
 */
export function useVapiCallAnalysis(
  params: VapiCallAnalysisParams = {}
): UseQueryResult<VapiCallAnalysisMetrics, Error> {
  return useQuery({
    queryKey: ['vapiCallAnalysis', params],
    queryFn: () => VapiCallAnalysisService.getCallAnalysisMetrics(params),
    staleTime: 180000, // 3 minutes - increased for better performance
    refetchInterval: false, // Disable automatic refetch to reduce load
    gcTime: 900000, // 15 minutes cache time
    retry: 2, // Reduced retry attempts
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
    enabled: !!params.assistantId, // Only fetch when assistant is selected
  });
}

/**
 * Custom hook for fetching call analysis metrics with specific time period
 * @param timePeriod - Number of days to analyze (default: 30)
 * @returns Query result with call analysis metrics
 */
export function useVapiCallAnalysisWithTimePeriod(
  timePeriod: number = 30
): UseQueryResult<VapiCallAnalysisMetrics, Error> {
  return useVapiCallAnalysis({ timePeriod });
}

/**
 * Custom hook for fetching call analysis metrics for a specific assistant
 * @param assistantId - ID of the assistant to analyze
 * @param timePeriod - Number of days to analyze (default: 30)
 * @returns Query result with call analysis metrics
 */
export function useVapiCallAnalysisForAssistant(
  assistantId: string,
  timePeriod: number = 30
): UseQueryResult<VapiCallAnalysisMetrics, Error> {
  return useVapiCallAnalysis({ 
    assistantId, 
    timePeriod,
    concurrentCallsPeriod: 'Day'
  });
}

/**
 * Custom hook for fetching call analysis metrics with concurrent calls period
 * @param concurrentCallsPeriod - Period for concurrent calls analysis
 * @param timePeriod - Number of days to analyze (default: 30)
 * @returns Query result with call analysis metrics
 */
export function useVapiCallAnalysisWithConcurrentPeriod(
  concurrentCallsPeriod: 'Day' | 'Week' | 'Month' = 'Day',
  timePeriod: number = 30
): UseQueryResult<VapiCallAnalysisMetrics, Error> {
  return useVapiCallAnalysis({ 
    timePeriod,
    concurrentCallsPeriod
  });
}