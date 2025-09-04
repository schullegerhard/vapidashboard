import React, { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { 
  Search, 
  MoreHorizontal, 
  Eye, 
  Copy, 
  Edit, 
  Trash2, 
  Phone, 
  RefreshCw,
  ArrowUpDown,
  Filter
} from 'lucide-react';
import { VapiPhoneNumber } from '@/types/vapi';
import { usePhoneNumbers } from '@/hooks/usePhoneNumbers';
import { useToast } from '@/components/ui/use-toast';
import CreatePhoneNumber from './CreatePhoneNumber';
import PhoneNumberDetailPanel from './PhoneNumberDetailPanel';

const PhoneNumbersList: React.FC = () => {
  const [selectedPhoneNumber, setSelectedPhoneNumber] = useState<VapiPhoneNumber | null>(null);
  const [isDetailPanelOpen, setIsDetailPanelOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<keyof VapiPhoneNumber>('createdAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  
  const { data: phoneNumbers = [], isLoading, refetch } = usePhoneNumbers();
  const { toast } = useToast();

  const filteredAndSortedPhoneNumbers = useMemo(() => {
    let filtered = phoneNumbers.filter(phoneNumber => {
      const searchLower = searchTerm.toLowerCase();
      return (
        phoneNumber.number.toLowerCase().includes(searchLower) ||
        phoneNumber.name?.toLowerCase().includes(searchLower) ||
        phoneNumber.provider.toLowerCase().includes(searchLower) ||
        phoneNumber.id.toLowerCase().includes(searchLower)
      );
    });

    return filtered.sort((a, b) => {
      const aValue = a[sortField];
      const bValue = b[sortField];
      
      if (aValue === undefined || aValue === null) return 1;
      if (bValue === undefined || bValue === null) return -1;
      
      let comparison = 0;
      if (typeof aValue === 'string' && typeof bValue === 'string') {
        comparison = aValue.localeCompare(bValue);
      } else if (typeof aValue === 'number' && typeof bValue === 'number') {
        comparison = aValue - bValue;
      } else if (typeof aValue === 'boolean' && typeof bValue === 'boolean') {
        comparison = aValue === bValue ? 0 : aValue ? 1 : -1;
      } else {
        comparison = String(aValue).localeCompare(String(bValue));
      }
      
      return sortDirection === 'asc' ? comparison : -comparison;
    });
  }, [phoneNumbers, searchTerm, sortField, sortDirection]);

  const handleSort = (field: keyof VapiPhoneNumber) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleViewDetails = (phoneNumber: VapiPhoneNumber) => {
    setSelectedPhoneNumber(phoneNumber);
    setIsDetailPanelOpen(true);
  };

  const handleCopyNumber = (phoneNumber: VapiPhoneNumber) => {
    navigator.clipboard.writeText(phoneNumber.number);
    toast({
      title: 'Copied',
      description: 'Phone number copied to clipboard',
    });
  };

  const handleCopyId = (phoneNumber: VapiPhoneNumber) => {
    navigator.clipboard.writeText(phoneNumber.id);
    toast({
      title: 'Copied',
      description: 'Phone number ID copied to clipboard',
    });
  };

  const handlePhoneNumberUpdate = (updatedPhoneNumber: VapiPhoneNumber) => {
    setSelectedPhoneNumber(updatedPhoneNumber);
    refetch();
  };

  const handlePhoneNumberDelete = (phoneNumberId: string) => {
    setSelectedPhoneNumber(null);
    setIsDetailPanelOpen(false);
    refetch();
  };

  const handlePhoneNumberCreated = (newPhoneNumber: VapiPhoneNumber) => {
    refetch();
    toast({
      title: 'Success',
      description: 'Phone number created successfully',
    });
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getProviderBadge = (provider: string) => {
    const providerConfig = {
      vapi: { color: 'bg-purple-100 text-purple-800', label: 'Vapi' },
      twilio: { color: 'bg-red-100 text-red-800', label: 'Twilio' },
      vonage: { color: 'bg-blue-100 text-blue-800', label: 'Vonage' },
      telnyx: { color: 'bg-green-100 text-green-800', label: 'Telnyx' },
    };

    const config = providerConfig[provider as keyof typeof providerConfig] || { color: 'bg-gray-100 text-gray-800', label: provider };
    
    return (
      <Badge className={`${config.color} border-0`}>
        {config.label}
      </Badge>
    );
  };

  const getStatusBadge = (enabled: boolean) => {
    return (
      <Badge className={`${enabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'} border-0`}>
        {enabled ? 'Active' : 'Inactive'}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Phone Numbers</h2>
          <p className="text-muted-foreground">
            Manage your phone numbers for outbound campaigns
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isLoading}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <CreatePhoneNumber onPhoneNumberCreated={handlePhoneNumberCreated} />
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search phone numbers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-gray-400" />
          <span className="text-sm text-gray-600">
            {filteredAndSortedPhoneNumbers.length} of {phoneNumbers.length} phone numbers
          </span>
        </div>
      </div>

      {/* Phone Numbers Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Phone className="h-5 w-5" />
            Phone Numbers
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
              <span className="ml-2 text-gray-600">Loading phone numbers...</span>
            </div>
          ) : filteredAndSortedPhoneNumbers.length === 0 ? (
            <div className="text-center py-8">
              <Phone className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">
                {searchTerm ? 'No matching phone numbers' : 'No phone numbers found'}
              </h3>
              <p className="text-gray-600 mb-4">
                {searchTerm 
                  ? 'Try adjusting your search criteria.'
                  : 'Get started by creating your first phone number.'
                }
              </p>
              {!searchTerm && (
                <CreatePhoneNumber onPhoneNumberCreated={handlePhoneNumberCreated} />
              )}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead 
                    className="cursor-pointer select-none"
                    onClick={() => handleSort('number')}
                  >
                    <div className="flex items-center gap-2">
                      Phone Number
                      <ArrowUpDown className="h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer select-none"
                    onClick={() => handleSort('name')}
                  >
                    <div className="flex items-center gap-2">
                      Name
                      <ArrowUpDown className="h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer select-none"
                    onClick={() => handleSort('provider')}
                  >
                    <div className="flex items-center gap-2">
                      Provider
                      <ArrowUpDown className="h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Capabilities</TableHead>
                  <TableHead>Cost</TableHead>
                  <TableHead 
                    className="cursor-pointer select-none"
                    onClick={() => handleSort('createdAt')}
                  >
                    <div className="flex items-center gap-2">
                      Created
                      <ArrowUpDown className="h-4 w-4" />
                    </div>
                  </TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAndSortedPhoneNumbers.map((phoneNumber) => (
                  <TableRow key={phoneNumber.id} className="hover:bg-gray-50">
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <span className="font-mono">{phoneNumber.number}</span>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCopyNumber(phoneNumber)}
                          className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 hover:opacity-100"
                        >
                          <Copy className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-gray-900">
                        {phoneNumber.name || 'No name'}
                      </span>
                    </TableCell>
                    <TableCell>
                      {getProviderBadge(phoneNumber.provider)}
                    </TableCell>
                    <TableCell>
                      {getStatusBadge(phoneNumber.enabled)}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {phoneNumber.inboundEnabled && (
                          <Badge variant="secondary" className="text-xs">In</Badge>
                        )}
                        {phoneNumber.outboundEnabled && (
                          <Badge variant="secondary" className="text-xs">Out</Badge>
                        )}
                        {phoneNumber.voicemailEnabled && (
                          <Badge variant="secondary" className="text-xs">VM</Badge>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-gray-900">
                        {phoneNumber.cost ? `$${phoneNumber.cost.toFixed(2)}` : 'Free'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="text-gray-600">
                        {formatDate(phoneNumber.createdAt)}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleViewDetails(phoneNumber)}>
                            <Eye className="h-4 w-4 mr-2" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleCopyNumber(phoneNumber)}>
                            <Copy className="h-4 w-4 mr-2" />
                            Copy Number
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleCopyId(phoneNumber)}>
                            <Copy className="h-4 w-4 mr-2" />
                            Copy ID
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleViewDetails(phoneNumber)}>
                            <Edit className="h-4 w-4 mr-2" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem 
                            onClick={() => handleViewDetails(phoneNumber)}
                            className="text-red-600"
                          >
                            <Trash2 className="h-4 w-4 mr-2" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Detail Panel */}
      <PhoneNumberDetailPanel
        open={isDetailPanelOpen}
        onClose={() => setIsDetailPanelOpen(false)}
        phoneNumber={selectedPhoneNumber}
        onPhoneNumberUpdate={handlePhoneNumberUpdate}
        onPhoneNumberDelete={handlePhoneNumberDelete}
      />
    </div>
  );
};

export default PhoneNumbersList; 