import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Plus, Phone, Globe, Building, Settings, Server, Wifi } from 'lucide-react';
import { 
  VapiCreatePhoneNumberRequest,
  VapiCreateFreePhoneNumberRequest,
  VapiCreateFreeSipPhoneNumberRequest,
  VapiCreateTwilioPhoneNumberRequest,
  VapiCreateVonagePhoneNumberRequest,
  VapiCreateTelnyxPhoneNumberRequest,
  VapiCreateBYOSipPhoneNumberRequest
} from '@/types/vapi';
import { useCreatePhoneNumber } from '@/hooks/usePhoneNumbers';
import { useToast } from '@/components/ui/use-toast';

interface CreatePhoneNumberProps {
  onPhoneNumberCreated?: (phoneNumber: any) => void;
}

const CreatePhoneNumber: React.FC<CreatePhoneNumberProps> = ({ onPhoneNumberCreated }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('free-vapi');
  const [isLoading, setIsLoading] = useState(false);
  const createPhoneNumber = useCreatePhoneNumber();
  const { toast } = useToast();

  // Form states for different providers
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

  const resetForms = () => {
    setVapiForm({ type: 'free-vapi-number', areaCode: '', name: '' });
    setSipForm({ type: 'free-vapi-sip', sipIdentifier: '', label: '', username: '', password: '' });
    setTwilioForm({ provider: 'twilio', number: '', twilioAccountSid: '', twilioAuthToken: '', twilioPhoneNumberSid: '', name: '' });
    setVonageForm({ type: 'vonage', number: '', apiKey: '', apiSecret: '', label: '' });
    setTelnyxForm({ type: 'telnyx', number: '', apiKey: '', label: '' });
    setByoSipForm({ type: 'byo-sip', number: '', sipTrunkCredential: '', label: '', allowNonE164: false });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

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
      
      if (onPhoneNumberCreated) {
        onPhoneNumberCreated(newPhoneNumber);
      }

      resetForms();
      setIsOpen(false);
    } catch (error) {
      // Error handling is done in the hook
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    resetForms();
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
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Create Phone Number
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create New Phone Number</DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3 md:grid-cols-6">
            {tabConfig.map((tab) => (
              <TabsTrigger key={tab.id} value={tab.id} className="flex items-center gap-1">
                <tab.icon className="h-3 w-3" />
                <span className="hidden sm:inline">{tab.label}</span>
              </TabsTrigger>
            ))}
          </TabsList>

          <form onSubmit={handleSubmit} className="space-y-4">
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
                  <Label htmlFor="twilio-account-sid">Account SID *</Label>
                  <Input
                    id="twilio-account-sid"
                    placeholder="Twilio Account SID"
                    value={twilioForm.twilioAccountSid}
                    onChange={(e) => setTwilioForm({ ...twilioForm, twilioAccountSid: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="twilio-auth-token">Auth Token *</Label>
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

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={handleClose}>
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? 'Creating...' : 'Create Phone Number'}
              </Button>
            </div>
          </form>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
};

export default CreatePhoneNumber; 