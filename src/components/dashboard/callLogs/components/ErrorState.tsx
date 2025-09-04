import React from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Phone } from 'lucide-react';

interface ErrorStateProps {
  open: boolean;
  onClose: () => void;
  error?: string;
}

const ErrorState: React.FC<ErrorStateProps> = ({ open, onClose, error }) => {
  return (
    <Sheet open={open} onOpenChange={onClose}>
      <SheetContent className="w-[600px] sm:w-[800px] p-6 sm:max-w-none bg-white">
        <SheetHeader>
          <SheetTitle>Call Details</SheetTitle>
          <SheetDescription>
            {error ? 'Unable to load call information' : 'Call not found'}
          </SheetDescription>
        </SheetHeader>
        <div className="mt-6 flex items-center justify-center h-64">
          <div className="text-center">
            <Phone className="h-12 w-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              {error ? 'Error Loading Call' : 'Call Not Found'}
            </h3>
            <p className="text-gray-500">
              {error || 'Unable to load call details.'}
            </p>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
};

export default ErrorState; 