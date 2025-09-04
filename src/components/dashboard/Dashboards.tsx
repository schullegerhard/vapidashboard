
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { BarChart3, TrendingUp, Users, Target, Phone, MessageSquare, DollarSign, Clock, RefreshCw, AlertCircle, Bot, ChevronDown, Calendar } from 'lucide-react';
import { useVapiDashboard, useVapiAssistants, useVapiAssistantMetrics, useVapiCallLogs } from '@/services/useVapiData';
import { useDashboardRefresh } from '@/contexts/DashboardRefreshContext';
import { RefreshButton } from './shared/RefreshButton';

const Dashboards = () => {
  const [selectedAssistantId, setSelectedAssistantId] = useState<string>('all');
  const [timePeriod, setTimePeriod] = useState<string>('30'); // days
  
  // Get all data for overview
  const overviewQuery = useVapiDashboard();
  const { data: overview, isLoading: overviewLoading, error: overviewError, refetch: refetchOverview } = overviewQuery;
  
  // Get assistants for dropdown
  const { data: assistants = [], isLoading: assistantsLoading } = useVapiAssistants();
  
  // Helper function to get assistant name by ID
  const getAssistantName = (assistantId: string | undefined) => {
    if (!assistantId) return 'Unknown Assistant';
    const assistant = assistants.find(a => a.id === assistantId);
    return assistant?.name || 'Unknown Assistant';
  };
  
  // Get selected assistant metrics (only if specific assistant is selected)
  const { data: selectedAssistantMetrics, isLoading: selectedMetricsLoading } = useVapiAssistantMetrics(
    selectedAssistantId !== 'all' ? selectedAssistantId : null
  );
  
  // Get time period filter date
  const getTimePeriodDate = () => {
    const now = new Date();
    const days = parseInt(timePeriod);
    return new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  };

  // Get calls for selected assistant with time period filter
  const { data: allSelectedAssistantCalls = [], isLoading: selectedCallsLoading, refetch: refetchSelectedCalls } = useVapiCallLogs(
    selectedAssistantId !== 'all' ? { assistantId: selectedAssistantId, limit: 1000 } : undefined
  );

  // Register refresh handlers
  const { registerRefreshHandler, unregisterRefreshHandler } = useDashboardRefresh();

  useEffect(() => {
    const refreshHandler = async () => {
      const promises = [];
      promises.push(refetchOverview());
      if (refetchSelectedCalls) {
        promises.push(refetchSelectedCalls());
      }
      await Promise.allSettled(promises);
    };

    registerRefreshHandler('dashboards', refreshHandler);

    return () => {
      unregisterRefreshHandler('dashboards');
    };
  }, [registerRefreshHandler, unregisterRefreshHandler, refetchOverview, refetchSelectedCalls]);

  // Filter calls by time period
  const selectedAssistantCalls = allSelectedAssistantCalls?.filter(call => {
    if (!call.createdAt) return false;
    const callDate = new Date(call.createdAt);
    const cutoffDate = getTimePeriodDate();
    return callDate >= cutoffDate;
  }) || [];

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  // For assistant view, calculate metrics from filtered calls
  const assistantMetricsFromCalls = selectedAssistantId !== 'all' && selectedAssistantCalls ? {
    totalCalls: selectedAssistantCalls.length,
    successfulCalls: selectedAssistantCalls.filter(call => call.status === 'ended' && call.endedReason !== 'call-start-error-neither-assistant-nor-server-set').length,
    failedCalls: selectedAssistantCalls.length - selectedAssistantCalls.filter(call => call.status === 'ended' && call.endedReason !== 'call-start-error-neither-assistant-nor-server-set').length,
    totalCost: selectedAssistantCalls.reduce((sum, call) => sum + (call.cost || 0), 0),
    averageCallDuration: selectedAssistantCalls.length > 0 ? 
      selectedAssistantCalls.reduce((sum, call) => {
        if (call.startedAt && call.endedAt) {
          const duration = new Date(call.endedAt).getTime() - new Date(call.startedAt).getTime();
          return sum + duration / 1000;
        }
        return sum;
      }, 0) / selectedAssistantCalls.length : 0,
    callsToday: selectedAssistantCalls.filter(call => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return new Date(call.createdAt) >= today;
    }).length,
    callsThisWeek: selectedAssistantCalls.filter(call => {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return new Date(call.createdAt) >= weekAgo;
    }).length,
    callsThisMonth: selectedAssistantCalls.filter(call => {
      const monthAgo = new Date();
      monthAgo.setDate(monthAgo.getDate() - 30);
      return new Date(call.createdAt) >= monthAgo;
    }).length,
    costBreakdown: selectedAssistantCalls.reduce((breakdown, call) => {
      if (call.costBreakdown) {
        breakdown.transport += call.costBreakdown.transport || 0;
        breakdown.stt += call.costBreakdown.stt || 0;
        breakdown.llm += call.costBreakdown.llm || 0;
        breakdown.tts += call.costBreakdown.tts || 0;
        breakdown.vapi += call.costBreakdown.vapi || 0;
        breakdown.chat += call.costBreakdown.chat || 0;
        breakdown.total += call.costBreakdown.total || 0;
        breakdown.llmPromptTokens += call.costBreakdown.llmPromptTokens || 0;
        breakdown.llmCompletionTokens += call.costBreakdown.llmCompletionTokens || 0;
        breakdown.ttsCharacters += call.costBreakdown.ttsCharacters || 0;
      }
      return breakdown;
    }, {
      transport: 0,
      stt: 0,
      llm: 0,
      tts: 0,
      vapi: 0,
      chat: 0,
      total: 0,
      llmPromptTokens: 0,
      llmCompletionTokens: 0,
      ttsCharacters: 0
    })
  } : null;

  // Determine which data to show based on selection
  const currentData = selectedAssistantId === 'all' ? overview : (assistantMetricsFromCalls || selectedAssistantMetrics);
  const currentCalls = selectedAssistantId === 'all' ? (overview?.recentActivity || []) : selectedAssistantCalls;
  const isAssistantView = selectedAssistantId !== 'all';
  const currentLoading = selectedAssistantId === 'all' ? overviewLoading : (selectedMetricsLoading || selectedCallsLoading);

  // Create metrics array from current data
  const dashboardMetrics = currentData ? [
    {
      title: 'Total Calls',
      value: currentData.totalCalls.toLocaleString(),
      change: isAssistantView ? `+${currentData.callsToday}` : `+${currentData.callsToday}`,
      trend: 'up',
      icon: Phone,
      description: 'today'
    },
    {
      title: 'Success Rate',
      value: currentData.totalCalls > 0 ? `${Math.round((currentData.successfulCalls / currentData.totalCalls) * 100)}%` : '0%',
      change: `${currentData.successfulCalls}/${currentData.totalCalls}`,
      trend: 'up',
      icon: Target,
      description: 'successful calls'
    },
    {
      title: 'Total Cost',
      value: formatCurrency(currentData.totalCost),
      change: isAssistantView ? `${currentData.callsThisMonth}` : `${currentData.callsThisMonth}`,
      trend: 'up',
      icon: DollarSign,
      description: 'calls this month'
    },
    {
      title: 'Avg Duration',
      value: formatDuration(currentData.averageCallDuration),
      change: isAssistantView ? `${currentData.callsThisWeek}` : `${currentData.callsThisWeek}`,
      trend: 'up',
      icon: Clock,
      description: 'calls this week'
    }
  ] : [];

  const selectedAssistant = assistants?.find(a => a.id === selectedAssistantId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            {isAssistantView ? `${selectedAssistant?.name || 'Assistant'} Dashboard` : 'Vapi Dashboard'}
          </h1>
          <p className="text-muted-foreground mt-2">
            {isAssistantView 
              ? `Monitor performance metrics for ${selectedAssistant?.name || 'this assistant'}`
              : 'Monitor your Vapi AI voice assistant metrics and performance'
            }
          </p>
        </div>
        <div className="flex items-center space-x-3">
          {/* Time Period Selector */}
          {isAssistantView && (
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <Select value={timePeriod} onValueChange={setTimePeriod}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Time Period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="30">
                    <div className="flex items-center space-x-2">
                      <span>Last Month</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="90">
                    <div className="flex items-center space-x-2">
                      <span>Last 3 Months</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="180">
                    <div className="flex items-center space-x-2">
                      <span>Last 6 Months</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="365">
                    <div className="flex items-center space-x-2">
                      <span>Last 12 Months</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Assistant Selector Dropdown */}
          <div className="flex items-center space-x-2">
            <Bot className="h-4 w-4 text-muted-foreground" />
            <Select value={selectedAssistantId} onValueChange={setSelectedAssistantId}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Select Assistant" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">
                  <div className="flex items-center space-x-2">
                    <BarChart3 className="h-4 w-4" />
                    <span>All Assistants</span>
                  </div>
                </SelectItem>
                {assistantsLoading ? (
                  <SelectItem value="loading" disabled>
                    <div className="flex items-center space-x-2">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      <span>Loading...</span>
                    </div>
                  </SelectItem>
                ) : (
                  assistants?.map((assistant) => (
                    <SelectItem key={assistant.id} value={assistant.id}>
                      <div className="flex items-center space-x-2">
                        <Bot className="h-4 w-4" />
                        <span>{assistant.name}</span>
                      </div>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
          
          {/* Refresh Button */}
          <RefreshButton disabled={currentLoading} />
        </div>
      </div>

      {/* Error Alert */}
      {overviewError?.message && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            {overviewError.message}
          </AlertDescription>
        </Alert>
      )}

      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {(overviewLoading || assistantsLoading) ? (
          // Loading skeletons
          Array.from({ length: 4 }).map((_, index) => (
            <Card key={index} className="bg-white border-0 shadow-lg shadow-gray-300/60">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-4 rounded-full" />
              </CardHeader>
              <CardContent>
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-3 w-20" />
              </CardContent>
            </Card>
          ))
        ) : (
          dashboardMetrics.map((metric) => (
            <Card key={metric.title} className="bg-white border-0 shadow-lg shadow-gray-300/60 hover:shadow-xl hover:shadow-gray-300/50 transition-shadow">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {metric.title}
                </CardTitle>
                <metric.icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{metric.value}</div>
                <p className="text-xs text-green-600 flex items-center mt-1">
                  <TrendingUp className="h-3 w-3 mr-1" />
                  {metric.change} {metric.description}
                </p>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Vapi Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="bg-white border-0 shadow-lg shadow-gray-300/60 hover:shadow-xl hover:shadow-gray-300/50 transition-shadow">
          <CardHeader>
            <CardTitle>Call Performance</CardTitle>
            <CardDescription>Recent call activity and success rates</CardDescription>
          </CardHeader>
          <CardContent>
            {currentLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ) : currentData ? (
                              <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                    <div>
                      <p className="text-sm font-medium text-green-900">Successful Calls</p>
                      <p className="text-2xl font-bold text-green-700">{currentData.successfulCalls}</p>
                    </div>
                    <Phone className="h-8 w-8 text-green-600" />
                  </div>
                  <div className="flex items-center justify-between p-3 bg-red-50 rounded-lg">
                    <div>
                      <p className="text-sm font-medium text-red-900">Failed Calls</p>
                      <p className="text-2xl font-bold text-red-700">{currentData.failedCalls}</p>
                    </div>
                    <AlertCircle className="h-8 w-8 text-red-600" />
                  </div>
                  <div className="pt-2">
                    <p className="text-sm text-muted-foreground">
                      Success Rate: {currentData.totalCalls > 0 ? Math.round((currentData.successfulCalls / currentData.totalCalls) * 100) : 0}%
                    </p>
                  </div>
                </div>
            ) : (
              <div className="h-32 bg-gray-50 rounded-lg flex items-center justify-center">
                <div className="text-center text-muted-foreground">
                  <BarChart3 className="h-8 w-8 mx-auto mb-2" />
                  <p>No call data available</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="bg-white border-0 shadow-lg shadow-gray-300/60 hover:shadow-xl hover:shadow-gray-300/50 transition-shadow">
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest calls and their status</CardDescription>
          </CardHeader>
                  <CardContent>
          {currentLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex items-center space-x-3">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-24 mb-1" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                  <Skeleton className="h-4 w-12" />
                </div>
              ))}
            </div>
          ) : currentCalls && currentCalls.length > 0 ? (
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {currentCalls.slice(0, 6).map((call) => (
                  <div key={call.id} className="flex items-center justify-between p-2 border rounded-lg">
                    <div className="flex items-center space-x-3">
                                           <div className={`p-1 rounded-full ${
                         call.status === 'ended' ? 'bg-green-100' :
                         call.status === 'in-progress' ? 'bg-blue-100' :
                         ['scheduled', 'queued', 'ringing'].includes(call.status) ? 'bg-yellow-100' : 'bg-gray-100'
                       }`}>
                         <Phone className={`h-4 w-4 ${
                           call.status === 'ended' ? 'text-green-600' :
                           call.status === 'in-progress' ? 'text-blue-600' :
                           ['scheduled', 'queued', 'ringing'].includes(call.status) ? 'text-yellow-600' : 'text-gray-600'
                         }`} />
                      </div>
                      <div>
                        <div className="flex items-center space-x-1 mb-1">
                          <Bot className="h-4 w-4 text-blue-500" />
                          <p className="text-sm font-medium">{getAssistantName(call.assistantId)}</p>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {new Date(call.createdAt).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium capitalize">{call.status}</p>
                      {call.cost && (
                        <p className="text-xs text-muted-foreground">
                          {formatCurrency(call.cost)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-32 bg-gray-50 rounded-lg flex items-center justify-center">
                <div className="text-center text-muted-foreground">
                  <MessageSquare className="h-8 w-8 mx-auto mb-2" />
                  <p>No recent activity</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Cost Breakdown */}
      {currentData?.costBreakdown && (
        <Card className="bg-white border-0 shadow-lg shadow-gray-300/60 hover:shadow-xl hover:shadow-gray-300/50 transition-shadow">
          <CardHeader>
            <CardTitle>Cost Breakdown</CardTitle>
            <CardDescription>
              {isAssistantView 
                ? `Detailed cost analysis for ${selectedAssistant?.name || 'this assistant'}` 
                : 'Detailed cost analysis by component'
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-3 bg-blue-50 rounded-lg">
                <p className="text-sm font-medium text-blue-900">Transport</p>
                <p className="text-lg font-bold text-blue-700">
                  {formatCurrency(currentData.costBreakdown.transport)}
                </p>
              </div>
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <p className="text-sm font-medium text-green-900">LLM</p>
                <p className="text-lg font-bold text-green-700">
                  {formatCurrency(currentData.costBreakdown.llm)}
                </p>
              </div>
              <div className="text-center p-3 bg-purple-50 rounded-lg">
                <p className="text-sm font-medium text-purple-900">TTS</p>
                <p className="text-lg font-bold text-purple-700">
                  {formatCurrency(currentData.costBreakdown.tts)}
                </p>
              </div>
              <div className="text-center p-3 bg-orange-50 rounded-lg">
                <p className="text-sm font-medium text-orange-900">STT</p>
                <p className="text-lg font-bold text-orange-700">
                  {formatCurrency(currentData.costBreakdown.stt)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default Dashboards;
