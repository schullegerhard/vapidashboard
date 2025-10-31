import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  BarChart3, TrendingUp, TrendingDown, Phone, DollarSign, Clock, Target, 
  Users, AlertCircle, CheckCircle, XCircle, Calendar, RefreshCw, Bot,
  Activity, MessageSquare, Zap, ArrowUp, ArrowDown, Minus
} from 'lucide-react';
import { 
  AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip, 
  BarChart, Bar, PieChart, Pie, Cell, LineChart, Line 
} from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { useVapiDashboard, useVapiAssistants, useVapiCallLogs } from '@/services/useVapiData';
import { useVapiCallAnalysis } from '@/hooks/useVapiCallAnalysis';
import { useDashboardRefresh } from '@/contexts/DashboardRefreshContext';
import { RefreshButton } from './shared/RefreshButton';
import { SyncButton } from './shared/SyncButton';
import CallDetailsPanel from './callLogs/CallDetailsPanel';

const Overview = () => {
  const [selectedAssistantId, setSelectedAssistantId] = useState<string>('');
  const [timePeriod, setTimePeriod] = useState<string>('30');
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [selectedCallId, setSelectedCallId] = useState<string | null>(null);
  
  // Get assistants for dropdown - reduced limit for faster loading
  const { data: assistants = [], isLoading: assistantsLoading } = useVapiAssistants({ limit: 50 });

  // Helper function to get assistant name by ID
  const getAssistantName = (assistantId: string | undefined) => {
    if (!assistantId) return 'Unknown Assistant';
    const assistant = assistants.find(a => a.id === assistantId);
    return assistant?.name || 'Unknown Assistant';
  };

  // Set default to latest assistant when assistants are loaded
  useEffect(() => {
    if (assistants && assistants.length > 0 && !selectedAssistantId) {
      // Sort by createdAt to get the latest assistant
      const sortedAssistants = [...assistants].sort((a, b) => 
        new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
      setSelectedAssistantId(sortedAssistants[0].id);
    }
  }, [assistants, selectedAssistantId]);

  // Optimized call fetching - reduce limit and add time filtering
  const callsParams = useMemo(() => {
    const days = parseInt(timePeriod);
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    
    return {
      assistantId: selectedAssistantId,
      limit: 300, // Reduced from 1000 for better performance
      createdAtGe: cutoffDate.toISOString() // Only fetch calls within time period
    };
  }, [selectedAssistantId, timePeriod]);

  const { data: calls = [], isLoading: callsLoading, refetch: refetchCalls } = useVapiCallLogs(callsParams);

  // Only fetch analysis metrics when we have an assistant selected - conditional loading
  const analysisQuery = useVapiCallAnalysis({
    timePeriod: parseInt(timePeriod),
    assistantId: selectedAssistantId,
    concurrentCallsPeriod: 'Day'
  });
  const { data: analysisMetrics, isLoading: analysisLoading } = analysisQuery;

  // Register refresh handlers
  const { registerRefreshHandler, unregisterRefreshHandler } = useDashboardRefresh();

  useEffect(() => {
    const refreshHandler = async () => {
      await Promise.all([
        refetchCalls(),
        analysisQuery.refetch()
      ]);
    };

    registerRefreshHandler('overview', refreshHandler);

    return () => {
      unregisterRefreshHandler('overview');
    };
  }, [registerRefreshHandler, unregisterRefreshHandler, refetchCalls, analysisQuery]);

  // Memoize expensive data processing
  const processedData = useMemo(() => {
    if (!calls || calls.length === 0) {
      return {
        trendData: [],
        filteredCalls: [],
        totalCalls: 0,
        successfulCalls: 0,
        totalCost: 0,
        avgDuration: 0,
        successRate: 0,
        assistantPerformanceData: [],
        costBreakdownData: []
      };
    }

    // Filter calls by selected assistant (calls are already filtered by API)
    const filteredCalls = calls.filter(call => call.assistantId === selectedAssistantId);

    // Generate trend data
    const days = parseInt(timePeriod);
    const chartDays = Array.from({ length: Math.min(days, 30) }, (_, i) => { // Limit to 30 days for performance
      const date = new Date();
      date.setDate(date.getDate() - (Math.min(days, 30) - 1 - i));
      return date.toISOString().split('T')[0];
    });

    const trendData = chartDays.map(date => {
      const dayCalls = filteredCalls.filter(call => 
        call.createdAt && call.createdAt.startsWith(date)
      );
      
      const successful = dayCalls.filter(call => 
        call.status === 'ended' && call.endedReason !== 'call-start-error-neither-assistant-nor-server-set'
      ).length;
      
      const failed = dayCalls.length - successful;
      const totalCost = dayCalls.reduce((sum, call) => sum + (call.cost || 0), 0);
      const avgDuration = dayCalls.length > 0 ? 
        dayCalls.reduce((sum, call) => {
          if (call.startedAt && call.endedAt) {
            return sum + (new Date(call.endedAt).getTime() - new Date(call.startedAt).getTime()) / 1000;
          }
          return sum;
        }, 0) / dayCalls.length : 0;

      return {
        date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        fullDate: date,
        calls: dayCalls.length,
        successful,
        failed,
        cost: Math.round(totalCost * 100) / 100,
        avgDuration: Math.round(avgDuration),
        successRate: dayCalls.length > 0 ? Math.round((successful / dayCalls.length) * 100) : 0
      };
    });

    // Calculate key metrics
    const totalCalls = filteredCalls.length;
    const successfulCalls = filteredCalls.filter(call => 
      call.status === 'ended' && call.endedReason !== 'call-start-error-neither-assistant-nor-server-set'
    ).length;
    const totalCost = filteredCalls.reduce((sum, call) => sum + (call.cost || 0), 0);
    const avgDuration = filteredCalls.length > 0 
      ? filteredCalls.reduce((sum, call) => {
          if (call.startedAt && call.endedAt) {
            return sum + (new Date(call.endedAt).getTime() - new Date(call.startedAt).getTime()) / 1000;
          }
          return sum;
        }, 0) / filteredCalls.length
      : 0;
    const successRate = totalCalls > 0 ? Math.round((successfulCalls / totalCalls) * 100) : 0;

    // Generate assistant performance data (only for current assistant to reduce processing)
    const assistantPerformanceData = selectedAssistantId ? [{
      name: assistants?.find(a => a.id === selectedAssistantId)?.name || 'Current Assistant',
      calls: totalCalls,
      successRate,
      cost: totalCost
    }] : [];

    // Cost breakdown data
    const costBreakdownData = analysisMetrics?.costBreakdown ? 
      analysisMetrics.costBreakdown.map((item, index) => ({
        name: item.component,
        value: item.cost,
        color: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'][index % 5]
      })).filter(item => item.value > 0) : [];

    return {
      trendData,
      filteredCalls,
      totalCalls,
      successfulCalls,
      totalCost,
      avgDuration,
      successRate,
      assistantPerformanceData,
      costBreakdownData
    };
  }, [calls, selectedAssistantId, timePeriod, assistants, analysisMetrics]);

  // Extract values from memoized data
  const { 
    trendData, 
    filteredCalls, 
    totalCalls, 
    successfulCalls, 
    totalCost, 
    avgDuration, 
    successRate, 
    assistantPerformanceData, 
    costBreakdownData 
  } = processedData;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const formatDuration = (seconds: number) => {
    if (!seconds) return 'N/A';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  // Calculate call duration in seconds from startedAt and endedAt
  const getCallDuration = (call: any) => {
    if (call.startedAt && call.endedAt) {
      const duration = new Date(call.endedAt).getTime() - new Date(call.startedAt).getTime();
      return Math.round(duration / 1000);
    }
    return undefined;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ended':
        return 'bg-green-100 text-green-800';
      case 'in-progress':
        return 'bg-blue-100 text-blue-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'scheduled':
      case 'queued':
      case 'ringing':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Memoize trend calculations
  const trendIndicators = useMemo(() => {
    const calculateTrend = (data: any[], key: string) => {
      if (data.length < 2) return { trend: 'neutral', change: 0 };
      
      const recent = data.slice(-7); // Last 7 days
      const previous = data.slice(-14, -7); // Previous 7 days
      
      if (recent.length === 0 || previous.length === 0) return { trend: 'neutral', change: 0 };
      
      const recentAvg = recent.reduce((sum, item) => sum + item[key], 0) / recent.length;
      const previousAvg = previous.reduce((sum, item) => sum + item[key], 0) / previous.length;
      
      if (previousAvg === 0) return { trend: 'neutral', change: 0 };
      
      const change = ((recentAvg - previousAvg) / previousAvg) * 100;
      const trend = change > 5 ? 'up' : change < -5 ? 'down' : 'neutral';
      
      return { trend, change: Math.abs(change) };
    };

    return {
      callsTrend: calculateTrend(trendData, 'calls'),
      costTrend: calculateTrend(trendData, 'cost'),
      successTrend: calculateTrend(trendData, 'successRate')
    };
  }, [trendData]);

  const { callsTrend, costTrend, successTrend } = trendIndicators;

  // Metric cards configuration
  const metricCards = [
    {
      title: 'Total Calls',
      value: totalCalls.toLocaleString(),
      icon: Phone,
      color: 'bg-blue-500',
      trend: callsTrend,
      description: 'Total voice calls made'
    },
    {
      title: 'Success Rate',
      value: `${successRate}%`,
      icon: Target,
      color: 'bg-green-500',
      trend: successTrend,
      description: 'Successfully completed calls'
    },
    {
      title: 'Total Cost',
      value: formatCurrency(totalCost),
      icon: DollarSign,
      color: 'bg-yellow-500',
      trend: costTrend,
      description: 'Total spending on calls'
    },
    {
      title: 'Avg Duration',
      value: formatDuration(avgDuration),
      icon: Clock,
      color: 'bg-purple-500',
      trend: { trend: 'neutral', change: 0 },
      description: 'Average call duration'
    }
  ];

  const chartConfig = {
    calls: { label: 'Calls', color: '#3b82f6' },
    successful: { label: 'Successful', color: '#10b981' },
    failed: { label: 'Failed', color: '#ef4444' },
    cost: { label: 'Cost', color: '#f59e0b' },
    successRate: { label: 'Success Rate', color: '#8b5cf6' }
  };

  const loading = callsLoading || assistantsLoading;

  if (loading) {
    return (
      <div className="p-6 space-y-6">
        <div className="flex items-center justify-between">
          <div className="space-y-2">
            <div className="h-8 w-48 bg-muted rounded animate-pulse" />
            <div className="h-4 w-96 bg-muted rounded animate-pulse" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <div className="h-4 w-24 bg-muted rounded" />
                <div className="h-4 w-4 bg-muted rounded" />
              </CardHeader>
              <CardContent>
                <div className="h-8 w-20 bg-muted rounded mb-2" />
                <div className="h-3 w-32 bg-muted rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold text-foreground">
              {`${assistants?.find(a => a.id === selectedAssistantId)?.name || 'Assistant'} Dashboard`}
            </h1>
            <Badge variant="secondary" className="flex items-center gap-1">
              <Bot className="h-3 w-3" />
              {assistants?.find(a => a.id === selectedAssistantId)?.name || 'Unknown'}
            </Badge>
          </div>
          <p className="text-muted-foreground">
            {`Performance metrics and analytics for ${assistants?.find(a => a.id === selectedAssistantId)?.name || 'this assistant'}`}
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <Select value={selectedAssistantId} onValueChange={setSelectedAssistantId} disabled={assistantsLoading}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder={assistantsLoading ? "Loading..." : "Select Assistant"} />
            </SelectTrigger>
            <SelectContent>
              {assistants?.map((assistant) => (
                <SelectItem key={assistant.id} value={assistant.id}>
                  <div className="flex items-center space-x-2">
                    <Bot className="h-4 w-4" />
                    <span>{assistant.name}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={timePeriod} onValueChange={setTimePeriod}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Time Period" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 Days</SelectItem>
              <SelectItem value="30">Last 30 Days</SelectItem>
              <SelectItem value="90">Last 3 Months</SelectItem>
            </SelectContent>
          </Select>
          <SyncButton disabled={loading} />
          <RefreshButton disabled={loading} />
        </div>
      </div>

      {/* Key Metrics Cards */}
      {!selectedAssistantId ? (
        <div className="grid grid-cols-1 gap-6">
          <Card className="col-span-full">
            <CardContent className="p-6 text-center">
              <Bot className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-lg font-medium text-muted-foreground">
                Please select an assistant to view overview metrics
              </p>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {metricCards.map((metric, index) => (
            <Card key={index} className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {metric.title}
                </CardTitle>
                <div className={`p-2 rounded-full ${metric.color} bg-opacity-10`}>
                  <metric.icon className={`h-4 w-4 ${metric.color.replace('bg-', 'text-')}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline space-x-2">
                  <div className="text-2xl font-bold">{metric.value}</div>
                  {metric.trend.trend !== 'neutral' && (
                    <div className={`flex items-center text-sm ${
                      metric.trend.trend === 'up' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {metric.trend.trend === 'up' ? (
                        <ArrowUp className="h-3 w-3 mr-1" />
                      ) : (
                        <ArrowDown className="h-3 w-3 mr-1" />
                      )}
                      {metric.trend.change.toFixed(1)}%
                    </div>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {metric.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Main Dashboard Tabs - Only show when assistant is selected */}
      {selectedAssistantId && (
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="trends">Trends</TabsTrigger>
            <TabsTrigger value="assistants">Assistants</TabsTrigger>
            <TabsTrigger value="costs">Costs</TabsTrigger>
          </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Call Volume Trend */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Call Volume Trend
                </CardTitle>
                <CardDescription>
                  Daily call volume over the selected period
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[300px]">
                  <AreaChart data={trendData}>
                    <XAxis dataKey="date" />
                    <YAxis />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Area
                      type="monotone"
                      dataKey="calls"
                      stroke="#3b82f6"
                      fill="#3b82f6"
                      fillOpacity={0.2}
                    />
                  </AreaChart>
                </ChartContainer>
              </CardContent>
            </Card>

            {/* Success Rate Trend */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Success Rate Trend
                </CardTitle>
                <CardDescription>
                  Call success rate percentage over time
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[300px]">
                  <LineChart data={trendData}>
                    <XAxis dataKey="date" />
                    <YAxis />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Line
                      type="monotone"
                      dataKey="successRate"
                      stroke="#10b981"
                      strokeWidth={2}
                      dot={{ fill: '#10b981' }}
                    />
                  </LineChart>
                </ChartContainer>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Recent Activity
              </CardTitle>
              <CardDescription>
                Latest call activity and status updates
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {(() => {
                  const recentCalls = calls?.slice(0, 10) || [];
                  const filteredRecentCalls = recentCalls?.filter(call => call.assistantId === selectedAssistantId);
                  
                  if (!filteredRecentCalls || filteredRecentCalls.length === 0) {
                    return (
                      <div className="text-center py-8">
                        <Activity className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                        <p className="text-muted-foreground">
                          {selectedAssistantId === 'all' 
                            ? 'No recent calls found'
                            : `No recent calls found for ${assistants?.find(a => a.id === selectedAssistantId)?.name || 'this assistant'}`
                          }
                        </p>
                      </div>
                    );
                  }
                  
                  return filteredRecentCalls.slice(0, 5).map((call, index) => (
                    <div 
                      key={index} 
                      className={`group flex items-center justify-between p-4 border rounded-xl hover:shadow-md transition-all duration-200 cursor-pointer ${
                        selectedCallId === call.id 
                          ? 'bg-blue-50 border-blue-200 shadow-md' 
                          : 'border-gray-100 hover:bg-gray-50 hover:border-gray-200'
                      }`}
                      onClick={() => setSelectedCallId(call.id)}
                    >
                      <div className="flex items-center space-x-4">
                        <div className={`p-3 rounded-xl transition-colors ${
                          call.status === 'ended' ? 'bg-green-100 group-hover:bg-green-200' :
                          call.status === 'in-progress' ? 'bg-blue-100 group-hover:bg-blue-200' :
                          ['scheduled', 'queued', 'ringing'].includes(call.status) ? 'bg-yellow-100 group-hover:bg-yellow-200' : 'bg-gray-100 group-hover:bg-gray-200'
                        }`}>
                          <Phone className={`h-5 w-5 ${
                            call.status === 'ended' ? 'text-green-600' :
                            call.status === 'in-progress' ? 'text-blue-600' :
                            ['scheduled', 'queued', 'ringing'].includes(call.status) ? 'text-yellow-600' : 'text-gray-600'
                          }`} />
                        </div>
                        
                        <div className="min-w-0">
                          <div className="flex items-center space-x-2 mb-1">
                            <div className="flex items-center space-x-1">
                              <Bot className="h-4 w-4 text-blue-500" />
                              <p className="font-semibold text-gray-900 text-sm">{getAssistantName(call.assistantId)}</p>
                            </div>
                            <Badge className={`${getStatusColor(call.status)} text-xs capitalize px-2 py-1`}>
                              {call.status.replace('-', ' ')}
                            </Badge>
                          </div>
                          <div className="flex items-center space-x-3 text-xs text-gray-500">
                             <span className="font-mono">ID: {call.id.substring(0, 12)}...</span>
                           </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-6 text-right">
                        <div className="space-y-1">
                          <div className="flex items-center space-x-1 text-xs text-gray-500">
                            <Calendar className="h-3 w-3" />
                            <span>{formatDate(call.createdAt)}</span>
                          </div>
                          {call.endedAt && (
                            <div className="flex items-center space-x-1 text-xs text-gray-500">
                              <Clock className="h-3 w-3" />
                              <span>{formatDuration(getCallDuration(call))}</span>
                            </div>
                          )}
                        </div>

                        {call.cost && (
                          <div className="text-right">
                            <div className="flex items-center space-x-1 text-sm font-semibold text-gray-900">
                              <DollarSign className="h-4 w-4 text-green-600" />
                              <span>{formatCurrency(call.cost)}</span>
                            </div>
                            <p className="text-xs text-gray-500">Total cost</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ));
                })()}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Trends Tab */}
        <TabsContent value="trends" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Call Success vs Failure */}
            <Card>
              <CardHeader>
                <CardTitle>Call Success vs Failure</CardTitle>
                <CardDescription>
                  Comparison of successful and failed calls
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[300px]">
                  <BarChart data={trendData}>
                    <XAxis dataKey="date" />
                    <YAxis />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="successful" fill="#10b981" />
                    <Bar dataKey="failed" fill="#ef4444" />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>

            {/* Cost Trend */}
            <Card>
              <CardHeader>
                <CardTitle>Daily Cost Trend</CardTitle>
                <CardDescription>
                  Daily spending on voice calls
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[300px]">
                  <AreaChart data={trendData}>
                    <XAxis dataKey="date" />
                    <YAxis />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Area
                      type="monotone"
                      dataKey="cost"
                      stroke="#f59e0b"
                      fill="#f59e0b"
                      fillOpacity={0.2}
                    />
                  </AreaChart>
                </ChartContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Assistants Tab */}
        <TabsContent value="assistants" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Bot className="h-5 w-5" />
                Assistant Performance
              </CardTitle>
              <CardDescription>
                Compare performance across different AI assistants
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ChartContainer config={chartConfig} className="h-[400px]">
                <BarChart data={assistantPerformanceData}>
                  <XAxis dataKey="name" />
                  <YAxis />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="calls" fill="#3b82f6" />
                </BarChart>
              </ChartContainer>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Costs Tab */}
        <TabsContent value="costs" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Cost Breakdown */}
            {costBreakdownData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle>Cost Breakdown</CardTitle>
                  <CardDescription>
                    Distribution of costs across different services
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ChartContainer config={chartConfig} className="h-[300px]">
                    <PieChart>
                      <Pie
                        data={costBreakdownData}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        dataKey="value"
                      >
                        {costBreakdownData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <ChartTooltip content={<ChartTooltipContent />} />
                    </PieChart>
                  </ChartContainer>
                </CardContent>
              </Card>
            )}

            {/* Assistant Costs */}
            <Card>
              <CardHeader>
                <CardTitle>Cost by Assistant</CardTitle>
                <CardDescription>
                  Total costs for each AI assistant
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer config={chartConfig} className="h-[300px]">
                  <BarChart data={assistantPerformanceData}>
                    <XAxis dataKey="name" />
                    <YAxis />
                    <ChartTooltip content={<ChartTooltipContent />} />
                    <Bar dataKey="cost" fill="#f59e0b" />
                  </BarChart>
                </ChartContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        </Tabs>
      )}
      
      {/* Call Details Panel */}
      <CallDetailsPanel
        callId={selectedCallId}
        onClose={() => setSelectedCallId(null)}
        open={!!selectedCallId}
      />
    </div>
  );
};

export default Overview; 