import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Play, Phone, Clock, AlertCircle, CheckCircle, Activity, User, Bot, Info } from 'lucide-react';
import { VapiCall } from '@/types/vapi';
import { formatDate, formatDuration, getStatusColor } from './utils';

interface CallLogsProps {
  call: VapiCall;
  callDuration: number;
  isLight?: boolean;
}

const CallLogs: React.FC<CallLogsProps> = ({ call, callDuration, isLight = false }) => {
  // Get the status color for the call
  const statusColorClass = getStatusColor(call.status);
  
  // Calculate time between events
  const getTimeDiff = (start: string, end: string) => {
    const startTime = new Date(start).getTime();
    const endTime = new Date(end).getTime();
    return formatDuration((endTime - startTime) / 1000);
  };
  
  return (
    <div className="space-y-4">
      {/* Call Info Card */}
      <Card className={`${isLight ? 'bg-gray-100 border-gray-200' : 'bg-gray-800 border-gray-700'}`}>
        <CardHeader className="pb-2">
          <CardTitle className={`text-lg flex items-center gap-2 ${isLight ? 'text-gray-900' : 'text-white'}`}>
            <Activity className="h-5 w-5 text-blue-500" />
            Call Information
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className={`text-sm font-medium ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>Status</p>
              <Badge className={statusColorClass}>
                {call.status.charAt(0).toUpperCase() + call.status.slice(1)}
              </Badge>
            </div>
            <div>
              <p className={`text-sm font-medium ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>Type</p>
              <p className={`text-sm ${isLight ? 'text-gray-900' : 'text-white'}`}>
                {call.type || 'Unknown'}
              </p>
            </div>
            <div>
              <p className={`text-sm font-medium ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>Duration</p>
              <p className={`text-sm ${isLight ? 'text-gray-900' : 'text-white'}`}>
                {callDuration > 0 ? formatDuration(callDuration) : 'N/A'}
              </p>
            </div>
            <div>
              <p className={`text-sm font-medium ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>Messages</p>
              <p className={`text-sm ${isLight ? 'text-gray-900' : 'text-white'}`}>
                {call.messages?.length || 0}
              </p>
            </div>
            {call.assistantId && (
              <div className="col-span-2">
                <p className={`text-sm font-medium ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>Assistant ID</p>
                <p className={`text-sm font-mono ${isLight ? 'text-gray-900' : 'text-white'}`}>
                  {call.assistantId}
                </p>
              </div>
            )}
            {call.endedReason && (
              <div className="col-span-2">
                <p className={`text-sm font-medium ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>End Reason</p>
                <Badge variant={call.endedReason.toLowerCase().includes('error') ? 'destructive' : 'outline'}>
                  {call.endedReason}
                </Badge>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
      
      {/* Timeline Card */}
      <Card className={`${isLight ? 'bg-gray-100 border-gray-200' : 'bg-gray-800 border-gray-700'}`}>
        <CardHeader className="pb-2">
          <CardTitle className={`text-lg flex items-center gap-2 ${isLight ? 'text-gray-900' : 'text-white'}`}>
            <Clock className="h-5 w-5 text-green-500" />
            Call Timeline
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="relative pl-8 border-l-2 border-dashed border-gray-300 space-y-6">
            {/* Created Event */}
            <div className="relative">
              <div className={`absolute -left-[29px] p-1.5 rounded-full ${isLight ? 'bg-white' : 'bg-gray-900'} border-2 border-blue-500`}>
                <Calendar className="h-3 w-3 text-blue-500" />
              </div>
              <div className="mb-1">
                <Badge variant="outline" className="text-blue-600">Created</Badge>
                <span className={`text-xs ml-2 ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>
                  {new Date(call.createdAt).toLocaleTimeString()}
                </span>
              </div>
              <p className={`text-sm ${isLight ? 'text-gray-700' : 'text-gray-300'}`}>
                Call was created on {formatDate(call.createdAt)}
              </p>
              {call.startedAt && (
                <p className={`text-xs mt-1 ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>
                  Waited {getTimeDiff(call.createdAt, call.startedAt)} before starting
                </p>
              )}
            </div>

            {/* Started Event */}
            {call.startedAt && (
              <div className="relative">
                <div className={`absolute -left-[29px] p-1.5 rounded-full ${isLight ? 'bg-white' : 'bg-gray-900'} border-2 border-green-500`}>
                  <Play className="h-3 w-3 text-green-500" />
                </div>
                <div className="mb-1">
                  <Badge variant="outline" className="text-green-600">Started</Badge>
                  <span className={`text-xs ml-2 ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>
                    {new Date(call.startedAt).toLocaleTimeString()}
                  </span>
                </div>
                <p className={`text-sm ${isLight ? 'text-gray-700' : 'text-gray-300'}`}>
                  Call started at {formatDate(call.startedAt)}
                </p>
                {call.messages && call.messages.length > 0 && (
                  <p className={`text-xs mt-1 ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>
                    First message at {formatDuration(call.messages[0].secondsFromStart || 0)} into the call
                  </p>
                )}
              </div>
            )}

            {/* Messages Summary (if available) */}
            {call.messages && call.messages.length > 0 && (
              <div className="relative">
                <div className={`absolute -left-[29px] p-1.5 rounded-full ${isLight ? 'bg-white' : 'bg-gray-900'} border-2 border-purple-500`}>
                  <Info className="h-3 w-3 text-purple-500" />
                </div>
                <div className="mb-1">
                  <Badge variant="outline" className="text-purple-600">Conversation</Badge>
                </div>
                <div className="flex items-center gap-4 mb-2">
                  <div className="flex items-center gap-1">
                    <User className="h-3 w-3 text-blue-500" />
                    <span className={`text-sm ${isLight ? 'text-gray-700' : 'text-gray-300'}`}>
                      {call.messages.filter(m => m.role === 'user').length} user messages
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Bot className="h-3 w-3 text-green-500" />
                    <span className={`text-sm ${isLight ? 'text-gray-700' : 'text-gray-300'}`}>
                      {call.messages.filter(m => m.role === 'assistant').length} assistant messages
                    </span>
                  </div>
                </div>
                {call.messages.length > 1 && (
                  <p className={`text-xs ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>
                    Last message at {formatDuration(call.messages[call.messages.length - 1].secondsFromStart || 0)} into the call
                  </p>
                )}
              </div>
            )}

            {/* Ended Event */}
            {call.endedAt && (
              <div className="relative">
                <div className={`absolute -left-[29px] p-1.5 rounded-full ${isLight ? 'bg-white' : 'bg-gray-900'} border-2 ${call.endedReason?.toLowerCase().includes('error') ? 'border-red-500' : 'border-orange-500'}`}>
                  {call.endedReason?.toLowerCase().includes('error') ? (
                    <AlertCircle className="h-3 w-3 text-red-500" />
                  ) : (
                    <Phone className="h-3 w-3 text-orange-500" />
                  )}
                </div>
                <div className="mb-1">
                  <Badge variant="outline" className={call.endedReason?.toLowerCase().includes('error') ? 'text-red-600' : 'text-orange-600'}>
                    Ended
                  </Badge>
                  <span className={`text-xs ml-2 ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>
                    {new Date(call.endedAt).toLocaleTimeString()}
                  </span>
                </div>
                <p className={`text-sm ${isLight ? 'text-gray-700' : 'text-gray-300'}`}>
                  Call ended at {formatDate(call.endedAt)}
                  {call.endedReason && ` - ${call.endedReason}`}
                </p>
                {callDuration > 0 && (
                  <p className={`text-xs mt-1 ${isLight ? 'text-gray-500' : 'text-gray-400'}`}>
                    Total duration: {formatDuration(callDuration)}
                  </p>
                )}
              </div>
            )}

            {/* Completed Event (if status is ended) */}
            {call.status === 'ended' && (
              <div className="relative">
                <div className={`absolute -left-[29px] p-1.5 rounded-full ${isLight ? 'bg-white' : 'bg-gray-900'} border-2 border-green-500`}>
                  <CheckCircle className="h-3 w-3 text-green-500" />
                </div>
                <div className="mb-1">
                  <Badge variant="outline" className="text-green-600">Completed</Badge>
                </div>
                <p className={`text-sm ${isLight ? 'text-gray-700' : 'text-gray-300'}`}>
                  Call processing completed
                  {call.cost ? ` with a total cost of $${call.cost.toFixed(4)}` : ''}
                </p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default CallLogs;