import React, { useState, useEffect } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft, Copy, Edit, Save, X, Trash2, Plus, Phone, Globe, Building, Settings, Server, Wifi } from 'lucide-react';
import { 
  VapiPhoneNumber, 
  VapiUpdatePhoneNumberRequest, 
  VapiCreatePhoneNumberRequest,
  VapiCreateFreePhoneNumberRequest,
  VapiCreateFreeSipPhoneNumberRequest,
  VapiCreateTwilioPhoneNumberRequest,
  VapiCreateVonagePhoneNumberRequest,
  VapiCreateTelnyxPhoneNumberRequest,
  VapiCreateBYOSipPhoneNumberRequest
} from '@/types/vapi';
import { useCreatePhoneNumber, useUpdatePhoneNumber, useDeletePhoneNumber } from '@/hooks/usePhoneNumbers';
import { useToast } from '@/components/ui/use-toast';

interface PhoneNumberDetailPanelProps {
  open: boolean;
  onClose: () => void;
  phoneNumber: VapiPhoneNumber | null;
  onPhoneNumberUpdate?: (phoneNumber: VapiPhoneNumber) => void;
  onPhoneNumberDelete?: (phoneNumberId: string) => void;
}

const PhoneNumberDetailPanel: React.FC<PhoneNumberDetailPanelProps> = ({ 
  open, 
  onClose, 
  phoneNumber, 
  onPhoneNumberUpdate,
  onPhoneNumberDelete 
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<VapiUpdatePhoneNumberRequest>({});
  const [isCreating, setIsCreating] = useState(false);
  const [activeTab, setActiveTab] = useState('free-vapi');
  const updatePhoneNumber = useUpdatePhoneNumber();
  const deletePhoneNumber = useDeletePhoneNumber();
  const createPhoneNumber = useCreatePhoneNumber();
  const { toast } = useToast();

  // Creation forms state
  const [vapiForm, setVapiForm] = useState<VapiCreateFreePhoneNumberRequest>({
    type: 'free-vapi-number',
    areaCode: '',
    name: '',
  });

  const [sipForm, setSipForm] = useState<VapiCreateFreeSipPhoneNumberRequest>({
    type: 'free-vapi-sip',
    sipIdentifier: '',
    label: '',
    username: '',
    password: '',
  });

  const [twilioForm, setTwilioForm] = useState<VapiCreateTwilioPhoneNumberRequest>({
    provider: 'twilio',
    number: '',
    twilioAccountSid: '',
    twilioAuthToken: '',
    twilioPhoneNumberSid: '',
    name: '',
  });

  const [vonageForm, setVonageForm] = useState<VapiCreateVonagePhoneNumberRequest>({
    type: 'vonage',
    number: '',
    apiKey: '',
    apiSecret: '',
    label: '',
  });

  const [telnyxForm, setTelnyxForm] = useState<VapiCreateTelnyxPhoneNumberRequest>({
    type: 'telnyx',
    number: '',
    apiKey: '',
    label: '',
  });

  const [byoSipForm, setByoSipForm] = useState<VapiCreateBYOSipPhoneNumberRequest>({
    type: 'byo-sip',
    number: '',
    sipTrunkCredential: '',
    label: '',
    allowNonE164: false,
  });

  useEffect(() => {
    if (phoneNumber) {
      setEditForm({
        name: phoneNumber.name,
        enabled: phoneNumber.enabled,
        inboundEnabled: phoneNumber.inboundEnabled,
        outboundEnabled: phoneNumber.outboundEnabled,
        voicemailEnabled: phoneNumber.voicemailEnabled,
        metadata: phoneNumber.metadata,
      });
      setIsCreating(false);
    } else {
      setIsCreating(true);
    }
  }, [phoneNumber]);

  // Determine if we're in creation mode
  const isCreationMode = !phoneNumber;

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied',
      description: `${label} copied to clipboard`,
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

  const handleSave = async () => {
    try {
      const updatedPhoneNumber = await updatePhoneNumber.mutateAsync({ id: phoneNumber!.id, updates: editForm });
      setIsEditing(false);
      if (onPhoneNumberUpdate) {
        onPhoneNumberUpdate(updatedPhoneNumber);
      }
    } catch (error) {
      // Error handling is done in the hook
    }
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to delete this phone number?')) {
      try {
        await deletePhoneNumber.mutateAsync(phoneNumber!.id);
        if (onPhoneNumberDelete) {
          onPhoneNumberDelete(phoneNumber!.id);
        }
        onClose();
      } catch (error) {
        // Error handling is done in the hook
      }
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    if (phoneNumber) {
      setEditForm({
        name: phoneNumber.name,
        enabled: phoneNumber.enabled,
        inboundEnabled: phoneNumber.inboundEnabled,
        outboundEnabled: phoneNumber.outboundEnabled,
        voicemailEnabled: phoneNumber.voicemailEnabled,
        metadata: phoneNumber.metadata,
      });
    }
  };

  const resetCreationForms = () => {
    setVapiForm({ type: 'free-vapi-number', areaCode: '', name: '' });
    setSipForm({ type: 'free-vapi-sip', sipIdentifier: '', label: '', username: '', password: '' });
    setTwilioForm({ provider: 'twilio', number: '', twilioAccountSid: '', twilioAuthToken: '', twilioPhoneNumberSid: '', name: '' });
    setVonageForm({ type: 'vonage', number: '', apiKey: '', apiSecret: '', label: '' });
    setTelnyxForm({ type: 'telnyx', number: '', apiKey: '', label: '' });
    setByoSipForm({ type: 'byo-sip', number: '', sipTrunkCredential: '', label: '', allowNonE164: false });
  };

  const handleCreatePhoneNumber = async () => {
    try {
      let phoneNumberData: VapiCreatePhoneNumberRequest;

      switch (activeTab) {
        case 'free-vapi':
          phoneNumberData = {
            type: vapiForm.type,
            ...(vapiForm.areaCode && { areaCode: vapiForm.areaCode }),
            ...(vapiForm.name && { name: vapiForm.name })
          };
          break;
        case 'free-sip':
          phoneNumberData = {
            type: sipForm.type,
            sipIdentifier: sipForm.sipIdentifier,
            username: sipForm.username,
            password: sipForm.password,
            ...(sipForm.label && { label: sipForm.label })
          };
          break;
        case 'twilio':
          // Only include twilioPhoneNumberSid if it has a value
          phoneNumberData = {
            provider: twilioForm.provider,
            number: twilioForm.number,
            twilioAccountSid: twilioForm.twilioAccountSid,
            twilioAuthToken: twilioForm.twilioAuthToken,
            ...(twilioForm.name && { name: twilioForm.name }),
            ...(twilioForm.twilioPhoneNumberSid && { twilioPhoneNumberSid: twilioForm.twilioPhoneNumberSid })
          };
          break;
        case 'vonage':
          phoneNumberData = {
            type: vonageForm.type,
            number: vonageForm.number,
            apiKey: vonageForm.apiKey,
            apiSecret: vonageForm.apiSecret,
            ...(vonageForm.label && { label: vonageForm.label })
          };
          break;
        case 'telnyx':
          phoneNumberData = {
            type: telnyxForm.type,
            number: telnyxForm.number,
            apiKey: telnyxForm.apiKey,
            ...(telnyxForm.label && { label: telnyxForm.label })
          };
          break;
        case 'byo-sip':
          phoneNumberData = {
            type: byoSipForm.type,
            number: byoSipForm.number,
            sipTrunkCredential: byoSipForm.sipTrunkCredential,
            ...(byoSipForm.label && { label: byoSipForm.label }),
            ...(byoSipForm.allowNonE164 !== undefined && byoSipForm.allowNonE164 !== false && { allowNonE164: byoSipForm.allowNonE164 })
          };
          break;
        default:
          throw new Error('Invalid provider selected');
      }

      const newPhoneNumber = await createPhoneNumber.mutateAsync(phoneNumberData);
      
      if (onPhoneNumberUpdate) {
        onPhoneNumberUpdate(newPhoneNumber);
      }

      resetCreationForms();
      onClose();
    } catch (error) {
      // Error handling is done in the hook
    }
  };

  const tabConfig = [
    { id: 'free-vapi', label: 'Free Vapi', icon: Phone, color: 'bg-purple-100 text-purple-800' },
    { id: 'free-sip', label: 'Free SIP', icon: Wifi, color: 'bg-blue-100 text-blue-800' },
    { id: 'twilio', label: 'Twilio', icon: Building, color: 'bg-red-100 text-red-800' },
    { id: 'vonage', label: 'Vonage', icon: Globe, color: 'bg-orange-100 text-orange-800' },
    { id: 'telnyx', label: 'Telnyx', icon: Settings, color: 'bg-green-100 text-green-800' },
    { id: 'byo-sip', label: 'BYO SIP', icon: Server, color: 'bg-gray-100 text-gray-800' },
  ];

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent 
        className="w-full p-0 !max-w-none !w-[75vw]" 
        style={{ width: '75vw !important', maxWidth: '75vw !important', minWidth: '75vw' }}
        side="right"
      >
        <SheetHeader className="hidden">
          <SheetTitle>{isCreationMode ? 'Create Phone Number' : 'Phone Number Details'}</SheetTitle>
        </SheetHeader>

        {/* Phone Number Header */}
        <div className="p-6 border-b bg-gradient-to-r from-white to-gray-50/50">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="h-8 w-8"
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <h2 className="text-2xl font-bold text-gray-900">
                {isCreationMode ? 'Create New Phone Number' : (phoneNumber.name || phoneNumber.number)}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              {!isCreationMode && (
                <>
                  {getProviderBadge(phoneNumber.provider)}
                  {getStatusBadge(phoneNumber.enabled)}
                </>
              )}
            </div>
          </div>

          {!isCreationMode && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div className="bg-white rounded-lg p-4 shadow-sm border">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-600">Phone Number</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(phoneNumber.number, 'Phone Number')}
                      className="h-8 w-8 p-0"
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                  </div>
                  <p className="text-lg font-semibold text-gray-900">{phoneNumber.number}</p>
                </div>
                
                <div className="bg-white rounded-lg p-4 shadow-sm border">
                  <span className="text-sm font-medium text-gray-600">Provider</span>
                  <p className="text-lg font-semibold text-gray-900 capitalize">{phoneNumber.provider}</p>
                </div>
                
                <div className="bg-white rounded-lg p-4 shadow-sm border">
                  <span className="text-sm font-medium text-gray-600">Cost</span>
                  <p className="text-lg font-semibold text-gray-900">
                    {phoneNumber.cost ? `$${phoneNumber.cost.toFixed(2)}` : 'Free'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!isEditing ? (
                  <>
                    <Button
                      onClick={() => setIsEditing(true)}
                      className="flex items-center gap-2"
                    >
                      <Edit className="h-4 w-4" />
                      Edit
                    </Button>
                    <Button
                      variant="destructive"
                      onClick={handleDelete}
                      className="flex items-center gap-2"
                    >
                      <Trash2 className="h-4 w-4" />
                      Delete
                    </Button>
                  </>
                ) : (
                  <>
                    <Button
                      onClick={handleSave}
                      disabled={updatePhoneNumber.isPending}
                      className="flex items-center gap-2"
                    >
                      <Save className="h-4 w-4" />
                      Save
                    </Button>
                    <Button
                      variant="outline"
                      onClick={handleCancel}
                      className="flex items-center gap-2"
                    >
                      <X className="h-4 w-4" />
                      Cancel
                    </Button>
                  </>
                )}
              </div>
            </>
          )}
        </div>

        {/* Phone Number Details */}
        <div className="p-6 space-y-6">
          {isCreationMode ? (
            /* Creation Mode */
            <div className="space-y-6">
              <div>
                <h3 className="text-lg font-semibold mb-4">Create New Phone Number</h3>
                <p className="text-sm text-gray-600 mb-6">Choose a provider and configure your phone number</p>
              </div>

              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid w-full grid-cols-3 md:grid-cols-6">
                  {tabConfig.map((tab) => (
                    <TabsTrigger key={tab.id} value={tab.id} className="flex items-center gap-1">
                      <tab.icon className="h-3 w-3" />
                      <span className="hidden sm:inline">{tab.label}</span>
                    </TabsTrigger>
                  ))}
                </TabsList>

                {/* Free Vapi Number */}
                <TabsContent value="free-vapi" className="space-y-4">
                  <div className="flex items-center gap-2 mb-4">
                    <Badge className="bg-purple-100 text-purple-800">Free Vapi Number</Badge>
                    <span className="text-sm text-gray-600">Get a free phone number from Vapi</span>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="vapi-area-code">Area Code (Optional)</Label>
                      <Input
                        id="vapi-area-code"
                        placeholder="e.g., 555"
                        value={vapiForm.areaCode}
                        onChange={(e) => setVapiForm({ ...vapiForm, areaCode: e.target.value })}
                        maxLength={3}
                      />
                    </div>
                    <div>
                      <Label htmlFor="vapi-name">Name (Optional)</Label>
                      <Input
                        id="vapi-name"
                        placeholder="e.g., Main Business Line"
                        value={vapiForm.name}
                        onChange={(e) => setVapiForm({ ...vapiForm, name: e.target.value })}
                      />
                    </div>
                  </div>
                </TabsContent>

                {/* Free SIP */}
                <TabsContent value="free-sip" className="space-y-4">
                  <div className="flex items-center gap-2 mb-4">
                    <Badge className="bg-blue-100 text-blue-800">Free SIP</Badge>
                    <span className="text-sm text-gray-600">Configure a free SIP connection</span>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="sip-identifier">SIP Identifier *</Label>
                      <Input
                        id="sip-identifier"
                        placeholder="e.g., sip:user@domain.com"
                        value={sipForm.sipIdentifier}
                        onChange={(e) => setSipForm({ ...sipForm, sipIdentifier: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="sip-label">Label (Optional)</Label>
                      <Input
                        id="sip-label"
                        placeholder="e.g., Office SIP"
                        value={sipForm.label}
                        onChange={(e) => setSipForm({ ...sipForm, label: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="sip-username">Username *</Label>
                      <Input
                        id="sip-username"
                        placeholder="SIP username"
                        value={sipForm.username}
                        onChange={(e) => setSipForm({ ...sipForm, username: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="sip-password">Password *</Label>
                      <Input
                        id="sip-password"
                        type="password"
                        placeholder="SIP password"
                        value={sipForm.password}
                        onChange={(e) => setSipForm({ ...sipForm, password: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                </TabsContent>

                {/* Twilio */}
                <TabsContent value="twilio" className="space-y-4">
                  <div className="flex items-center gap-2 mb-4">
                    <Badge className="bg-red-100 text-red-800">Twilio</Badge>
                    <span className="text-sm text-gray-600">Import phone number from Twilio</span>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="twilio-number">Phone Number *</Label>
                      <Input
                        id="twilio-number"
                        placeholder="e.g., +1234567890"
                        value={twilioForm.number}
                        onChange={(e) => setTwilioForm({ ...twilioForm, number: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="twilio-name">Name (Optional)</Label>
                      <Input
                        id="twilio-name"
                        placeholder="e.g., Twilio Number"
                        value={twilioForm.name}
                        onChange={(e) => setTwilioForm({ ...twilioForm, name: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="twilio-account-sid">Twilio Account SID *</Label>
                      <Input
                        id="twilio-account-sid"
                        placeholder="Twilio Account SID"
                        value={twilioForm.twilioAccountSid}
                        onChange={(e) => setTwilioForm({ ...twilioForm, twilioAccountSid: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="twilio-auth-token">Twilio Auth Token *</Label>
                      <Input
                        id="twilio-auth-token"
                        type="password"
                        placeholder="Twilio Auth Token"
                        value={twilioForm.twilioAuthToken}
                        onChange={(e) => setTwilioForm({ ...twilioForm, twilioAuthToken: e.target.value })}
                        required
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Label htmlFor="twilio-phone-number-sid">Phone Number SID (Optional)</Label>
                      <Input
                        id="twilio-phone-number-sid"
                        placeholder="Twilio Phone Number SID (e.g., PNXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX)"
                        value={twilioForm.twilioPhoneNumberSid}
                        onChange={(e) => setTwilioForm({ ...twilioForm, twilioPhoneNumberSid: e.target.value })}
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Find this in your Twilio console for the phone number you want to import
                      </p>
                    </div>
                  </div>
                </TabsContent>

                {/* Vonage */}
                <TabsContent value="vonage" className="space-y-4">
                  <div className="flex items-center gap-2 mb-4">
                    <Badge className="bg-orange-100 text-orange-800">Vonage</Badge>
                    <span className="text-sm text-gray-600">Import phone number from Vonage</span>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="vonage-number">Phone Number *</Label>
                      <Input
                        id="vonage-number"
                        placeholder="e.g., +1234567890"
                        value={vonageForm.number}
                        onChange={(e) => setVonageForm({ ...vonageForm, number: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="vonage-label">Label (Optional)</Label>
                      <Input
                        id="vonage-label"
                        placeholder="e.g., Vonage Number"
                        value={vonageForm.label}
                        onChange={(e) => setVonageForm({ ...vonageForm, label: e.target.value })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="vonage-api-key">API Key *</Label>
                      <Input
                        id="vonage-api-key"
                        placeholder="Vonage API Key"
                        value={vonageForm.apiKey}
                        onChange={(e) => setVonageForm({ ...vonageForm, apiKey: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="vonage-api-secret">API Secret *</Label>
                      <Input
                        id="vonage-api-secret"
                        type="password"
                        placeholder="Vonage API Secret"
                        value={vonageForm.apiSecret}
                        onChange={(e) => setVonageForm({ ...vonageForm, apiSecret: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                </TabsContent>

                {/* Telnyx */}
                <TabsContent value="telnyx" className="space-y-4">
                  <div className="flex items-center gap-2 mb-4">
                    <Badge className="bg-green-100 text-green-800">Telnyx</Badge>
                    <span className="text-sm text-gray-600">Import phone number from Telnyx</span>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="telnyx-number">Phone Number *</Label>
                      <Input
                        id="telnyx-number"
                        placeholder="e.g., +1234567890"
                        value={telnyxForm.number}
                        onChange={(e) => setTelnyxForm({ ...telnyxForm, number: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="telnyx-label">Label (Optional)</Label>
                      <Input
                        id="telnyx-label"
                        placeholder="e.g., Telnyx Number"
                        value={telnyxForm.label}
                        onChange={(e) => setTelnyxForm({ ...telnyxForm, label: e.target.value })}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Label htmlFor="telnyx-api-key">API Key *</Label>
                      <Input
                        id="telnyx-api-key"
                        type="password"
                        placeholder="Telnyx API Key"
                        value={telnyxForm.apiKey}
                        onChange={(e) => setTelnyxForm({ ...telnyxForm, apiKey: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                </TabsContent>

                {/* BYO SIP */}
                <TabsContent value="byo-sip" className="space-y-4">
                  <div className="flex items-center gap-2 mb-4">
                    <Badge className="bg-gray-100 text-gray-800">Bring Your Own SIP</Badge>
                    <span className="text-sm text-gray-600">Use your own SIP trunk</span>
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="byo-number">Phone Number *</Label>
                      <Input
                        id="byo-number"
                        placeholder="e.g., +1234567890"
                        value={byoSipForm.number}
                        onChange={(e) => setByoSipForm({ ...byoSipForm, number: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="byo-label">Label (Optional)</Label>
                      <Input
                        id="byo-label"
                        placeholder="e.g., Custom SIP"
                        value={byoSipForm.label}
                        onChange={(e) => setByoSipForm({ ...byoSipForm, label: e.target.value })}
                      />
                    </div>
                    <div className="md:col-span-2">
                      <Label htmlFor="byo-sip-credential">SIP Trunk Credential *</Label>
                      <Input
                        id="byo-sip-credential"
                        type="password"
                        placeholder="SIP trunk credential"
                        value={byoSipForm.sipTrunkCredential}
                        onChange={(e) => setByoSipForm({ ...byoSipForm, sipTrunkCredential: e.target.value })}
                        required
                      />
                    </div>
                    <div className="md:col-span-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <Label htmlFor="byo-allow-non-e164">Allow Non-E164 Format</Label>
                          <p className="text-sm text-gray-500">Enable if your number doesn't follow E164 format</p>
                        </div>
                        <Switch
                          id="byo-allow-non-e164"
                          checked={byoSipForm.allowNonE164}
                          onCheckedChange={(checked) => setByoSipForm({ ...byoSipForm, allowNonE164: checked })}
                        />
                      </div>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>

              <div className="flex justify-end gap-2 pt-4">
                <Button type="button" variant="outline" onClick={onClose}>
                  Cancel
                </Button>
                <Button onClick={handleCreatePhoneNumber} disabled={createPhoneNumber.isPending}>
                  {createPhoneNumber.isPending ? 'Creating...' : 'Create Phone Number'}
                </Button>
              </div>
            </div>
          ) : (
            /* Edit Mode */
            <>
              {/* Basic Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Basic Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="name">Name</Label>
                    {isEditing ? (
                      <Input
                        id="name"
                        value={editForm.name || ''}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        placeholder="Enter phone number name"
                      />
                    ) : (
                      <p className="text-sm text-gray-600">{phoneNumber.name || 'No name set'}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Settings */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Settings</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="enabled">Enabled</Label>
                    {isEditing ? (
                      <Switch
                        id="enabled"
                        checked={editForm.enabled}
                        onCheckedChange={(checked) => setEditForm({ ...editForm, enabled: checked })}
                      />
                    ) : (
                      <Switch checked={phoneNumber.enabled} disabled />
                    )}
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <Label htmlFor="inboundEnabled">Inbound Enabled</Label>
                    {isEditing ? (
                      <Switch
                        id="inboundEnabled"
                        checked={editForm.inboundEnabled}
                        onCheckedChange={(checked) => setEditForm({ ...editForm, inboundEnabled: checked })}
                      />
                    ) : (
                      <Switch checked={phoneNumber.inboundEnabled} disabled />
                    )}
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <Label htmlFor="outboundEnabled">Outbound Enabled</Label>
                    {isEditing ? (
                      <Switch
                        id="outboundEnabled"
                        checked={editForm.outboundEnabled}
                        onCheckedChange={(checked) => setEditForm({ ...editForm, outboundEnabled: checked })}
                      />
                    ) : (
                      <Switch checked={phoneNumber.outboundEnabled} disabled />
                    )}
                  </div>
                  
                  <div className="flex items-center justify-between">
                    <Label htmlFor="voicemailEnabled">Voicemail Enabled</Label>
                    {isEditing ? (
                      <Switch
                        id="voicemailEnabled"
                        checked={editForm.voicemailEnabled}
                        onCheckedChange={(checked) => setEditForm({ ...editForm, voicemailEnabled: checked })}
                      />
                    ) : (
                      <Switch checked={phoneNumber.voicemailEnabled} disabled />
                    )}
                  </div>
                </div>
              </div>

              {/* Capabilities */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Capabilities</h3>
                <div className="flex gap-2">
                  {phoneNumber.inboundEnabled && (
                    <Badge variant="secondary">Inbound</Badge>
                  )}
                  {phoneNumber.outboundEnabled && (
                    <Badge variant="secondary">Outbound</Badge>
                  )}
                  {phoneNumber.voicemailEnabled && (
                    <Badge variant="secondary">Voicemail</Badge>
                  )}
                </div>
              </div>

              {/* System Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">System Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Phone Number ID</Label>
                    <div className="flex items-center gap-2">
                      <p className="text-sm text-gray-600 font-mono">{phoneNumber.id}</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(phoneNumber.id, 'Phone Number ID')}
                        className="h-8 w-8 p-0"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  
                  <div>
                    <Label>Organization ID</Label>
                    <div className="flex items-center gap-2">
                      <p className="text-sm text-gray-600 font-mono">{phoneNumber.orgId}</p>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(phoneNumber.orgId, 'Organization ID')}
                        className="h-8 w-8 p-0"
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  
                  <div>
                    <Label>Created At</Label>
                    <p className="text-sm text-gray-600">{formatDate(phoneNumber.createdAt)}</p>
                  </div>
                  
                  <div>
                    <Label>Updated At</Label>
                    <p className="text-sm text-gray-600">{formatDate(phoneNumber.updatedAt)}</p>
                  </div>
                  
                  {phoneNumber.providerAccountId && (
                    <div>
                      <Label>Provider Account ID</Label>
                      <p className="text-sm text-gray-600 font-mono">{phoneNumber.providerAccountId}</p>
                    </div>
                  )}
                  
                  {phoneNumber.providerApplicationId && (
                    <div>
                      <Label>Provider Application ID</Label>
                      <p className="text-sm text-gray-600 font-mono">{phoneNumber.providerApplicationId}</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Metadata */}
              {phoneNumber.metadata && Object.keys(phoneNumber.metadata).length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Metadata</h3>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <pre className="text-sm text-gray-600 overflow-x-auto">
                      {JSON.stringify(phoneNumber.metadata, null, 2)}
                    </pre>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default PhoneNumberDetailPanel; 