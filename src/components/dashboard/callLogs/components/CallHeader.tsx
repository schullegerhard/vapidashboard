import React from 'react';
import { Button } from '@/components/ui/button';
import { Phone, X } from 'lucide-react';
import { VapiCall } from '@/types/vapi';
import { formatDate } from './utils';

interface CallHeaderProps {
  call: VapiCall;
  onClose: () => void;
  playbackSpeed: number;
  isLight?: boolean;
}

const CallHeader: React.FC<CallHeaderProps> = ({ call, onClose, playbackSpeed, isLight = false }) => {
  return (
    <div className={`sticky top-0 z-10 ${isLight ? 'bg-white border-gray-200' : 'bg-gray-900 border-gray-800'} border-b px-6 py-4`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`p-2 ${isLight ? 'bg-gray-100' : 'bg-gray-800'} rounded-lg`}>
            <Phone className="h-5 w-5 text-blue-400" />
          </div>
          <div>
            <h2 className={`text-xl font-semibold ${isLight ? 'text-gray-900' : 'text-white'}`}>Call Log Details</h2>
            <p className={`text-sm ${isLight ? 'text-gray-600' : 'text-gray-400'}`}>
              {call.id.substring(0, 8)}... • {formatDate(call.createdAt)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          
          <Button variant="ghost" size="icon" onClick={onClose} className={`${isLight ? 'text-gray-600 hover:text-gray-900' : 'text-gray-400 hover:text-white'}`}>
            <X className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CallHeader; 