import React, { useState, useEffect } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import { ArrowLeft, Copy, Play, Pause, Phone, CheckCircle, MessageSquare, Clock, AlertCircle, Plus, RefreshCw } from 'lucide-react';
import { VapiCampaign, VapiCall, VapiPhoneNumber } from '@/types/vapi';
import { VapiService } from '@/services/vapiService';
import { useToast } from '@/components/ui/use-toast';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface CampaignDetailPanelProps {
  open: boolean;
  onClose: () => void;
  campaign: VapiCampaign | null;
  onCampaignAction?: (campaignId: string, action: string) => void;
}

const CampaignDetailPanel: React.FC<CampaignDetailPanelProps> = ({ 
  open, 
  onClose, 
  campaign, 
  onCampaignAction 
}) => {
  const [calls, setCalls] = useState<VapiCall[]>([]);
  const [selectedCalls, setSelectedCalls] = useState<Set<string>>(new Set());
  const [isLoadingCalls, setIsLoadingCalls] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [phoneNumber, setPhoneNumber] = useState<VapiPhoneNumber | null>(null);
  const [isLoadingPhoneNumber, setIsLoadingPhoneNumber] = useState(false);
  const [cachedCalls, setCachedCalls] = useState<Map<string, VapiCall[]>>(new Map());
  const { toast } = useToast();

  useEffect(() => {
    if (campaign && open) {
      loadCampaignCalls();
      loadPhoneNumber();
    }
  }, [campaign, open]);

  const loadCampaignCalls = async (forceRefresh = false) => {
    if (!campaign) return;

    // Check cache first (unless forced refresh)
    if (!forceRefresh) {
      const cachedData = cachedCalls.get(campaign.id);
      if (cachedData) {
        console.log('Using cached calls for campaign:', campaign.id);
        setCalls(cachedData);
        if (cachedData.length === 0) {
          setError('No calls found for this campaign yet.');
        }
        return;
      }
    }

    try {
      setIsLoadingCalls(true);
      setError(null);
      setLoadingProgress('Initializing...');
      
      console.log('Loading calls for campaign:', campaign.id, campaign.name, forceRefresh ? '(forced refresh)' : '');
      
      // Use a reasonable limit to balance performance and completeness
      const optimizedLimit = 200; // Reduced from 1000 for faster loading
      
      setLoadingProgress('Fetching recent calls...');
      console.log(`Loading calls with limit: ${optimizedLimit}`);
      
      const allCalls = await VapiService.getCallLogs({ limit: optimizedLimit });
      
      setLoadingProgress('Filtering campaign calls...');
      const campaignCalls = allCalls.filter(call => call.campaignId === campaign.id);
      
      setLoadingProgress('Processing call data...');
      console.log(`Final result: Found ${campaignCalls.length} calls for campaign ${campaign.id}`);
      
      // Sort calls by most recent first
      const sortedCalls = campaignCalls.sort((a, b) => {
        const dateA = new Date(a.createdAt || a.startedAt || 0);
        const dateB = new Date(b.createdAt || b.startedAt || 0);
        return dateB.getTime() - dateA.getTime();
      });
      
      // Cache the results
      setCachedCalls(prev => new Map(prev).set(campaign.id, sortedCalls));
      setCalls(sortedCalls);
      
      if (sortedCalls.length === 0) {
        setError('No calls found for this campaign yet.');
      }
    } catch (error) {
      console.error('Error loading campaign calls:', error);
      setError('Failed to load campaign calls. Please try again later.');
      setCalls([]); // Set empty array on error
    } finally {
      setIsLoadingCalls(false);
      setLoadingProgress('');
    }
  };

  const loadPhoneNumber = async () => {
    if (!campaign) return;

    try {
      setIsLoadingPhoneNumber(true);
      console.log('Loading phone number for campaign:', campaign.id, 'phoneNumberId:', campaign.phoneNumberId);
      
      // If campaign already has full phone number object, use it
      if (campaign.phoneNumber && typeof campaign.phoneNumber === 'object') {
        console.log('Using embedded phone number:', campaign.phoneNumber);
        setPhoneNumber(campaign.phoneNumber);
        return;
      }
      
      // If campaign has phoneNumberId, fetch the full phone number
      if (campaign.phoneNumberId) {
        console.log('Fetching phone number by ID:', campaign.phoneNumberId);
        const fetchedPhoneNumber = await VapiService.getPhoneNumberById(campaign.phoneNumberId);
        console.log('Fetched phone number:', fetchedPhoneNumber);
        setPhoneNumber(fetchedPhoneNumber);
      } else {
        console.log('No phone number ID found for campaign');
        setPhoneNumber(null);
      }
    } catch (error) {
      console.error('Error loading phone number:', error);
      setPhoneNumber(null);
    } finally {
      setIsLoadingPhoneNumber(false);
    }
  };

  if (!campaign) return null;

  const copyDocumentId = () => {
    navigator.clipboard.writeText(campaign.id.toString());
    toast({
      title: 'Copied',
      description: 'Campaign ID copied to clipboard',
    });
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

  const formatDuration = (startedAt?: string, endedAt?: string) => {
    if (!startedAt || !endedAt) return '-';
    const start = new Date(startedAt);
    const end = new Date(endedAt);
    const duration = Math.floor((end.getTime() - start.getTime()) / 1000);
    
    if (duration < 60) {
      return `${duration}s`;
    } else {
      const minutes = Math.floor(duration / 60);
      const seconds = duration % 60;
      return `${minutes}m ${seconds}s`;
    }
  };

  const getCallStats = () => {
    const totalCalls = calls.length;
    const endedCalls = calls.filter(call => call.status === 'ended').length;
    const pickedUpCalls = calls.filter(call => 
      call.status === 'ended' && 
      call.endedReason && 
      !call.endedReason.includes('no-answer') && 
      !call.endedReason.includes('busy')
    ).length;
    const voicemailCalls = calls.filter(call => 
      call.endedReason && 
      call.endedReason.includes('voicemail')
    ).length;

    return {
      totalCalls,
      endedCalls,
      pickedUpCalls,
      voicemailCalls
    };
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      draft: { color: 'bg-gray-100 text-gray-800', label: 'Draft' },
      scheduled: { color: 'bg-blue-100 text-blue-800', label: 'Scheduled' },
      running: { color: 'bg-green-100 text-green-800', label: 'Running' },
      paused: { color: 'bg-yellow-100 text-yellow-800', label: 'Paused' },
      completed: { color: 'bg-green-100 text-green-800', label: 'Completed' },
      cancelled: { color: 'bg-red-100 text-red-800', label: 'Cancelled' }
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.draft;
    
    return (
      <Badge className={`${config.color} border-0`}>
        {config.label}
      </Badge>
    );
  };

  const handleAction = (action: string) => {
    if (onCampaignAction) {
      onCampaignAction(campaign.id, action);
    }
  };

  const handleSelectCall = (callId: string, checked: boolean) => {
    const newSelected = new Set(selectedCalls);
    if (checked) {
      newSelected.add(callId);
    } else {
      newSelected.delete(callId);
    }
    setSelectedCalls(newSelected);
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedCalls(new Set(calls.map(call => call.id)));
    } else {
      setSelectedCalls(new Set());
    }
  };

  const stats = getCallStats();

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent 
        className="w-full p-0 !max-w-none !w-[75vw]" 
        style={{ width: '75vw !important', maxWidth: '75vw !important', minWidth: '75vw' }}
        side="right"
      >
        <SheetHeader className="hidden">
          <SheetTitle>Campaign Details</SheetTitle>
        </SheetHeader>

        {/* Enhanced Campaign Header */}
        <div className="p-6 border-b">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Button variant="ghost" size="sm" onClick={onClose} className="hover:bg-gray-100">
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <h1 className="text-2xl font-bold">{campaign.name}</h1>
                  <Button variant="ghost" size="sm" onClick={copyDocumentId} className="text-gray-500 hover:text-gray-700 hover:bg-gray-100">
                    <Copy className="h-4 w-4" />
                  </Button>
                  {getStatusBadge(campaign.status)}
                </div>
                <div className="flex items-center gap-6 text-sm text-gray-600">
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4" />
                    <span>
                      {isLoadingPhoneNumber ? (
                        'Loading...'
                      ) : phoneNumber ? (
                        phoneNumber.number
                      ) : (
                        'No phone number'
                      )}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    <span>Created {formatDate(campaign.createdAt)}</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {campaign.status === 'draft' || campaign.status === 'paused' ? (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => handleAction('start')}
                  className="bg-green-50 border-green-200 text-green-700 hover:bg-green-100"
                >
                  <Play className="h-4 w-4 mr-2" />
                  Start
                </Button>
              ) : null}
              {campaign.status === 'running' ? (
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => handleAction('pause')}
                  className="bg-yellow-50 border-yellow-200 text-yellow-700 hover:bg-yellow-100"
                >
                  <Pause className="h-4 w-4 mr-2" />
                  Pause
                </Button>
              ) : null}
            </div>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="p-6 bg-gray-50/50">
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-blue-50 rounded-lg">
                  <Phone className="h-5 w-5 text-blue-600" />
                </div>
                <span className="text-sm font-medium text-gray-700">Total Calls</span>
              </div>
              <p className="text-3xl font-bold text-gray-900">{stats.totalCalls}</p>
              <p className="text-xs text-gray-500 mt-1">All initiated calls</p>
            </div>
            <div className="bg-white p-5 rounded-xl border shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-green-50 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-green-600" />
                </div>
                <span className="text-sm font-medium text-gray-700">Ended Calls</span>
              </div>
              <p className="text-3xl font-bold text-gray-900">{stats.endedCalls}</p>
              <p className="text-xs text-gray-500 mt-1">Completed calls</p>
            </div>
            <div className="bg-white p-5 rounded-xl border shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-emerald-50 rounded-lg">
                  <Phone className="h-5 w-5 text-emerald-600" />
                </div>
                <span className="text-sm font-medium text-gray-700">Picked Up</span>
              </div>
              <p className="text-3xl font-bold text-gray-900">{stats.pickedUpCalls}</p>
              <p className="text-xs text-gray-500 mt-1">Successful connections</p>
            </div>
            <div className="bg-white p-5 rounded-xl border shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-3 mb-3">
                <div className="p-2 bg-orange-50 rounded-lg">
                  <MessageSquare className="h-5 w-5 text-orange-600" />
                </div>
                <span className="text-sm font-medium text-gray-700">Voicemail</span>
              </div>
              <p className="text-3xl font-bold text-gray-900">{stats.voicemailCalls}</p>
              <p className="text-xs text-gray-500 mt-1">Left voicemails</p>
            </div>
          </div>
        </div>

        {/* Call Results */}
        <div className="flex-1 p-6 bg-white">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900">Call Results</h3>
            <div className="flex items-center gap-3">
              {calls.length > 0 && (
                <span className="text-sm text-gray-500">{calls.length} total calls</span>
              )}
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => loadCampaignCalls(true)}
                disabled={isLoadingCalls}
                className="h-8 px-3"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${isLoadingCalls ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
          </div>
          
          {error && (
            <Alert className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {error}
              </AlertDescription>
            </Alert>
          )}
          
          {isLoadingCalls ? (
            <div className="flex flex-col items-center justify-center h-48">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600 mb-4"></div>
              <p className="text-sm text-gray-600 font-medium">
                {loadingProgress || 'Loading campaign calls...'}
              </p>
              <p className="text-xs text-gray-500 mt-2">
                This may take a moment for campaigns with many calls
              </p>
            </div>
          ) : (
            <div className="border rounded-xl overflow-hidden shadow-sm">
              <Table>
                <TableHeader>
                  <TableRow className="bg-gray-50/50">
                    <TableHead className="w-12">
                      <Checkbox
                        checked={selectedCalls.size === calls.length && calls.length > 0}
                        onCheckedChange={handleSelectAll}
                        aria-label="Select all calls"
                      />
                    </TableHead>
                    <TableHead className="font-semibold">Call ID</TableHead>
                    <TableHead className="font-semibold">Ended Reason</TableHead>
                    <TableHead className="font-semibold">Customer Phone</TableHead>
                    <TableHead className="font-semibold">Success Evaluation</TableHead>
                    <TableHead className="font-semibold">Duration</TableHead>
                    <TableHead className="font-semibold">Start Time</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {calls.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-12">
                        <div className="flex flex-col items-center gap-3">
                          <div className="p-3 bg-gray-100 rounded-full">
                            <Phone className="h-6 w-6 text-gray-400" />
                          </div>
                          <div>
                            <p className="text-gray-500 font-medium">No calls found</p>
                            <p className="text-sm text-gray-400">This campaign hasn't made any calls yet</p>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : (
                    calls.map((call, index) => (
                      <TableRow key={call.id} className="hover:bg-gray-50/50 transition-colors">
                        <TableCell>
                          <Checkbox
                            checked={selectedCalls.has(call.id)}
                            onCheckedChange={(checked) => handleSelectCall(call.id, checked as boolean)}
                            aria-label={`Select call ${call.id}`}
                          />
                        </TableCell>
                        <TableCell className="font-mono text-sm text-gray-600">
                          {call.id.substring(0, 8)}...
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-gray-700">
                            {call.endedReason || 'In progress'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-gray-700">
                            {call.customer?.name || call.customer?.number || '-'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-gray-700">
                            {call.endedReason && !call.endedReason.includes('no-answer') && !call.endedReason.includes('busy') ? 'Success' : '-'}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-gray-700">
                            {formatDuration(call.startedAt, call.endedAt)}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-gray-600">
                            {call.startedAt ? formatDate(call.startedAt) : '-'}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default CampaignDetailPanel; 