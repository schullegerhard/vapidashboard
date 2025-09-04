import React, { useState, useEffect } from 'react';
import { Plus, Search, MoreVertical, Play, Pause, Edit2, Trash2, Eye, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useToast } from '@/components/ui/use-toast';
import { VapiService } from '@/services/vapiService';
import { VapiCampaign } from '@/types/vapi';
import CampaignDetailPanel from './CampaignDetailPanel';

interface CampaignsListProps {
  onCreateCampaign: () => void;
  refreshTrigger?: number;
}

const CampaignsList: React.FC<CampaignsListProps> = ({ onCreateCampaign, refreshTrigger }) => {
  const [campaigns, setCampaigns] = useState<VapiCampaign[]>([]);
  const [filteredCampaigns, setFilteredCampaigns] = useState<VapiCampaign[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<keyof VapiCampaign>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [selectedCampaign, setSelectedCampaign] = useState<VapiCampaign | null>(null);
  const [isDetailPanelOpen, setIsDetailPanelOpen] = useState(false);
  const { toast } = useToast();

  const statusOptions = [
    { value: 'draft', label: 'Draft', color: 'bg-red-100 text-red-800' },
    { value: 'scheduled', label: 'Scheduled', color: 'bg-blue-100 text-blue-800' },
    { value: 'running', label: 'Running', color: 'bg-green-100 text-green-800' },
    { value: 'paused', label: 'Paused', color: 'bg-yellow-100 text-yellow-800' },
    { value: 'completed', label: 'Completed', color: 'bg-green-100 text-green-800' },
    { value: 'cancelled', label: 'Cancelled', color: 'bg-red-100 text-red-800' }
  ];

  useEffect(() => {
    loadCampaigns();
  }, []);

  useEffect(() => {
    filterAndSortCampaigns();
  }, [campaigns, searchTerm, sortBy, sortOrder]);

  useEffect(() => {
    if (refreshTrigger) {
      loadCampaigns();
    }
  }, [refreshTrigger]);

  const loadCampaigns = async () => {
    try {
      setIsLoading(true);
      console.log('Loading campaigns...');
      
      // Clear any existing campaigns first
      setCampaigns([]);
      
      const campaignsData = await VapiService.getCampaigns();
      console.log('Campaigns loaded:', campaignsData);
      
      // Extract results array from paginated response
      const campaignsArray = Array.isArray(campaignsData) ? campaignsData : (campaignsData as any).results || [];
      setCampaigns(campaignsArray);
      
      if (campaignsArray.length === 0) {
        console.log('No campaigns found');
        toast({
          title: 'No campaigns found',
          description: 'Create your first campaign to get started.',
        });
      } else {
        toast({
          title: 'Success',
          description: `Loaded ${campaignsArray.length} campaigns.`,
        });
      }
    } catch (error) {
      console.error('Error loading campaigns:', error);
      toast({
        title: 'Error',
        description: 'Failed to load campaigns. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const filterAndSortCampaigns = () => {
    let filtered = campaigns;

    // Apply search filter
    if (searchTerm) {
      filtered = filtered.filter(campaign =>
        campaign.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        campaign.status.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Apply sorting
    filtered.sort((a, b) => {
      const aValue = a[sortBy];
      const bValue = b[sortBy];

      if (aValue === null || aValue === undefined) return sortOrder === 'asc' ? -1 : 1;
      if (bValue === null || bValue === undefined) return sortOrder === 'asc' ? 1 : -1;

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortOrder === 'asc' 
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      }

      if (typeof aValue === 'number' && typeof bValue === 'number') {
        return sortOrder === 'asc' ? aValue - bValue : bValue - aValue;
      }

      return 0;
    });

    setFilteredCampaigns(filtered);
  };

  const handleSort = (column: keyof VapiCampaign) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      draft: { color: 'bg-red-100 text-red-800', label: 'Cancelled' },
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const calculateVoicemailPercentage = (campaign: VapiCampaign) => {
    if (!campaign.totalContacts || campaign.totalContacts === 0) return '0%';
    // This would need to be calculated based on actual voicemail data
    // For now, returning 0% as placeholder
    return '0%';
  };

  const handleCampaignRowClick = (campaign: VapiCampaign) => {
    setSelectedCampaign(campaign);
    setIsDetailPanelOpen(true);
  };

  const handleCloseCampaignDetail = () => {
    setIsDetailPanelOpen(false);
    setSelectedCampaign(null);
  };

  const handleCampaignAction = async (campaignId: string, action: string) => {
    try {
      switch (action) {
        case 'start':
          await VapiService.updateCampaign(campaignId, { status: 'running' });
          toast({
            title: 'Campaign Started',
            description: 'The campaign has been started successfully',
          });
          break;
        case 'pause':
          await VapiService.updateCampaign(campaignId, { status: 'paused' });
          toast({
            title: 'Campaign Paused',
            description: 'The campaign has been paused',
          });
          break;
        case 'delete':
          await VapiService.deleteCampaign(campaignId);
          toast({
            title: 'Campaign Deleted',
            description: 'The campaign has been deleted',
          });
          // Close detail panel if the deleted campaign was selected
          if (selectedCampaign?.id === campaignId) {
            handleCloseCampaignDetail();
          }
          break;
        case 'view':
          // Handle view action (e.g., navigate to call logs)
          toast({
            title: 'View Call Logs',
            description: 'This feature will be implemented soon',
          });
          break;
        case 'edit':
          // Handle edit action
          toast({
            title: 'Edit Campaign',
            description: 'This feature will be implemented soon',
          });
          break;
        case 'duplicate':
          // Handle duplicate action
          toast({
            title: 'Duplicate Campaign',
            description: 'This feature will be implemented soon',
          });
          break;
        default:
          return;
      }
      
      // Reload campaigns after action
      loadCampaigns();
    } catch (error) {
      console.error(`Error performing ${action} on campaign:`, error);
      toast({
        title: 'Error',
        description: `Failed to ${action} the campaign`,
        variant: 'destructive'
      });
    }
  };

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Outbound</h2>
          <p className="text-muted-foreground">
            Manage your outbound calling campaigns
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button 
            variant="outline" 
            onClick={loadCampaigns}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button onClick={onCreateCampaign} className="bg-teal-600 hover:bg-teal-700">
            <Plus className="h-4 w-4 mr-2" />
            Create Campaign
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="flex items-center space-x-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search campaigns..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      {/* Campaigns Table */}
      <Card>
        <CardHeader>
          <CardTitle>
            Campaigns
            {filteredCampaigns.length !== campaigns.length && (
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                ({filteredCampaigns.length} of {campaigns.length})
              </span>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead 
                    className="cursor-pointer hover:bg-gray-50"
                    onClick={() => handleSort('name')}
                  >
                    <div className="flex items-center space-x-1">
                      <span>Campaign Name</span>
                      {sortBy === 'name' && (
                        <span className="text-xs">
                          {sortOrder === 'asc' ? '↑' : '↓'}
                        </span>
                      )}
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:bg-gray-50"
                    onClick={() => handleSort('status')}
                  >
                    <div className="flex items-center space-x-1">
                      <span>Status</span>
                      {sortBy === 'status' && (
                        <span className="text-xs">
                          {sortOrder === 'asc' ? '↑' : '↓'}
                        </span>
                      )}
                    </div>
                  </TableHead>
                  <TableHead className="text-center">Total Calls</TableHead>
                  <TableHead className="text-center">Completed</TableHead>
                  <TableHead className="text-center">Pick Up</TableHead>
                  <TableHead className="text-center">Voicemail</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCampaigns.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      {searchTerm ? 'No campaigns match your search' : 'No campaigns created yet'}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredCampaigns.map((campaign) => (
                    <TableRow 
                      key={campaign.id} 
                      className="hover:bg-gray-50 cursor-pointer"
                      onClick={() => handleCampaignRowClick(campaign)}
                    >
                      <TableCell>
                        <div>
                          <div className="font-medium">{campaign.name}</div>
                          <div className="text-sm text-muted-foreground">
                            Created on {formatDate(campaign.createdAt)}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(campaign.status)}
                      </TableCell>
                      <TableCell className="text-center">
                        {campaign.totalContacts || 0}
                      </TableCell>
                      <TableCell className="text-center">
                        {campaign.calledContacts || 0}
                      </TableCell>
                      <TableCell className="text-center">
                        {campaign.successfulCalls || 0}
                      </TableCell>
                      <TableCell className="text-center">
                        {calculateVoicemailPercentage(campaign)}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={(e) => {
                              e.stopPropagation();
                              handleCampaignAction(campaign.id, 'view');
                            }}>
                              <Eye className="h-4 w-4 mr-2" />
                              View Details
                            </DropdownMenuItem>
                            {campaign.status === 'draft' || campaign.status === 'paused' ? (
                              <DropdownMenuItem onClick={(e) => {
                                e.stopPropagation();
                                handleCampaignAction(campaign.id, 'start');
                              }}>
                                <Play className="h-4 w-4 mr-2" />
                                Start Campaign
                              </DropdownMenuItem>
                            ) : null}
                            {campaign.status === 'running' ? (
                              <DropdownMenuItem onClick={(e) => {
                                e.stopPropagation();
                                handleCampaignAction(campaign.id, 'pause');
                              }}>
                                <Pause className="h-4 w-4 mr-2" />
                                Pause Campaign
                              </DropdownMenuItem>
                            ) : null}
                            <DropdownMenuItem onClick={(e) => {
                              e.stopPropagation();
                              handleCampaignAction(campaign.id, 'edit');
                            }}>
                              <Edit2 className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={(e) => {
                                e.stopPropagation();
                                handleCampaignAction(campaign.id, 'delete');
                              }}
                              className="text-red-600"
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Campaign Detail Panel */}
      <CampaignDetailPanel
        open={isDetailPanelOpen}
        onClose={handleCloseCampaignDetail}
        campaign={selectedCampaign}
        onCampaignAction={handleCampaignAction}
      />
    </div>
  );
};

export default CampaignsList; 