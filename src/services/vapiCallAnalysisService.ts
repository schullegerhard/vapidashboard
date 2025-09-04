import {
  VapiCall,
  VapiCallAnalysisMetrics,
  VapiCallAnalysisParams,
  VapiCallEndReason,
  VapiAssistantDuration,
  VapiCostComponent,
  VapiSuccessEvaluation,
  VapiUnsuccessfulCall,
  VapiConcurrentCall,
  VapiAssistant,
  VapiOverview,
  VapiMetrics,
  VapiAssistantMetrics,
  VapiChatLog,
  VapiQueryParams,
  VapiCostBreakdown
} from '@/types/vapi';
import { VapiApiKeyService } from './vapiApiKeyService';

export class VapiCallAnalysisService {
  private static readonly API_BASE_URL = 'https://api.vapi.ai'
  private static requestCache = new Map<string, Promise<any>>(); // Request deduplication cache;

  private static async getApiKey(): Promise<string> {
    // Get API key from user_vapi_keys table for current user
    return await VapiApiKeyService.getVapiApiKey();
  }

  private static async getHeaders(): Promise<HeadersInit> {
    const apiKey = await this.getApiKey();
    return {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    };
  }

  private static async makeRequest<T>(
    endpoint: string,
    params?: Record<string, any>
  ): Promise<T> {
    try {
      // Create cache key for request deduplication
      const cacheKey = `${endpoint}:${JSON.stringify(params || {})}`;
      
      // Check if request is already in progress
      if (this.requestCache.has(cacheKey)) {
        console.log('Using cached request for:', cacheKey);
        return await this.requestCache.get(cacheKey)!;
      }

      // Create new request promise
      const requestPromise = this.executeRequest<T>(endpoint, params);
      
      // Cache the promise
      this.requestCache.set(cacheKey, requestPromise);
      
      // Clean up cache after request completes (success or failure)
      requestPromise.finally(() => {
        setTimeout(() => {
          this.requestCache.delete(cacheKey);
        }, 5000); // Keep cache for 5 seconds to handle rapid duplicate requests
      });

      return await requestPromise;
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  private static async executeRequest<T>(
    endpoint: string,
    params?: Record<string, any>
  ): Promise<T> {
    const url = new URL(`${this.API_BASE_URL}${endpoint}`);
    
    // Add query parameters
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          url.searchParams.append(key, value.toString());
        }
      });
    }

    const headers = await this.getHeaders();
    const response = await fetch(url.toString(), {
      method: 'GET',
      headers
    });

    if (!response.ok) {
      throw new Error(`Vapi API Error: ${response.status} - ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  }

  /**
   * Get call analysis metrics
   */
  static async getCallAnalysisMetrics(params: VapiCallAnalysisParams = {}): Promise<VapiCallAnalysisMetrics> {
    try {
      console.log('Fetching call analysis metrics with params:', params);
      
      // Calculate date range
      const timePeriod = params.timePeriod || 30;
      const endDate = new Date();
      const startDate = new Date(endDate.getTime() - timePeriod * 24 * 60 * 60 * 1000);

      // Fetch calls data
      const callsParams: Record<string, any> = {
        limit: 1000,
        createdAtGe: startDate.toISOString(),
        createdAtLe: endDate.toISOString()
      };

      if (params.assistantId) {
        callsParams.assistantId = params.assistantId;
      }

      // Fetch calls and assistants data in parallel
      const [calls, assistants] = await Promise.all([
        this.makeRequest<VapiCall[]>('/call', callsParams),
        this.makeRequest<VapiAssistant[]>('/assistant', { limit: 100 })
      ]);

      console.log(`Fetched ${calls.length} calls and ${assistants.length} assistants`);

      // Process the data
      const metrics = await this.processCallAnalysisData(calls, assistants, params);
      
      return {
        ...metrics,
        timePeriod: `${timePeriod} days`,
        generatedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error fetching call analysis metrics:', error);
      throw error;
    }
  }

  /**
   * Process raw call data into analysis metrics
   */
  private static async processCallAnalysisData(
    calls: VapiCall[], 
    assistants: VapiAssistant[], 
    params: VapiCallAnalysisParams
  ): Promise<Omit<VapiCallAnalysisMetrics, 'timePeriod' | 'generatedAt'>> {
    
    // Create assistant lookup map
    const assistantMap = new Map<string, VapiAssistant>();
    assistants.forEach(assistant => {
      assistantMap.set(assistant.id, assistant);
    });

    // Process call end reasons
    const callEndReasons = this.processCallEndReasons(calls);
    
    // Process assistant durations
    const assistantDurations = this.processAssistantDurations(calls, assistantMap);
    
    // Process cost breakdown
    const costBreakdown = this.processCostBreakdown(calls);
    
    // Process success evaluation
    const successEvaluation = this.processSuccessEvaluation(calls);
    
    // Process unsuccessful calls
    const unsuccessfulCalls = this.processUnsuccessfulCalls(calls, assistantMap);
    
    // Process concurrent calls
    const concurrentCalls = this.processConcurrentCalls(calls, params.concurrentCallsPeriod || 'Day');

    // Calculate summary metrics
    const totalCalls = calls.length;
    const successfulCalls = calls.filter(call => 
      call.status === 'ended' && 
      !this.isFailureEndReason(call.endedReason)
    ).length;
    const successRate = totalCalls > 0 ? (successfulCalls / totalCalls) * 100 : 0;
    const totalCost = calls.reduce((sum, call) => sum + (call.cost || 0), 0);
    const totalDuration = calls.reduce((sum, call) => {
      if (call.startedAt && call.endedAt) {
        return sum + (new Date(call.endedAt).getTime() - new Date(call.startedAt).getTime());
      }
      return sum;
    }, 0);
    const averageCallDuration = totalCalls > 0 ? totalDuration / (totalCalls * 1000) : 0; // in seconds

    return {
      callEndReasons,
      assistantDurations,
      costBreakdown,
      successEvaluation,
      unsuccessfulCalls,
      concurrentCalls,
      totalCost,
      successRate,
      averageCallDuration,
      totalCalls
    };
  }

  /**
   * Process call end reasons
   */
  private static processCallEndReasons(calls: VapiCall[]): VapiCallEndReason[] {
    const reasonCounts = new Map<string, number>();
    
    calls.forEach(call => {
      const reason = this.normalizeEndReason(call.endedReason || 'unknown');
      reasonCounts.set(reason, (reasonCounts.get(reason) || 0) + 1);
    });

    const totalCalls = calls.length;
    
    return Array.from(reasonCounts.entries())
      .map(([reason, count]) => ({
        reason: this.formatEndReason(reason),
        count,
        percentage: totalCalls > 0 ? (count / totalCalls) * 100 : 0
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10); // Top 10 reasons
  }

  /**
   * Process assistant durations
   */
  private static processAssistantDurations(calls: VapiCall[], assistantMap: Map<string, VapiAssistant>): VapiAssistantDuration[] {
    const assistantStats = new Map<string, { totalDuration: number; callCount: number; assistantName: string }>();
    
    calls.forEach(call => {
      if (call.assistantId && call.startedAt && call.endedAt) {
        const duration = new Date(call.endedAt).getTime() - new Date(call.startedAt).getTime();
        const assistantName = assistantMap.get(call.assistantId)?.name || 'Unknown Assistant';
        
        const existing = assistantStats.get(call.assistantId) || { 
          totalDuration: 0, 
          callCount: 0, 
          assistantName 
        };
        
        assistantStats.set(call.assistantId, {
          totalDuration: existing.totalDuration + duration,
          callCount: existing.callCount + 1,
          assistantName
        });
      }
    });

    return Array.from(assistantStats.entries())
      .map(([assistantId, stats]) => ({
        assistantId,
        assistantName: stats.assistantName,
        averageDuration: stats.callCount > 0 ? stats.totalDuration / (stats.callCount * 1000) : 0, // in seconds
        totalCalls: stats.callCount,
        totalMinutes: stats.totalDuration / (1000 * 60) // in minutes
      }))
      .sort((a, b) => b.averageDuration - a.averageDuration);
  }

  /**
   * Process cost breakdown
   */
  private static processCostBreakdown(calls: VapiCall[]): VapiCostComponent[] {
    const componentTotals = {
      LLM: 0,
      STT: 0,
      TTS: 0,
      VAPI: 0,
      Transport: 0
    };

    calls.forEach(call => {
      if (call.costBreakdown) {
        componentTotals.LLM += (call.costBreakdown as any).llm || 0;
        componentTotals.STT += (call.costBreakdown as any).stt || 0;
        componentTotals.TTS += (call.costBreakdown as any).tts || 0;
        componentTotals.VAPI += (call.costBreakdown as any).vapi || 0;
        componentTotals.Transport += (call.costBreakdown as any).transport || 0;
      }
    });

    const totalCost = Object.values(componentTotals).reduce((sum, cost) => sum + cost, 0);

    return Object.entries(componentTotals)
      .map(([component, cost]) => ({
        component: component as VapiCostComponent['component'],
        cost,
        percentage: totalCost > 0 ? (cost / totalCost) * 100 : 0
      }))
      .sort((a, b) => b.cost - a.cost);
  }

  /**
   * Process success evaluation
   */
  private static processSuccessEvaluation(calls: VapiCall[]): VapiSuccessEvaluation[] {
    const evaluationCounts = { true: 0, false: 0, unknown: 0 };
    
    calls.forEach(call => {
      if (call.artifact?.successEvaluation) {
        const evaluation = call.artifact.successEvaluation.toLowerCase();
        if (evaluation === 'true') {
          evaluationCounts.true++;
        } else if (evaluation === 'false') {
          evaluationCounts.false++;
        } else {
          evaluationCounts.unknown++;
        }
      } else {
        // Fallback to call status if no explicit success evaluation
        if (call.status === 'ended' && !this.isFailureEndReason(call.endedReason)) {
          evaluationCounts.true++;
        } else {
          evaluationCounts.false++;
        }
      }
    });

    const totalCalls = calls.length;

    return Object.entries(evaluationCounts)
      .map(([result, count]) => ({
        result: result as VapiSuccessEvaluation['result'],
        count,
        percentage: totalCalls > 0 ? (count / totalCalls) * 100 : 0
      }))
      .sort((a, b) => b.count - a.count);
  }

  /**
   * Process unsuccessful calls
   */
  private static processUnsuccessfulCalls(calls: VapiCall[], assistantMap: Map<string, VapiAssistant>): VapiUnsuccessfulCall[] {
    return calls
      .filter(call => 
        call.status !== 'ended' || 
        this.isFailureEndReason(call.endedReason) ||
        (call.artifact?.successEvaluation && call.artifact.successEvaluation.toLowerCase() === 'false')
      )
      .map(call => ({
        id: call.id,
        assistantId: call.assistantId || 'unknown',
        assistantName: call.assistantId ? (assistantMap.get(call.assistantId)?.name || 'Unknown Assistant') : 'No Assistant',
        createdAt: call.createdAt,
        endedReason: this.formatEndReason(call.endedReason || 'unknown'),
        duration: call.startedAt && call.endedAt ? 
          (new Date(call.endedAt).getTime() - new Date(call.startedAt).getTime()) / 1000 : undefined,
        cost: call.cost
      }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 20); // Latest 20 unsuccessful calls
  }

  /**
   * Process concurrent calls
   */
  private static processConcurrentCalls(calls: VapiCall[], period: 'Day' | 'Week' | 'Month'): VapiConcurrentCall[] {
    // Group calls by time periods
    const timeGroups = new Map<string, VapiCall[]>();
    
    calls.forEach(call => {
      if (call.startedAt) {
        const date = new Date(call.startedAt);
        let groupKey: string;
        
        switch (period) {
          case 'Day':
            groupKey = date.toISOString().split('T')[0]; // YYYY-MM-DD
            break;
          case 'Week':
            const weekStart = new Date(date);
            weekStart.setDate(date.getDate() - date.getDay());
            groupKey = weekStart.toISOString().split('T')[0];
            break;
          case 'Month':
            groupKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
            break;
          default:
            groupKey = date.toISOString().split('T')[0];
        }
        
        if (!timeGroups.has(groupKey)) {
          timeGroups.set(groupKey, []);
        }
        timeGroups.get(groupKey)!.push(call);
      }
    });

    // Calculate concurrent calls for each time period
    return Array.from(timeGroups.entries())
      .map(([timestamp, periodCalls]) => {
        // For simplicity, we'll use the count of calls in that period
        // In a real implementation, you'd calculate actual concurrent calls
        return {
          timestamp,
          count: periodCalls.length,
          period: period.toLowerCase() as 'day' | 'week' | 'month'
        };
      })
      .sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  }

  // Get call logs with extended functionality
  static async getCallLogs(params?: VapiQueryParams): Promise<VapiCall[]> {
    try {
      console.log('Fetching call logs from Vapi API...');
      
      const defaultParams: VapiQueryParams = {
        limit: 100,
        ...params
      };

      let calls = await this.makeRequest<VapiCall[]>('/call', defaultParams);
      
      // Handle different response formats
      let processedCalls: VapiCall[] = [];
      
      if (Array.isArray(calls)) {
        processedCalls = calls;
      } else if (calls && Array.isArray((calls as any).data)) {
        processedCalls = (calls as any).data;
      } else if (calls && Array.isArray((calls as any).calls)) {
        processedCalls = (calls as any).calls;
      } else {
        console.warn('Unexpected calls response format:', calls);
        processedCalls = [];
      }
      
      console.log('Processed calls count:', processedCalls.length);
      
      // Filter calls based on additional params
      let filteredCalls = processedCalls;
      
      if (params?.status) {
        filteredCalls = filteredCalls.filter(call => call.status === params.status);
      }
      
      if (params?.assistantId) {
        filteredCalls = filteredCalls.filter(call => call.assistantId === params.assistantId);
      }

      // Process each call to extract artifact data for easier access
      return filteredCalls.map(call => {
        // Apply the same comprehensive recording URL extraction as in getCallById
        if (call.artifact) {
          // Method 1: Direct recording object in artifact
          if (call.artifact.recording) {
            call.recordingUrl = call.artifact.recording.recordingUrl || call.artifact.recording.stereoRecordingUrl;
            call.stereoRecordingUrl = call.artifact.recording.stereoRecordingUrl;
          }
          
          // Method 2: Recording URLs directly in artifact
          if ((call.artifact as any).recordingUrl) {
            call.recordingUrl = (call.artifact as any).recordingUrl;
          }
          
          // Method 3: Recording URLs in artifact.video or artifact.audio
          if ((call.artifact as any).video?.recordingUrl) {
            call.recordingUrl = (call.artifact as any).video.recordingUrl;
          }
          
          if ((call.artifact as any).audio?.recordingUrl) {
            call.recordingUrl = (call.artifact as any).audio.recordingUrl;
          }
          
          // Extract transcript and summary
          if (call.artifact.transcript) {
            call.transcript = call.artifact.transcript;
          }
          
          if (call.artifact.summary) {
            call.summary = call.artifact.summary;
          }
        }
        
        // Check if recording URLs exist directly on the call object
        if (!call.recordingUrl && (call as any).recordingUrl) {
          call.recordingUrl = (call as any).recordingUrl;
        }
        
        // Check video/audio objects on the call itself
        if (!call.recordingUrl && call.video?.recordingUrl) {
          call.recordingUrl = call.video.recordingUrl;
        }
        
        if (!call.recordingUrl && call.audio?.recordingUrl) {
          call.recordingUrl = call.audio.recordingUrl;
        }
        
        return call;
      });
    } catch (error) {
      console.error('Error fetching call logs:', error);
      throw new Error('Failed to fetch call logs from Vapi API');
    }
  }

  // Get recent call logs (last 7 days)
  static async getRecentCallLogs(): Promise<VapiCall[]> {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    return this.getCallLogs({
      createdAtGe: sevenDaysAgo.toISOString(),
      limit: 50
    });
  }

  // Get chat logs
  static async getChatLogs(params?: VapiQueryParams): Promise<VapiChatLog[]> {
    try {
      const defaultParams: VapiQueryParams = {
        limit: 100,
        ...params
      };

      // Note: Vapi API might use /chats endpoint for chat logs
      const chats = await this.makeRequest<VapiChatLog[]>('/chats', defaultParams);
      return Array.isArray(chats) ? chats : [];
    } catch (error) {
      console.error('Error fetching chat logs:', error);
      // Return empty array if chats endpoint doesn't exist or fails
      return [];
    }
  }

  // Calculate overview metrics from call data
  static async getOverview(): Promise<VapiOverview> {
    try {
      const calls = await this.getCallLogs({ limit: 1000 });
      
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

      // Calculate metrics
      const totalCalls = calls.length;
      const successfulCalls = calls.filter(call => call.status === 'ended' && call.endedReason !== 'call-start-error-neither-assistant-nor-server-set').length;
      const failedCalls = totalCalls - successfulCalls;
      
      const totalCost = calls.reduce((sum, call) => sum + (call.cost || 0), 0);
      
      const callsWithDuration = calls.filter(call => call.startedAt && call.endedAt);
      const totalDuration = callsWithDuration.reduce((sum, call) => {
        if (call.startedAt && call.endedAt) {
          const duration = new Date(call.endedAt).getTime() - new Date(call.startedAt).getTime();
          return sum + duration;
        }
        return sum;
      }, 0);
      
      const averageCallDuration = callsWithDuration.length > 0 ? totalDuration / callsWithDuration.length / 1000 : 0;

      const callsToday = calls.filter(call => new Date(call.createdAt) >= today).length;
      const callsThisWeek = calls.filter(call => new Date(call.createdAt) >= weekAgo).length;
      const callsThisMonth = calls.filter(call => new Date(call.createdAt) >= monthAgo).length;

      // Aggregate cost breakdown
      const costBreakdown: VapiCostBreakdown = calls.reduce((breakdown, call) => {
        if (call.costBreakdown) {
          breakdown.totalCost += (call.costBreakdown as any).total || call.cost || 0;
          breakdown.voiceCost += (call.costBreakdown as any).transport || 0;
          breakdown.transcriptionCost += (call.costBreakdown as any).stt || 0;
          breakdown.llmCost += (call.costBreakdown as any).llm || 0;
        }
        return breakdown;
      }, {
        totalCost: 0,
        voiceCost: 0,
        transcriptionCost: 0,
        llmCost: 0
      });

      // Recent activity (last 10 items)
      const recentActivity = calls
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 10)
        .map(call => ({
          id: call.id,
          type: 'call' as const,
          timestamp: call.createdAt,
          status: call.status,
          duration: call.startedAt && call.endedAt ? 
            Math.round((new Date(call.endedAt).getTime() - new Date(call.startedAt).getTime()) / 1000) : 
            undefined,
          cost: call.cost
        }));

      return {
        totalCalls,
        totalChatSessions: 0, // Will be updated when chat API is available
        totalCost,
        averageCallDuration: Math.round(averageCallDuration),
        successfulCalls,
        failedCalls,
        costBreakdown,
        callsToday,
        callsThisWeek,
        callsThisMonth,
        recentActivity
      };
    } catch (error) {
      console.error('Error calculating overview:', error);
      throw new Error('Failed to calculate overview metrics');
    }
  }

  // Get detailed metrics
  static async getMetrics(): Promise<VapiMetrics> {
    try {
      const overview = await this.getOverview();
      const calls = await this.getCallLogs({ limit: 1000 });

      // Calculate additional metrics
      const minutesUsed = calls.reduce((sum, call) => {
        const costs = call.costs || [];
        return sum + costs.reduce((costSum, cost) => costSum + (cost.minutes || 0), 0);
      }, 0);

      const messagesExchanged = calls.reduce((sum, call) => sum + (call.messages?.length || 0), 0);

      const uniqueAssistants = new Set(calls.map(call => call.assistantId).filter(Boolean)).size;

      // Calculate response times (simplified)
      const responseTimes = calls
        .flatMap(call => call.messages || [])
        .map(message => message.time || 0)
        .filter(time => time > 0);
      
      const averageResponseTime = responseTimes.length > 0 
        ? responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length 
        : 0;

      const successRate = overview.totalCalls > 0 
        ? (overview.successfulCalls / overview.totalCalls) * 100 
        : 0;

      return {
        calls: {
          total: overview.totalCalls,
          today: overview.callsToday,
          thisWeek: overview.callsThisWeek,
          thisMonth: overview.callsThisMonth,
          successful: overview.successfulCalls,
          failed: overview.failedCalls,
          averageDuration: overview.averageCallDuration
        },
        costs: {
          total: overview.totalCost,
          today: 0, // Would need today-specific calculation
          thisWeek: 0, // Would need week-specific calculation
          thisMonth: 0, // Would need month-specific calculation
          breakdown: overview.costBreakdown
        },
        usage: {
          minutesUsed,
          messagesExchanged,
          activeAssistants: uniqueAssistants,
          peakConcurrentCalls: 1 // This would need real-time tracking
        },
        performance: {
          averageResponseTime: Math.round(averageResponseTime),
          successRate: Math.round(successRate * 100) / 100,
          customerSatisfaction: undefined, // Not available in basic API
          uptime: 99.9 // Would need monitoring data
        }
      };
    } catch (error) {
      console.error('Error fetching metrics:', error);
      throw new Error('Failed to fetch metrics from Vapi API');
    }
  }

  // Get call by ID
  static async getCallById(callId: string): Promise<VapiCall | null> {
    try {
      const call = await this.makeRequest<VapiCall>(`/call/${callId}`);
      
      if (call) {
        console.log('Raw call data from VAPI API:', {
          id: call.id,
          status: call.status,
          type: call.type,
          hasArtifact: !!call.artifact,
          artifactKeys: call.artifact ? Object.keys(call.artifact) : [],
          artifact: call.artifact
        });

        // Check for recording URLs in different possible locations
        if (call.artifact) {
          // Method 1: Direct recording object in artifact
          if (call.artifact.recording) {
            call.recordingUrl = call.artifact.recording.recordingUrl || call.artifact.recording.stereoRecordingUrl;
            call.stereoRecordingUrl = call.artifact.recording.stereoRecordingUrl;
            console.log('Found recording in artifact.recording:', call.recordingUrl);
          }
          
          // Method 2: Recording URLs directly in artifact
          if ((call.artifact as any).recordingUrl) {
            call.recordingUrl = (call.artifact as any).recordingUrl;
            console.log('Found recording in artifact.recordingUrl:', call.recordingUrl);
          }
          
          // Method 3: Recording URLs in artifact.video or artifact.audio
          if ((call.artifact as any).video?.recordingUrl) {
            call.recordingUrl = (call.artifact as any).video.recordingUrl;
          }
          
          if ((call.artifact as any).audio?.recordingUrl) {
            call.recordingUrl = (call.artifact as any).audio.recordingUrl;
          }
          
          // Extract transcript and summary
          if (call.artifact.transcript) {
            call.transcript = call.artifact.transcript;
          }
          
          if (call.artifact.summary) {
            call.summary = call.artifact.summary;
          }
        }
        
        // Check if recording URLs exist directly on the call object
        if (!call.recordingUrl && (call as any).recordingUrl) {
          call.recordingUrl = (call as any).recordingUrl;
        }
        
        // If no recording found and call is ended, try to fetch artifacts separately
        if (!call.recordingUrl && call.status === 'ended' && call.id) {
          try {
            const artifactResponse = await this.makeRequest<any>(`/call/${callId}/artifact`);
            
            if (artifactResponse?.recordingUrl) {
              call.recordingUrl = artifactResponse.recordingUrl;
            }
          } catch (artifactError) {
            // Artifact endpoint not available or failed
          }
        }
      }
      
      return call;
    } catch (error) {
      console.error(`Error fetching call ${callId}:`, error);
      return null;
    }
  }

  // Get calls by date range
  static async getCallsByDateRange(startDate: Date, endDate: Date): Promise<VapiCall[]> {
    return this.getCallLogs({
      createdAtGe: startDate.toISOString(),
      createdAtLe: endDate.toISOString(),
      limit: 1000
    });
  }

  // Get calls by status
  static async getCallsByStatus(status: string): Promise<VapiCall[]> {
    return this.getCallLogs({
      status,
      limit: 1000
    });
  }

  // Get calls by assistant
  static async getCallsByAssistant(assistantId: string): Promise<VapiCall[]> {
    return this.getCallLogs({
      assistantId,
      limit: 1000
    });
  }

  // Get all assistants
  static async getAssistants(params?: VapiQueryParams): Promise<VapiAssistant[]> {
    try {
      console.log('Fetching assistants from Vapi API...');
      
      const defaultParams: VapiQueryParams = {
        limit: 100,
        ...params
      };

      const assistants = await this.makeRequest<VapiAssistant[]>('/assistant', defaultParams);
      
      // Handle different response formats
      let processedAssistants: VapiAssistant[] = [];
      
      if (Array.isArray(assistants)) {
        processedAssistants = assistants;
      } else if (assistants && Array.isArray((assistants as any).data)) {
        processedAssistants = (assistants as any).data;
      } else if (assistants && Array.isArray((assistants as any).assistants)) {
        processedAssistants = (assistants as any).assistants;
      } else {
        console.warn('Unexpected assistants response format:', assistants);
        processedAssistants = [];
      }
      
      console.log('Processed assistants count:', processedAssistants.length);
      
      return processedAssistants;
    } catch (error) {
      console.error('Error fetching assistants:', error);
      // Don't throw error, return empty array to prevent UI crashes
      return [];
    }
  }

  // Get assistant by ID
  static async getAssistantById(assistantId: string): Promise<VapiAssistant | null> {
    try {
      const assistant = await this.makeRequest<VapiAssistant>(`/assistant/${assistantId}`);
      return assistant;
    } catch (error) {
      console.error(`Error fetching assistant ${assistantId}:`, error);
      return null;
    }
  }

  // Get metrics for a specific assistant
  static async getAssistantMetrics(assistantId: string): Promise<VapiAssistantMetrics> {
    try {
      const calls = await this.getCallsByAssistant(assistantId);
      const assistant = await this.getAssistantById(assistantId);
      
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      const monthAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

      // Calculate metrics for this assistant
      const totalCalls = calls.length;
      const successfulCalls = calls.filter(call => call.status === 'ended' && call.endedReason !== 'call-start-error-neither-assistant-nor-server-set').length;
      const failedCalls = totalCalls - successfulCalls;
      
      console.log(`Assistant ${assistantId} metrics: ${totalCalls} total calls, ${successfulCalls} successful, ${failedCalls} failed`);
      
      const totalCost = calls.reduce((sum, call) => sum + (call.cost || 0), 0);
      
      const callsWithDuration = calls.filter(call => call.startedAt && call.endedAt);
      const totalDuration = callsWithDuration.reduce((sum, call) => {
        if (call.startedAt && call.endedAt) {
          const duration = new Date(call.endedAt).getTime() - new Date(call.startedAt).getTime();
          return sum + duration;
        }
        return sum;
      }, 0);
      
      const averageCallDuration = callsWithDuration.length > 0 ? totalDuration / callsWithDuration.length / 1000 : 0;

      const callsToday = calls.filter(call => new Date(call.createdAt) >= today).length;
      const callsThisWeek = calls.filter(call => new Date(call.createdAt) >= weekAgo).length;
      const callsThisMonth = calls.filter(call => new Date(call.createdAt) >= monthAgo).length;

      // Aggregate cost breakdown for this assistant
      const costBreakdown: VapiCostBreakdown = calls.reduce((breakdown, call) => {
        if (call.costBreakdown) {
          breakdown.totalCost += (call.costBreakdown as any).total || call.cost || 0;
          breakdown.voiceCost += (call.costBreakdown as any).transport || 0;
          breakdown.transcriptionCost += (call.costBreakdown as any).stt || 0;
          breakdown.llmCost += (call.costBreakdown as any).llm || 0;
        }
        return breakdown;
      }, {
        totalCost: 0,
        voiceCost: 0,
        transcriptionCost: 0,
        llmCost: 0
      });

      const lastCall = calls.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];
      const successRate = totalCalls > 0 ? (successfulCalls / totalCalls) * 100 : 0;

      return {
        assistantId,
        assistantName: assistant?.name || 'Unknown Assistant',
        totalCalls,
        successfulCalls,
        failedCalls,
        averageCallDuration: Math.round(averageCallDuration),
        totalCost,
        costBreakdown,
        lastCallAt: lastCall?.createdAt,
        callsToday,
        callsThisWeek,
        callsThisMonth,
        successRate: Math.round(successRate * 100) / 100
      };
    } catch (error) {
      console.error(`Error calculating metrics for assistant ${assistantId}:`, error);
      throw new Error('Failed to calculate assistant metrics');
    }
  }

  // Get metrics for all assistants
  static async getAllAssistantMetrics(): Promise<VapiAssistantMetrics[]> {
    try {
      const assistants = await this.getAssistants();
      const metricsPromises = assistants.map(assistant => this.getAssistantMetrics(assistant.id));
      const metrics = await Promise.all(metricsPromises);
      return metrics;
    } catch (error) {
      console.error('Error fetching all assistant metrics:', error);
      throw new Error('Failed to fetch assistant metrics');
    }
  }

  /**
   * Helper methods
   */
  private static normalizeEndReason(reason: string): string {
    return reason.toLowerCase().replace(/[_-]/g, ' ').trim();
  }

  private static formatEndReason(reason: string): string {
    return reason
      .split(/[_-\s]+/)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  private static isFailureEndReason(reason?: string): boolean {
    if (!reason) return false;
    const failureReasons = [
      'error',
      'failed',
      'timeout',
      'cancelled',
      'disconnected',
      'no-answer',
      'busy',
      'rejected'
    ];
    
    const normalizedReason = reason.toLowerCase();
    return failureReasons.some(failureReason => 
      normalizedReason.includes(failureReason)
    );
  }
}