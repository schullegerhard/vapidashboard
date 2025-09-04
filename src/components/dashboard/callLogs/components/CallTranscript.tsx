import React from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { Download, MessageSquare, User, Bot } from 'lucide-react';
import { VapiCall, VapiMessage } from '@/types/vapi';
import { formatDuration } from './utils';

interface CallTranscriptProps {
  call: VapiCall;
  onDownload: () => void;
  isLight?: boolean;
}

const CallTranscript: React.FC<CallTranscriptProps> = ({ call, onDownload, isLight = false }) => {
  return (
    <div className={`${isLight ? 'bg-gray-100' : 'bg-gray-800'} rounded-lg p-4`}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 bg-teal-400 rounded-full"></div>
          <span className="text-sm font-medium text-teal-400">Transcript</span>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onDownload}
          className={`${isLight ? 'text-gray-600 hover:text-gray-900' : 'text-gray-400 hover:text-white'}`}
          disabled={!call.transcript}
        >
          <Download className="h-4 w-4 mr-1" />
          <span className="text-sm">Download</span>
        </Button>
      </div>
      
      <ScrollArea className="h-96">
        {call.transcript ? (
          <div className="space-y-4">
            <pre className={`whitespace-pre-wrap text-sm ${isLight ? 'text-gray-700' : 'text-gray-300'} font-sans leading-relaxed`}>
              {call.transcript}
            </pre>
          </div>
        ) : call.messages && call.messages.length > 0 ? (
          <div className="space-y-4">
            {call.messages.map((message: VapiMessage, index: number) => (
              <div key={index} className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${message.role === 'user' ? 'bg-blue-400' : 'bg-teal-400'}`}></div>
                  <span className={`text-sm font-medium ${message.role === 'user' ? 'text-blue-400' : 'text-teal-400'}`}>
                    {message.role === 'user' ? 'User' : 'AI'}
                  </span>
                  <span className="text-xs text-gray-500">
                    {formatDuration(message.secondsFromStart)}
                  </span>
                </div>
                <div className={`ml-4 text-sm ${isLight ? 'text-gray-700' : 'text-gray-300'}`}>
                  {message.message}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <MessageSquare className={`h-12 w-12 mx-auto ${isLight ? 'text-gray-400' : 'text-gray-600'} mb-4`} />
            <p className="text-gray-500">No transcript available</p>
          </div>
        )}
      </ScrollArea>
    </div>
  );
};

export default CallTranscript; 