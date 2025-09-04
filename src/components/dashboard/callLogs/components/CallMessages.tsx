import React from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MessageSquare, User, Bot, Clock } from 'lucide-react';
import { VapiCall, VapiMessage } from '@/types/vapi';
import { formatDuration } from './utils';

interface CallMessagesProps {
  call: VapiCall;
  isLight?: boolean;
}

const CallMessages: React.FC<CallMessagesProps> = ({ call, isLight = false }) => {
  // Get messages from call or artifact
  const messages = call.messages || call.artifact?.messages || [];
  const openAIMessages = call.artifact?.messagesOpenAIFormatted || [];

  if (!messages.length && !openAIMessages.length) {
    return (
      <div className={`${isLight ? 'bg-gray-100' : 'bg-gray-800'} rounded-lg p-4`}>
        <div className="text-center py-8">
          <MessageSquare className={`h-12 w-12 mx-auto ${isLight ? 'text-gray-400' : 'text-gray-600'} mb-4`} />
          <h3 className={`text-lg font-medium ${isLight ? 'text-gray-900' : 'text-white'} mb-2`}>No Messages</h3>
          <p className="text-gray-500">No conversation messages are available for this call.</p>
        </div>
      </div>
    );
  }

  const getRoleIcon = (role: string) => {
    switch (role?.toLowerCase()) {
      case 'user':
      case 'human':
        return <User className="h-4 w-4 text-blue-500" />;
      case 'assistant':
      case 'ai':
      case 'bot':
        return <Bot className="h-4 w-4 text-green-500" />;
      default:
        return <MessageSquare className="h-4 w-4 text-gray-500" />;
    }
  };

  const getRoleColor = (role: string) => {
    switch (role?.toLowerCase()) {
      case 'user':
      case 'human':
        return 'text-blue-600';
      case 'assistant':
      case 'ai':
      case 'bot':
        return 'text-green-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <div className="space-y-4">
      {/* Message Statistics */}
      <Card className={`${isLight ? 'bg-gray-100 border-gray-200' : 'bg-gray-800 border-gray-700'}`}>
        <CardHeader>
          <CardTitle className={`text-lg flex items-center gap-2 ${isLight ? 'text-gray-900' : 'text-white'}`}>
            <MessageSquare className="h-5 w-5 text-blue-500" />
            Conversation Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4">
            <div className="text-center">
              <p className={`text-2xl font-bold ${isLight ? 'text-gray-900' : 'text-white'}`}>
                {messages.length}
              </p>
              <p className={`text-sm ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>Total Messages</p>
            </div>
            <div className="text-center">
              <p className={`text-2xl font-bold ${isLight ? 'text-gray-900' : 'text-white'}`}>
                {messages.filter(m => m.role?.toLowerCase() === 'user').length}
              </p>
              <p className={`text-sm ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>User Messages</p>
            </div>
            <div className="text-center">
              <p className={`text-2xl font-bold ${isLight ? 'text-gray-900' : 'text-white'}`}>
                {messages.filter(m => m.role?.toLowerCase() === 'assistant').length}
              </p>
              <p className={`text-sm ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>AI Messages</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Messages List */}
      <Card className={`${isLight ? 'bg-gray-100 border-gray-200' : 'bg-gray-800 border-gray-700'}`}>
        <CardHeader>
          <CardTitle className={`text-lg flex items-center gap-2 ${isLight ? 'text-gray-900' : 'text-white'}`}>
            <Clock className="h-5 w-5 text-orange-500" />
            Message Timeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-96">
            <div className="space-y-4">
              {messages.map((message: VapiMessage, index: number) => (
                <div key={index} className={`p-4 rounded-lg border ${isLight ? 'bg-white border-gray-200' : 'bg-gray-700 border-gray-600'}`}>
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 mt-1">
                      {getRoleIcon(message.role)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <Badge variant="outline" className={getRoleColor(message.role)}>
                          {message.role || 'Unknown'}
                        </Badge>
                        {message.secondsFromStart !== undefined && (
                          <span className={`text-xs ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>
                            {formatDuration(message.secondsFromStart)}
                          </span>
                        )}
                        {message.duration !== undefined && (
                          <span className={`text-xs ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>
                            Duration: {formatDuration(message.duration)}
                          </span>
                        )}
                      </div>
                      <p className={`text-sm leading-relaxed ${isLight ? 'text-gray-800' : 'text-gray-200'}`}>
                        {message.message}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>

      {/* OpenAI Formatted Messages (if available) */}
      {openAIMessages.length > 0 && (
        <Card className={`${isLight ? 'bg-gray-100 border-gray-200' : 'bg-gray-800 border-gray-700'}`}>
          <CardHeader>
            <CardTitle className={`text-lg flex items-center gap-2 ${isLight ? 'text-gray-900' : 'text-white'}`}>
              <Bot className="h-5 w-5 text-purple-500" />
              OpenAI Formatted Messages
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-60">
              <pre className={`text-xs ${isLight ? 'text-gray-700' : 'text-gray-300'} font-mono whitespace-pre-wrap`}>
                {JSON.stringify(openAIMessages, null, 2)}
              </pre>
            </ScrollArea>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default CallMessages; 