import React, { useState } from 'react';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Tabs, TabsContent } from '@/components/ui/tabs';
import { useVapiCall } from '@/services/useVapiData';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  AudioPlayer,
  CallHeader,
  CallTranscript,
  CallLogs,
  CallAnalysis,
  CallMessages,
  CallCost,
  TabNavigation,
  getCallDuration
} from './components';

interface CallDetailsPanelProps {
  callId: string | null;
  onClose: () => void;
  open: boolean;
}

const CallDetailsPanel: React.FC<CallDetailsPanelProps> = ({ callId, onClose, open }) => {
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [activeTab, setActiveTab] = useState("transcripts");
  const { data: call, isLoading, error } = useVapiCall(callId);

  // Early return after all hooks have been called
  if (!callId || !open) return null;

  const handleDownloadTranscript = () => {
    if (!call?.transcript) return;

    // Create a text file with the transcript
    const blob = new Blob([call.transcript], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `call-transcript-${call.id}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const callDuration = call ? getCallDuration(call) : 0;

  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="w-[600px] sm:w-[900px] p-0 sm:max-w-none overflow-hidden flex flex-col bg-white text-gray-900 border-l border-gray-200">
        {error || (!call && !isLoading) ? (
          <>
            {/* Error Header */}
            <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-6 py-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-gray-900">Call Details</h2>
                  <p className="text-sm text-gray-500">
                    {error ? 'Unable to load call information' : 'Call not found'}
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Error Content */}
            <div className="flex-1 flex items-center justify-center p-6">
              <div className="text-center">
                <svg className="h-12 w-12 mx-auto text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                </svg>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {error ? 'Error Loading Call' : 'Call Not Found'}
                </h3>
                <p className="text-gray-500">
                  {error?.message || 'Unable to load call details.'}
                </p>
              </div>
            </div>
          </>
        ) : isLoading ? (
          <>
            {/* Loading Header */}
            <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Skeleton className="w-10 h-10 rounded-lg bg-gray-200" />
                  <div className="space-y-2">
                    <Skeleton className="h-6 w-48 bg-gray-200" />
                    <Skeleton className="h-4 w-32 bg-gray-200" />
                  </div>
                </div>
                <Skeleton className="h-8 w-8 rounded-full bg-gray-200" />
              </div>
            </div>

            {/* Loading Content */}
            <div className="flex-1 overflow-auto">
              <div className="p-6 space-y-6">
                {/* Loading Audio Player */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-6 w-24 bg-gray-200" />
                    <Skeleton className="h-4 w-16 bg-gray-200" />
                  </div>
                  <Skeleton className="h-24 w-full bg-gray-200 rounded-lg" />
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {[...Array(4)].map((_, i) => (
                        <Skeleton key={i} className="w-10 h-10 rounded-full bg-gray-200" />
                      ))}
                    </div>
                    <Skeleton className="w-24 h-8 bg-gray-200 rounded-md" />
                  </div>
                </div>

                {/* Loading Tabs */}
                <Skeleton className="h-10 w-full bg-gray-200 rounded-md" />
                <Skeleton className="h-64 w-full bg-gray-200 rounded-lg" />
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Header */}
            <CallHeader 
              call={call!} 
              onClose={onClose} 
              playbackSpeed={playbackSpeed}
              isLight={true}
            />
            
            <div className="flex-1 overflow-auto">
              <div className="p-6 space-y-6">
                {/* Audio Player */}
                <AudioPlayer 
                  call={call!} 
                  actualDuration={callDuration}
                  isLight={true}
                />

                {/* Tabs Section */}
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                  <TabNavigation defaultValue={activeTab} onValueChange={setActiveTab} />

                  <TabsContent value="transcripts" className="mt-6">
                    <CallTranscript call={call!} onDownload={handleDownloadTranscript} isLight={true} />
                  </TabsContent>

                  <TabsContent value="logs" className="mt-6">
                    <CallLogs call={call!} callDuration={callDuration} isLight={true} />
                  </TabsContent>

                  <TabsContent value="analysis" className="mt-6">
                    <CallAnalysis call={call!} isLight={true} />
                  </TabsContent>

                  <TabsContent value="messages" className="mt-6">
                    <CallMessages call={call!} isLight={true} />
                  </TabsContent>

                  <TabsContent value="cost" className="mt-6">
                    <CallCost call={call!} isLight={true} />
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};

export default CallDetailsPanel; 