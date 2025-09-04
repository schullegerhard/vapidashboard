import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RefreshCw, TrendingUp, Bot, BarChart3, Calendar, AlertCircle, CheckCircle, XCircle, Clock } from 'lucide-react';
import { useVapiMetrics, useVapiCallLogs, useVapiAssistants } from '@/services/useVapiData';
import { useVapiCallAnalysis } from '@/hooks/useVapiCallAnalysis';
import { useDashboardRefresh } from '@/contexts/DashboardRefreshContext';
import { RefreshButton } from '../shared/RefreshButton';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  ResponsiveContainer, 
  Tooltip, 
  BarChart, 
  Bar, 
  Cell 
} from 'recharts';

const Metrics = () => {
  const [selectedAssistantId, setSelectedAssistantId] = useState<string>('');
  const [timePeriod, setTimePeriod] = useState<string>('30'); // days
  const [concurrentCallsPeriod, setConcurrentCallsPeriod] = useState<string>('Day');
  
  // Get assistants for dropdown - reduced limit for faster loading
  const { data: assistants = [], isLoading: assistantsLoading } = useVapiAssistants({ limit: 50 });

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
      limit: 500, // Reduced from 1000 for better performance
      createdAtGe: cutoffDate.toISOString() // Only fetch calls within time period
    };
  }, [selectedAssistantId, timePeriod]);

  const { data: calls = [], isLoading: callsLoading, refetch: refetchCalls } = useVapiCallLogs(callsParams);

  // Only fetch analysis metrics when we have calls data - conditional loading
  const analysisQuery = useVapiCallAnalysis({
    timePeriod: parseInt(timePeriod),
    assistantId: selectedAssistantId,
    concurrentCallsPeriod: concurrentCallsPeriod as 'Day' | 'Week' | 'Month'
  });
  const { data: analysisMetrics, isLoading: analysisLoading, error: analysisError } = analysisQuery;

  // Register refresh handlers
  const { registerRefreshHandler, unregisterRefreshHandler } = useDashboardRefresh();

  useEffect(() => {
    const refreshHandler = async () => {
      await Promise.all([
        refetchCalls(),
        analysisQuery.refetch()
      ]);
    };

    registerRefreshHandler('metrics', refreshHandler);

    return () => {
      unregisterRefreshHandler('metrics');
    };
  }, [registerRefreshHandler, unregisterRefreshHandler, refetchCalls, analysisQuery]);

  // Memoize expensive computations
  const processedMetrics = useMemo(() => {
    if (!calls || calls.length === 0) {
      return {
        totalCallMinutes: 0,
        totalCalls: 0,
        totalSpent: 0,
        avgCallCost: 0,
        chartData: []
      };
    }

    // Generate chart data from calls
    const days = parseInt(timePeriod);
    const chartDays = Array.from({ length: Math.min(days, 30) }, (_, i) => { // Limit chart days for performance
      const date = new Date();
      date.setDate(date.getDate() - (Math.min(days, 30) - 1 - i));
      return date.toISOString().split('T')[0];
    });

    const chartData = chartDays.map(date => {
      const daysCalls = calls.filter(call => 
        call.createdAt && call.createdAt.startsWith(date)
      );
      
      const callMinutes = daysCalls.reduce((sum, call) => {
        const duration = call.endedAt && call.startedAt 
          ? (new Date(call.endedAt).getTime() - new Date(call.startedAt).getTime()) / (1000 * 60)
          : 0;
        return sum + duration;
      }, 0);

      const callCount = daysCalls.length;
      const totalSpent = daysCalls.reduce((sum, call) => sum + (call.cost || 0), 0);
      const avgCallCost = callCount > 0 ? totalSpent / callCount : 0;

      return {
        date,
        callMinutes: Math.round(callMinutes * 100) / 100,
        callCount,
        totalSpent: Math.round(totalSpent * 100) / 100,
        avgCallCost: Math.round(avgCallCost * 100) / 100
      };
    });

    // Calculate totals
    const totalCallMinutes = chartData.reduce((sum, day) => sum + day.callMinutes, 0);
    const totalCalls = calls.length;
    const totalSpent = calls.reduce((sum, call) => sum + (call.cost || 0), 0);
    const avgCallCost = totalCalls > 0 ? totalSpent / totalCalls : 0;

    return {
      totalCallMinutes,
      totalCalls,
      totalSpent,
      avgCallCost,
      chartData
    };
  }, [calls, timePeriod]);

  // Extract values from memoized metrics
  const { totalCallMinutes, totalCalls, totalSpent, avgCallCost, chartData } = processedMetrics;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
  };

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const loading = callsLoading || assistantsLoading;
  
  // Get selected assistant info
  const selectedAssistant = assistants?.find(a => a.id === selectedAssistantId);
  const isAssistantView = true;

  // Color schemes for charts
  const colors = {
    primary: '#3b82f6',
    secondary: '#10b981',
    accent: '#f59e0b',
    purple: '#8b5cf6',
    red: '#ef4444',
    green: '#22c55e',
    blue: '#06b6d4',
    indigo: '#6366f1',
    pink: '#ec4899',
    orange: '#f97316'
  };

  // Custom tooltip component
  const CustomTooltip = ({ 
    active, 
    payload, 
    label, 
    dataKey,
    formatValue
  }: {
    active?: boolean;
    payload?: any[];
    label?: string;
    dataKey?: string;
    formatValue?: (value: number) => string;
  }) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      const value = data.value;
      let formattedDate = label;
      
      // Try to format as date if it looks like a date
      if (label && (label.includes('-') || label.includes('/'))) {
        try {
          formattedDate = new Date(label).toLocaleDateString('en-US', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
          });
        } catch (e) {
          formattedDate = label;
        }
      }

      // Format value based on data key for existing metric cards
      const formatValueFallback = (val: number, key: string) => {
        if (key && (key.includes('totalSpent') || key.includes('avgCallCost'))) {
          return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 2
          }).format(val);
        }
        return val.toString();
      };

      return (
        <div className="bg-background/95 backdrop-blur-sm border border-border/50 rounded-lg p-3 shadow-lg">
          <p className="text-xs text-muted-foreground mb-1">{formattedDate}</p>
          <div className="flex items-center gap-2">
            <div 
              className="w-3 h-3 rounded-sm" 
              style={{ backgroundColor: data.color }}
            />
            <span className="text-sm font-medium">
              {dataKey || data.dataKey}: {formatValue ? formatValue(value) : formatValueFallback(value, dataKey || data.dataKey)}
            </span>
          </div>
        </div>
      );
    }
    return null;
  };

  const MetricCard = ({ 
    title, 
    value, 
    color, 
    gradient, 
    shadowColor,
    data, 
    dataKey 
  }: {
    title: string;
    value: string | number;
    color: string;
    gradient: string;
    shadowColor: string;
    data: any[];
    dataKey: string;
  }) => (
    <div 
      className="group relative flex h-full min-h-[220px] w-full flex-col overflow-hidden rounded-2xl bg-gradient-to-br from-background/95 to-background/80 border border-border/50 backdrop-blur-sm shadow-lg shadow-black/5 dark:shadow-black/20 transition-all duration-500 ease-out hover:shadow-2xl hover:shadow-black/10 dark:hover:shadow-black/30 hover:border-border/80 transform-gpu"
      style={{ boxShadow: `${shadowColor} 0px 20px 40px -20px` }}
    >
      {/* Background gradient overlay */}
      <div 
        className="absolute inset-0 opacity-[0.15] transition-opacity duration-500 group-hover:opacity-[0.25] dark:opacity-[0.08] dark:group-hover:opacity-[0.15]"
        style={{ background: gradient }}
      />
      
      {/* Pattern overlay */}
      <div 
        className="absolute inset-0 opacity-[0.03] dark:opacity-[0.02]"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='0.05'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
        }}
      />

      {/* Content */}
      <div className="relative z-10 flex flex-1 flex-col p-6">
        <h3 className="mb-2 text-sm font-medium text-text/60 transition-colors duration-300 group-hover:text-text/80">
          {title}
        </h3>
        <div className="mb-4 flex items-baseline gap-2">
          <p className="font-mono text-3xl font-bold text-text transition-colors duration-300 md:text-4xl">
            <span className="inline-block tabular-nums">{value}</span>
          </p>
        </div>
        
        {/* Chart */}
        <div className="relative min-h-[120px] w-full flex-1 opacity-60 transition-opacity duration-300 group-hover:opacity-100">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <defs>
                <linearGradient id={`gradient-${dataKey}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={color} stopOpacity={0.8} />
                  <stop offset="95%" stopColor={color} stopOpacity={0.3} />
                </linearGradient>
              </defs>
              <XAxis 
                dataKey="date" 
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 8, opacity: 0.5 }}
                tickFormatter={(value) => {
                  const date = new Date(value);
                  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
                }}
              />
              <YAxis hide />
              <Tooltip 
                content={(props) => <CustomTooltip {...props} dataKey={dataKey} />}
                cursor={{ stroke: color, strokeWidth: 1, strokeDasharray: '3 3' }}
              />
              <Area
                type="monotone"
                dataKey={dataKey}
                stroke={color}
                fillOpacity={0.6}
                fill={`url(#gradient-${dataKey})`}
                strokeWidth={1.5}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Decorative elements */}
      <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-gradient-to-br from-primary/10 to-primary/5 blur-3xl transition-all duration-700 group-hover:scale-150" />
      <div className="absolute -bottom-4 -left-4 h-24 w-24 rounded-full bg-gradient-to-tr from-primary/10 to-primary/5 blur-2xl transition-all duration-700 group-hover:scale-150" />
    </div>
  );

  return (
    <div className="space-y-6 px-6 pt-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground">
            {isAssistantView ? `${selectedAssistant?.name || 'Assistant'} Metrics` : 'Call Analysis Dashboard'}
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

          {/* Assistant Selector Dropdown */}
          <div className="flex items-center space-x-2">
            <Bot className="h-4 w-4 text-muted-foreground" />
            <Select value={selectedAssistantId} onValueChange={setSelectedAssistantId}>
              <SelectTrigger className="w-48">
                <SelectValue placeholder="Select Assistant" />
              </SelectTrigger>
              <SelectContent>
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
          <RefreshButton disabled={loading} />
        </div>
      </div>

      {/* Original Metric Cards */}
      {loading ? (
        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index} className="min-h-[220px]">
              <CardContent className="p-6">
                <Skeleton className="h-4 w-32 mb-4" />
                <Skeleton className="h-10 w-20 mb-6" />
                <Skeleton className="h-24 w-full" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : !selectedAssistantId ? (
        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="col-span-full">
            <CardContent className="p-6 text-center">
              <Bot className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-lg font-medium text-muted-foreground">
                Please select an assistant to view metrics
              </p>
            </CardContent>
          </Card>
        </div>
      ) : (
        <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <MetricCard
            title="Total Call Minutes"
            value={totalCallMinutes.toFixed(2)}
            color="#10b981"
            gradient="linear-gradient(135deg, rgb(16, 185, 129), rgb(5, 150, 105))"
            shadowColor="rgba(16, 185, 129, 0.15)"
            data={chartData}
            dataKey="callMinutes"
          />
          
          <MetricCard
            title="Number of Calls"
            value={totalCalls}
            color="#f59e0b"
            gradient="linear-gradient(135deg, rgb(245, 158, 11), rgb(217, 119, 6))"
            shadowColor="rgba(245, 158, 11, 0.15)"
            data={chartData}
            dataKey="callCount"
          />
          
          <MetricCard
            title="Total Spent"
            value={formatCurrency(totalSpent)}
            color="#8b5cf6"
            gradient="linear-gradient(135deg, rgb(139, 92, 246), rgb(124, 58, 237))"
            shadowColor="rgba(139, 92, 246, 0.15)"
            data={chartData}
            dataKey="totalSpent"
          />
          
          <MetricCard
            title="Average Cost per Call"
            value={formatCurrency(avgCallCost)}
            color="#3b82f6"
            gradient="linear-gradient(135deg, rgb(59, 130, 246), rgb(37, 99, 235))"
            shadowColor="rgba(59, 130, 246, 0.15)"
            data={chartData}
            dataKey="avgCallCost"
          />
        </div>
      )}

      {/* Call Analysis Charts Section - Lazy loaded */}
      {selectedAssistantId && !loading && (
        <div className="mt-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Detailed Analysis</h2>
            {analysisLoading && (
              <div className="flex items-center space-x-2 text-muted-foreground">
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span className="text-sm">Loading analysis...</span>
              </div>
            )}
          </div>
        </div>
      )}
      
      {analysisMetrics && !analysisLoading && (
        <>
          {/* First Row - Call Analysis */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Reason Call Ended */}
            <Card className="min-h-[400px]">
              <CardHeader>
                <CardTitle className="text-lg font-semibold">Reason Call Ended</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={analysisMetrics.callEndReasons}>
                    <XAxis 
                      dataKey="reason" 
                      angle={-45}
                      textAnchor="end"
                      height={80}
                      fontSize={10}
                    />
                    <YAxis />
                    <Tooltip 
                      content={(props) => (
                        <CustomTooltip {...props} formatValue={(value) => `${value} calls`} />
                      )}
                    />
                    <Bar dataKey="count" fill={colors.purple} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Average Call Duration by Assistant */}
            <Card className="min-h-[400px]">
              <CardHeader>
                <CardTitle className="text-lg font-semibold">Average Call Duration by Assistant</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={analysisMetrics.assistantDurations}>
                    <XAxis 
                      dataKey="assistantName" 
                      angle={-45}
                      textAnchor="end"
                      height={80}
                      fontSize={10}
                    />
                    <YAxis tickFormatter={(value) => formatDuration(value)} />
                    <Tooltip 
                      content={(props) => (
                        <CustomTooltip {...props} formatValue={formatDuration} />
                      )}
                    />
                    <Bar dataKey="averageDuration" fill={colors.green} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Cost Breakdown */}
            <Card className="min-h-[400px]">
              <CardHeader>
                <CardTitle className="text-lg font-semibold">Cost Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={analysisMetrics.costBreakdown}>
                    <XAxis dataKey="component" />
                    <YAxis tickFormatter={(value) => formatCurrency(value)} />
                    <Tooltip 
                      content={(props) => (
                        <CustomTooltip {...props} formatValue={formatCurrency} />
                      )}
                    />
                    <Bar dataKey="cost" fill={colors.orange} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Second Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Success Evaluation */}
            <Card className="min-h-[400px]">
              <CardHeader>
                <CardTitle className="text-lg font-semibold">Success Evaluation</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={analysisMetrics.successEvaluation}>
                    <XAxis dataKey="result" />
                    <YAxis />
                    <Tooltip 
                      content={(props) => (
                        <CustomTooltip {...props} formatValue={(value) => `${value} calls`} />
                      )}
                    />
                    <Bar dataKey="count">
                      {analysisMetrics.successEvaluation.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={
                            entry.result === 'true' ? colors.green : 
                            entry.result === 'false' ? colors.red : 
                            colors.blue
                          } 
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Unsuccessful Calls */}
            <Card className="min-h-[400px]">
              <CardHeader>
                <CardTitle className="text-lg font-semibold">Unsuccessful calls</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-80 overflow-y-auto">
                  {analysisMetrics.unsuccessfulCalls && analysisMetrics.unsuccessfulCalls.length > 0 ? (
                    analysisMetrics.unsuccessfulCalls.map((call, index) => (
                      <div key={call.id} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-950/20 rounded-lg border border-red-200 dark:border-red-800">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <XCircle className="h-4 w-4 text-red-500" />
                            <span className="font-medium text-sm">{call.assistantName}</span>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {formatTimestamp(call.createdAt)} • {call.endedReason}
                          </p>
                        </div>
                        <Badge variant="destructive" className="text-xs">
                          Failed
                        </Badge>
                      </div>
                    ))
                  ) : (
                    <div className="flex items-center justify-center h-32 text-muted-foreground">
                      <div className="text-center">
                        <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-500" />
                        <p className="text-sm">No unsuccessful calls</p>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Number of Concurrent Calls */}
            <Card className="min-h-[400px]">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-semibold">Number of Concurrent Calls</CardTitle>
                  <Select value={concurrentCallsPeriod} onValueChange={setConcurrentCallsPeriod}>
                    <SelectTrigger className="w-24">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Day">Day</SelectItem>
                      <SelectItem value="Week">Week</SelectItem>
                      <SelectItem value="Month">Month</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={analysisMetrics.concurrentCalls}>
                    <defs>
                      <linearGradient id="concurrentGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={colors.blue} stopOpacity={0.8} />
                        <stop offset="95%" stopColor={colors.blue} stopOpacity={0.3} />
                      </linearGradient>
                    </defs>
                    <XAxis 
                      dataKey="timestamp" 
                      tickFormatter={(value) => {
                        const date = new Date(value);
                        return date.toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric' 
                        });
                      }}
                    />
                    <YAxis />
                    <Tooltip 
                      content={(props) => (
                        <CustomTooltip 
                          {...props} 
                          formatValue={(value) => `${value} concurrent calls`}
                        />
                      )}
                      labelFormatter={(label) => formatTimestamp(label)}
                    />
                    <Area
                      type="monotone"
                      dataKey="count"
                      stroke={colors.blue}
                      fillOpacity={0.6}
                      fill="url(#concurrentGradient)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>


        </>
      )}

      {/* Loading state for analysis charts */}
      {analysisLoading && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, index) => (
              <Card key={index} className="min-h-[400px]">
                <CardContent className="p-6">
                  <Skeleton className="h-6 w-40 mb-4" />
                  <Skeleton className="h-64 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {Array.from({ length: 3 }).map((_, index) => (
              <Card key={index} className="min-h-[400px]">
                <CardContent className="p-6">
                  <Skeleton className="h-6 w-40 mb-4" />
                  <Skeleton className="h-64 w-full" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default Metrics; 