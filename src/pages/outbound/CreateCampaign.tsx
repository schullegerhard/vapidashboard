import React, { useState, useEffect } from 'react';
import { PhoneOutgoing, Upload, Calendar, Info, CheckCircle2, AlertCircle, Loader2, ArrowLeft, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/components/ui/use-toast';
import { VapiService } from '@/services/vapiService';
import { VapiPhoneNumber, VapiAssistant, VapiCsvFile, VapiCreateCampaignRequest } from '@/types/vapi';
import PhoneNumberDetailPanel from './PhoneNumberDetailPanel';

interface CreateCampaignProps {
  onBack: () => void;
  onCampaignCreated: () => void;
}

const CreateCampaign: React.FC<CreateCampaignProps> = ({ onBack, onCampaignCreated }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [phoneNumbers, setPhoneNumbers] = useState<VapiPhoneNumber[]>([]);
  const [assistants, setAssistants] = useState<VapiAssistant[]>([]);
  const [uploadedFile, setUploadedFile] = useState<VapiCsvFile | null>(null);
  const [fileUploading, setFileUploading] = useState(false);
  const [isPhoneNumberPanelOpen, setIsPhoneNumberPanelOpen] = useState(false);
  const { toast } = useToast();

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    type: 'manual' as 'manual' | 'live' | 'scheduled',
    phoneNumberId: '',
    assistantId: '',
    csvFileId: '',
    sendTiming: 'now' as 'now' | 'schedule',
    scheduledAt: '',
    maxConcurrentCalls: 1,
    retryAttempts: 3,
    callTimeoutSeconds: 300,
    enableVoicemail: false,
    voicemailMessage: ''
  });

  // Load data on component mount
  useEffect(() => {
    loadInitialData();
  }, []);

  const loadInitialData = async () => {
    try {
      setIsLoading(true);
      const [phoneNumbersData, assistantsData] = await Promise.all([
        VapiService.getPhoneNumbers(),
        VapiService.getAssistants()
      ]);
      setPhoneNumbers(phoneNumbersData);
      setAssistants(assistantsData);
    } catch (error) {
      console.error('Error loading initial data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load phone numbers and assistants',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.name.toLowerCase().endsWith('.csv')) {
      toast({
        title: 'Invalid File',
        description: 'Please upload a CSV file',
        variant: 'destructive'
      });
      return;
    }

    // Validate file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: 'File Too Large',
        description: 'Please upload a file smaller than 5MB',
        variant: 'destructive'
      });
      return;
    }

    try {
      setFileUploading(true);
      const uploadedFile = await VapiService.uploadFile(file);
      
      // Convert VapiFile to VapiCsvFile format for compatibility
      const csvFile: VapiCsvFile = {
        id: uploadedFile.id,
        name: uploadedFile.name || uploadedFile.originalName || 'Unknown',
        size: uploadedFile.bytes || 0,
        uploadedAt: uploadedFile.createdAt,
        processedAt: uploadedFile.updatedAt,
        totalRows: 0,
        validRows: 0,
        invalidRows: 0,
        status: uploadedFile.status === 'done' ? 'completed' : 
                uploadedFile.status === 'failed' ? 'failed' : 'processing',
        errorMessage: undefined,
        url: uploadedFile.url || undefined
      };
      
      setUploadedFile(csvFile);
      setFormData(prev => ({ ...prev, csvFileId: uploadedFile.id }));
      toast({
        title: 'File Uploaded',
        description: 'Your CSV file has been uploaded successfully',
      });
    } catch (error) {
      console.error('Error uploading file:', error);
      toast({
        title: 'Upload Failed',
        description: 'Failed to upload the CSV file. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setFileUploading(false);
    }
  };

  const handleLaunchCampaign = async () => {
    // Validate form
    if (!formData.name) {
      toast({
        title: 'Validation Error',
        description: 'Please enter a campaign name',
        variant: 'destructive'
      });
      return;
    }

    if (!formData.phoneNumberId) {
      toast({
        title: 'Validation Error',
        description: 'Please select a phone number',
        variant: 'destructive'
      });
      return;
    }

    if (!formData.assistantId) {
      toast({
        title: 'Validation Error',
        description: 'Please select an assistant',
        variant: 'destructive'
      });
      return;
    }

    if (formData.sendTiming === 'schedule' && !formData.scheduledAt) {
      toast({
        title: 'Validation Error',
        description: 'Please select a scheduled time',
        variant: 'destructive'
      });
      return;
    }

    try {
      setIsLoading(true);
      
      const campaignData: VapiCreateCampaignRequest = {
        name: formData.name,
        type: formData.type,
        phoneNumberId: formData.phoneNumberId,
        assistantId: formData.assistantId,
        csvFileId: formData.csvFileId,
        scheduledAt: formData.sendTiming === 'schedule' ? formData.scheduledAt : undefined,
        settings: {
          maxConcurrentCalls: formData.maxConcurrentCalls,
          retryAttempts: formData.retryAttempts,
          callTimeoutSeconds: formData.callTimeoutSeconds,
          enableVoicemail: formData.enableVoicemail,
          voicemailMessage: formData.voicemailMessage || undefined
        }
      };

      const campaign = await VapiService.createCampaign(campaignData);
      
      toast({
        title: 'Campaign Created',
        description: `Campaign "${campaign.name}" has been created successfully`,
      });

      // Reset form
      setFormData({
        name: '',
        type: 'manual',
        phoneNumberId: '',
        assistantId: '',
        csvFileId: '',
        sendTiming: 'now',
        scheduledAt: '',
        maxConcurrentCalls: 1,
        retryAttempts: 3,
        callTimeoutSeconds: 300,
        enableVoicemail: false,
        voicemailMessage: ''
      });
      setUploadedFile(null);
      
      // Notify parent component
      onCampaignCreated();
      
    } catch (error) {
      console.error('Error creating campaign:', error);
      toast({
        title: 'Creation Failed',
        description: 'Failed to create the campaign. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="flex-1 space-y-6 p-4 md:p-8 pt-6">
      <div className="space-y-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={onBack}
          className="flex items-center gap-2 hover:bg-gray-100 w-fit"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <div>
          <h1 className="text-2xl font-bold">Create Campaign</h1>
          <p className="text-sm text-muted-foreground">
            Set up an outbound calling campaign
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Left Column */}
        <div className="space-y-6">
          {/* Campaign Name */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Campaign Name</CardTitle>
            </CardHeader>
            <CardContent>
              <Input
                placeholder="Campaign Name"
                value={formData.name}
                onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                className="w-full"
              />
            </CardContent>
          </Card>

          {/* Campaign Type */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Campaign Type</CardTitle>
            </CardHeader>
            <CardContent>
              <RadioGroup
                value={formData.type}
                onValueChange={(value: 'manual' | 'live' | 'scheduled') => 
                  setFormData(prev => ({ ...prev, type: value }))
                }
              >
                <div className="flex items-center space-x-2 p-3 border rounded-lg">
                  <RadioGroupItem value="manual" id="manual" />
                  <div className="flex-1">
                    <Label htmlFor="manual" className="font-medium">Manual</Label>
                    <p className="text-sm text-muted-foreground">
                      Start campaign now or schedule for later
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-2 p-3 border rounded-lg opacity-50">
                  <RadioGroupItem value="live" id="live" disabled />
                  <div className="flex-1">
                    <Label htmlFor="live" className="font-medium">Live</Label>
                    <p className="text-sm text-muted-foreground">
                      Triggered via webhooks from your website or forms
                    </p>
                  </div>
                  <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                    Coming soon
                  </span>
                </div>
              </RadioGroup>
            </CardContent>
          </Card>

          {/* Phone Number */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                Phone Number
                <Info className="h-4 w-4 text-muted-foreground" />
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Select
                  value={formData.phoneNumberId}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, phoneNumberId: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {phoneNumbers.map((phone) => (
                      <SelectItem key={phone.id} value={phone.id}>
                        {phone.number} {phone.name && `(${phone.name})`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsPhoneNumberPanelOpen(true)}
                  className="h-10 px-3 text-blue-600 border-blue-200 hover:bg-blue-50"
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
              
              {phoneNumbers.length === 0 && (
                <Alert className="mt-3">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    No phone numbers available. Please add a phone number first.
                  </AlertDescription>
                </Alert>
              )}
              
              <div className="mt-3 p-3 bg-blue-50 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Best Practices</strong>
                </p>
                <p className="text-sm text-blue-700">
                  Learn how to avoid spam flagging and optimize your calling strategy for better success rates.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Upload CSV */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                Upload CSV
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    // Create a sample CSV download
                    const csvContent = "name,phoneNumber,email\nJohn Doe,+1234567890,john@example.com\nJane Smith,+0987654321,jane@example.com";
                    const blob = new Blob([csvContent], { type: 'text/csv' });
                    const url = window.URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = 'template.csv';
                    a.click();
                    window.URL.revokeObjectURL(url);
                  }}
                >
                  Download template
                </Button>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                <Upload className="mx-auto h-12 w-12 text-gray-400 mb-4" />
                <p className="text-sm text-gray-600 mb-2">
                  Drag and drop a CSV file here or click to select file locally
                </p>
                <p className="text-xs text-gray-500 mb-4">
                  Maximum file size: 5MB
                </p>
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="csv-upload"
                />
                <Label
                  htmlFor="csv-upload"
                  className="cursor-pointer bg-white border border-gray-300 rounded-md px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  {fileUploading ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Uploading...
                    </span>
                  ) : (
                    'Select File'
                  )}
                </Label>
              </div>
              
              {uploadedFile && (
                <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                    <span className="text-sm font-medium text-green-800">
                      {uploadedFile.name}
                    </span>
                  </div>
                  <p className="text-xs text-green-700 mt-1">
                    {formatFileSize(uploadedFile.size)} • {uploadedFile.totalRows || 0} contacts
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column */}
        <div className="space-y-6">
          {/* Assistant */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Assistant</CardTitle>
            </CardHeader>
            <CardContent>
              <Select
                value={formData.assistantId}
                onValueChange={(value) => setFormData(prev => ({ ...prev, assistantId: value }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {assistants.map((assistant) => (
                    <SelectItem key={assistant.id} value={assistant.id}>
                      {assistant.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              
              {assistants.length === 0 && (
                <Alert className="mt-3">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    No assistants available. Please create an assistant first.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Choose when to send */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Choose when to send</CardTitle>
            </CardHeader>
            <CardContent>
              <RadioGroup
                value={formData.sendTiming}
                onValueChange={(value: 'now' | 'schedule') => 
                  setFormData(prev => ({ ...prev, sendTiming: value }))
                }
              >
                <div className="flex items-center space-x-2 p-3 border rounded-lg">
                  <RadioGroupItem value="now" id="now" />
                  <Label htmlFor="now" className="font-medium">Send Now</Label>
                </div>
                <div className="flex items-center space-x-2 p-3 border rounded-lg">
                  <RadioGroupItem value="schedule" id="schedule" />
                  <Label htmlFor="schedule" className="font-medium">Schedule for later</Label>
                </div>
              </RadioGroup>
              
              {formData.sendTiming === 'schedule' && (
                <div className="mt-4">
                  <Input
                    type="datetime-local"
                    value={formData.scheduledAt}
                    onChange={(e) => setFormData(prev => ({ ...prev, scheduledAt: e.target.value }))}
                    className="w-full"
                  />
                </div>
              )}
            </CardContent>
          </Card>

          {/* Advanced Settings */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Advanced Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="maxConcurrentCalls">Max Concurrent Calls</Label>
                <Select
                  value={formData.maxConcurrentCalls.toString()}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, maxConcurrentCalls: parseInt(value) }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4, 5, 10, 15, 20].map(num => (
                      <SelectItem key={num} value={num.toString()}>
                        {num}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="retryAttempts">Retry Attempts</Label>
                <Select
                  value={formData.retryAttempts.toString()}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, retryAttempts: parseInt(value) }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {[0, 1, 2, 3, 4, 5].map(num => (
                      <SelectItem key={num} value={num.toString()}>
                        {num}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="callTimeout">Call Timeout (seconds)</Label>
                <Input
                  id="callTimeout"
                  type="number"
                  value={formData.callTimeoutSeconds}
                  onChange={(e) => setFormData(prev => ({ ...prev, callTimeoutSeconds: parseInt(e.target.value) || 300 }))}
                  min="30"
                  max="1800"
                />
              </div>

              <div className="flex items-center space-x-2">
                <input
                  type="checkbox"
                  id="enableVoicemail"
                  checked={formData.enableVoicemail}
                  onChange={(e) => setFormData(prev => ({ ...prev, enableVoicemail: e.target.checked }))}
                />
                <Label htmlFor="enableVoicemail">Enable Voicemail</Label>
              </div>

              {formData.enableVoicemail && (
                <div>
                  <Label htmlFor="voicemailMessage">Voicemail Message</Label>
                  <Textarea
                    id="voicemailMessage"
                    placeholder="Enter the message to leave on voicemail..."
                    value={formData.voicemailMessage}
                    onChange={(e) => setFormData(prev => ({ ...prev, voicemailMessage: e.target.value }))}
                    rows={3}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Launch Campaign Button */}
      <Card>
        <CardContent className="pt-6">
          <Button
            onClick={handleLaunchCampaign}
            disabled={isLoading}
            className="w-full h-12 text-lg font-medium bg-teal-600 hover:bg-teal-700"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <Loader2 className="h-5 w-5 animate-spin" />
                Creating Campaign...
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <PhoneOutgoing className="h-5 w-5" />
                Launch campaign
              </span>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Phone Number Detail Panel */}
      <PhoneNumberDetailPanel
        open={isPhoneNumberPanelOpen}
        onClose={() => setIsPhoneNumberPanelOpen(false)}
        phoneNumber={null}
        onPhoneNumberUpdate={(phoneNumber) => {
          // Add the new phone number to the list
          setPhoneNumbers(prev => [...prev, phoneNumber]);
          // Select the new phone number
          setFormData(prev => ({ ...prev, phoneNumberId: phoneNumber.id }));
          setIsPhoneNumberPanelOpen(false);
          toast({
            title: 'Phone Number Created',
            description: 'New phone number has been created and selected',
          });
        }}
        onPhoneNumberDelete={(phoneNumberId) => {
          // Remove from list if it was deleted
          setPhoneNumbers(prev => prev.filter(phone => phone.id !== phoneNumberId));
          // Clear selection if the deleted phone number was selected
          if (formData.phoneNumberId === phoneNumberId) {
            setFormData(prev => ({ ...prev, phoneNumberId: '' }));
          }
        }}
      />
    </div>
  );
};

export default CreateCampaign; 