import React, { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { 
  Phone, 
  Search, 
  Filter, 
  RefreshCw, 
  Bot,
  Calendar,
  Clock,
  DollarSign,
  PhoneCall,
  PhoneIncoming,
  PhoneOutgoing,
  Activity,
  TrendingUp,
  Users,
  X
} from 'lucide-react';
import { useVapiCallLogs, useVapiAssistants } from '@/services/useVapiData';
import { useDashboardRefresh } from '@/contexts/DashboardRefreshContext';
import { RefreshButton } from '../shared/RefreshButton';
import CallDetailsPanel from './CallDetailsPanel';

const CallLogs = () => {
  const [selectedAssistantId, setSelectedAssistantId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedCallId, setSelectedCallId] = useState<string | null>(null);

  // Get assistants for dropdown
  const { data: assistants = [], isLoading: assistantsLoading } = useVapiAssistants();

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
  
  // Get call logs with filtering
  const { data: calls = [], isLoading, error, refetch } = useVapiCallLogs({
    assistantId: selectedAssistantId,
    status: statusFilter !== 'all' ? statusFilter : undefined,
    limit: 1000
  });

  // Register refresh handlers
  const { registerRefreshHandler, unregisterRefreshHandler } = useDashboardRefresh();

  useEffect(() => {
    const refreshHandler = async () => {
      await refetch();
    };

    registerRefreshHandler('callLogs', refreshHandler);

    return () => {
      unregisterRefreshHandler('callLogs');
    };
  }, [registerRefreshHandler, unregisterRefreshHandler, refetch]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(amount);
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

  const formatDuration = (seconds?: number) => {
    if (!seconds) return 'N/A';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };
  
  // Calculate call duration in seconds from startedAt and endedAt
  const getCallDuration = (call: any) => {
    if (call.startedAt && call.endedAt) {
      const duration = new Date(call.endedAt).getTime() - new Date(call.startedAt).getTime();
      return Math.round(duration / 1000);
    }
    return undefined;
  };

  // Filter calls based on search query and status
  const filteredCalls = useMemo(() => {
    if (!calls) return [];
    
    return calls.filter(call => {
      // Search filter
      if (searchQuery) {
        const searchLower = searchQuery.toLowerCase();
        const matchesSearch = (
          call.id.toLowerCase().includes(searchLower) ||
          call.type?.toLowerCase().includes(searchLower) ||
          call.status.toLowerCase().includes(searchLower)
        );
        if (!matchesSearch) return false;
      }
      
      // Status filter
      if (statusFilter !== 'all' && call.status !== statusFilter) {
        return false;
      }
      
      return true;
    });
  }, [calls, searchQuery, statusFilter]);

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

  const selectedAssistant = assistants?.find(a => a.id === selectedAssistantId);

  // Calculate statistics
  const stats = useMemo(() => {
    if (!filteredCalls) return { total: 0, ended: 0, inProgress: 0, failed: 0, totalCost: 0 };
    
    return {
      total: filteredCalls.length,
      ended: filteredCalls.filter(c => c.status === 'ended').length,
      inProgress: filteredCalls.filter(c => c.status === 'in-progress').length,
      failed: 0, // 'failed' is not a valid status in VapiCall type
      totalCost: filteredCalls.reduce((sum, call) => sum + (call.cost || 0), 0)
    };
  }, [filteredCalls]);

  const hasActiveFilters = searchQuery || statusFilter !== 'all' || (selectedAssistantId !== assistants?.[0]?.id);

  return (
    <div className="flex h-full relative bg-gray-50">
      <div className={`${selectedCallId ? 'w-full lg:w-3/5 xl:w-2/3' : 'w-full'} transition-all duration-300`}>
        <div className="p-6 space-y-6">
          {/* Header with integrated filters */}
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">
                  Call Logs
                </h1>
                <p className="text-gray-600 mt-2">
                  {`View call history for ${selectedAssistant?.name || 'this assistant'}`}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {/* Filters inline with header */}
                <div className="hidden md:flex items-center gap-2">
                  {/* Status Filter */}
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[130px] h-9">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="ended">Ended</SelectItem>
                      <SelectItem value="in-progress">In Progress</SelectItem>
                      <SelectItem value="scheduled">Scheduled</SelectItem>
                      <SelectItem value="queued">Queued</SelectItem>
                      <SelectItem value="ringing">Ringing</SelectItem>
                    </SelectContent>
                  </Select>

                  {/* Assistant Filter */}
                  <Select value={selectedAssistantId} onValueChange={setSelectedAssistantId}>
                    <SelectTrigger className="w-[150px] h-9">
                      <SelectValue placeholder="Assistant" />
                    </SelectTrigger>
                    <SelectContent>
                      {assistantsLoading ? (
                        <SelectItem value="loading" disabled>Loading...</SelectItem>
                      ) : (
                        assistants?.map((assistant) => (
                          <SelectItem key={assistant.id} value={assistant.id}>
                            {assistant.name}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                  </Select>
                  
                  {/* Clear Filters */}
                  {hasActiveFilters && (
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedAssistantId(assistants?.[0]?.id || '');
                        setStatusFilter('all');
                      }}
                      className="flex items-center space-x-1 h-9"
                    >
                      <X className="h-3 w-3" />
                      <span>Clear</span>
                    </Button>
                  )}
                </div>
                
                <RefreshButton 
                  disabled={isLoading}
                  className="bg-white hover:bg-gray-50"
                />
              </div>
            </div>
            
                                      {/* Mobile filters - only visible on small screens */}
             <div className="md:hidden mt-3">
               <div className="flex items-center gap-2">
                 <Select value={statusFilter} onValueChange={setStatusFilter}>
                   <SelectTrigger className="w-[100px]">
                     <SelectValue placeholder="Status" />
                   </SelectTrigger>
                   <SelectContent>
                     <SelectItem value="all">All Status</SelectItem>
                     <SelectItem value="ended">Ended</SelectItem>
                     <SelectItem value="in-progress">In Progress</SelectItem>
                     <SelectItem value="scheduled">Scheduled</SelectItem>
                     <SelectItem value="queued">Queued</SelectItem>
                     <SelectItem value="ringing">Ringing</SelectItem>
                   </SelectContent>
                 </Select>
                 
                 <Select value={selectedAssistantId} onValueChange={setSelectedAssistantId}>
                   <SelectTrigger className="w-[120px]">
                     <SelectValue placeholder="Assistant" />
                   </SelectTrigger>
                    <SelectContent>
                      {assistantsLoading ? (
                        <SelectItem value="loading" disabled>Loading...</SelectItem>
                      ) : (
                        assistants?.map((assistant) => (
                          <SelectItem key={assistant.id} value={assistant.id}>
                            {assistant.name}
                          </SelectItem>
                        ))
                      )}
                    </SelectContent>
                 </Select>
               </div>
             </div>
          </div>

          {/* Statistics Cards */}
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <Card className="bg-white border-0 shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Calls</p>
                    <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                  </div>
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <PhoneCall className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-0 shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Completed</p>
                    <p className="text-2xl font-bold text-green-600">{stats.ended}</p>
                  </div>
                  <div className="p-2 bg-green-100 rounded-lg">
                    <PhoneIncoming className="h-5 w-5 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-0 shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">In Progress</p>
                    <p className="text-2xl font-bold text-blue-600">{stats.inProgress}</p>
                  </div>
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <Activity className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-0 shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Failed</p>
                    <p className="text-2xl font-bold text-red-600">{stats.failed}</p>
                  </div>
                  <div className="p-2 bg-red-100 rounded-lg">
                    <PhoneOutgoing className="h-5 w-5 text-red-600" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-white border-0 shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">Total Cost</p>
                    <p className="text-2xl font-bold text-gray-900">{formatCurrency(stats.totalCost)}</p>
                  </div>
                  <div className="p-2 bg-blue-100 rounded-lg">
                    <TrendingUp className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>



          {/* Call Logs List */}
          <Card className="bg-white border-0 shadow-sm">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold text-gray-900">Call History</CardTitle>
                  <CardDescription className="text-gray-600">
                    {filteredCalls ? `Showing ${filteredCalls.length} of ${calls?.length || 0} calls` : 'Loading call logs...'}
                  </CardDescription>
                </div>
                {filteredCalls && filteredCalls.length > 0 && (
                  <Badge variant="outline" className="text-gray-600">
                    {filteredCalls.length} results
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 8 }).map((_, index) => (
                    <div key={index} className="flex items-center space-x-4 p-4 border border-gray-100 rounded-xl bg-gray-50/50">
                      <Skeleton className="h-12 w-12 rounded-full bg-gray-200" />
                      <div className="flex-1 space-y-2">
                        <Skeleton className="h-4 w-32 bg-gray-200" />
                        <Skeleton className="h-3 w-24 bg-gray-200" />
                      </div>
                      <div className="space-y-2">
                        <Skeleton className="h-6 w-20 bg-gray-200" />
                        <Skeleton className="h-3 w-16 bg-gray-200" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : filteredCalls && filteredCalls.length > 0 ? (
                <div className="space-y-3 max-h-[600px] overflow-y-auto">
                  {filteredCalls.map((call) => (
                    <div 
                      key={call.id} 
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
                  ))}
                </div>
              ) : (
                <div className="text-center py-16">
                  <div className="mx-auto w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-4">
                    <Phone className="h-12 w-12 text-gray-400" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">
                    {hasActiveFilters ? 'No matching calls found' : 'No calls yet'}
                  </h3>
                  <p className="text-gray-500 max-w-sm mx-auto">
                    {hasActiveFilters
                      ? 'Try adjusting your search terms or filters to find what you\'re looking for.'
                      : 'Your call history will appear here once you start making calls with your assistants.'
                    }
                  </p>
                  {hasActiveFilters && (
                    <Button 
                      variant="outline" 
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedAssistantId('all');
                        setStatusFilter('all');
                      }}
                      className="mt-4"
                    >
                      Clear all filters
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
      
      {/* Call Details Panel */}
      <CallDetailsPanel
        callId={selectedCallId}
        onClose={() => setSelectedCallId(null)}
        open={!!selectedCallId}
      />
    </div>
  );
};

export default CallLogs; 