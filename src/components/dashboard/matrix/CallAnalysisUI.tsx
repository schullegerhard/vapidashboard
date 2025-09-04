import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertCircle, CheckCircle, XCircle, Clock } from 'lucide-react';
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
import { 
  VapiCallAnalysisMetrics,
  VapiCallEndReason,
  VapiAssistantDuration,
  VapiCostComponent,
  VapiSuccessEvaluation,
  VapiUnsuccessfulCall,
  VapiConcurrentCall
} from '@/types/vapi';

interface CallAnalysisUIProps {
  data: VapiCallAnalysisMetrics;
  concurrentCallsPeriod: string;
  onConcurrentCallsPeriodChange: (period: string) => void;
  loading?: boolean;
}

const CallAnalysisUI: React.FC<CallAnalysisUIProps> = ({
  data,
  concurrentCallsPeriod,
  onConcurrentCallsPeriodChange,
  loading = false
}) => {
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

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 3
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

  // Custom tooltip component
  const CustomTooltip = ({ 
    active, 
    payload, 
    label,
    formatValue
  }: {
    active?: boolean;
    payload?: any[];
    label?: string;
    formatValue?: (value: number) => string;
  }) => {
    if (active && payload && payload.length) {
      const data = payload[0];
      const value = data.value;

      return (
        <div className="bg-background/95 backdrop-blur-sm border border-border/50 rounded-lg p-3 shadow-lg">
          <p className="text-xs text-muted-foreground mb-1">{label}</p>
          <div className="flex items-center gap-2">
            <div 
              className="w-3 h-3 rounded-sm" 
              style={{ backgroundColor: data.color }}
            />
            <span className="text-sm font-medium">
              {data.dataKey}: {formatValue ? formatValue(value) : value}
            </span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6">
      {/* First Row - Call Analysis */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Reason Call Ended */}
        <Card className="min-h-[400px]">
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Reason Call Ended</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.callEndReasons}>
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
              <BarChart data={data.assistantDurations}>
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
              <BarChart data={data.costBreakdown}>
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
              <BarChart data={data.successEvaluation}>
                <XAxis dataKey="result" />
                <YAxis />
                <Tooltip 
                  content={(props) => (
                    <CustomTooltip {...props} formatValue={(value) => `${value} calls`} />
                  )}
                />
                <Bar dataKey="count">
                  {data.successEvaluation.map((entry, index) => (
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
              {data.unsuccessfulCalls && data.unsuccessfulCalls.length > 0 ? (
                data.unsuccessfulCalls.map((call, index) => (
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
              <Select value={concurrentCallsPeriod} onValueChange={onConcurrentCallsPeriodChange}>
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
              <AreaChart data={data.concurrentCalls}>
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

      {/* Summary Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Calls</p>
                <p className="text-2xl font-bold">{data.totalCalls}</p>
              </div>
              <div className="h-8 w-8 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Success Rate</p>
                <p className="text-2xl font-bold">{data.successRate.toFixed(1)}%</p>
              </div>
              <div className="h-8 w-8 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                <CheckCircle className="h-4 w-4 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Cost</p>
                <p className="text-2xl font-bold">{formatCurrency(data.totalCost)}</p>
              </div>
              <div className="h-8 w-8 bg-orange-100 dark:bg-orange-900 rounded-full flex items-center justify-center">
                <AlertCircle className="h-4 w-4 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Avg Duration</p>
                <p className="text-2xl font-bold">{formatDuration(data.averageCallDuration)}</p>
              </div>
              <div className="h-8 w-8 bg-purple-100 dark:bg-purple-900 rounded-full flex items-center justify-center">
                <Clock className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CallAnalysisUI; 