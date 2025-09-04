import React from 'react';
import { TabsList, TabsTrigger } from '@/components/ui/tabs';
import { FileText, Activity, BarChart3, MessageSquare, DollarSign } from 'lucide-react';

interface TabNavigationProps {
  defaultValue: string;
  onValueChange?: (value: string) => void;
}

const TabNavigation: React.FC<TabNavigationProps> = ({ defaultValue, onValueChange }) => {
  return (
    <TabsList className="w-full flex bg-gray-100 rounded-md p-1 h-12">
      <TabsTrigger 
        value="transcripts" 
        className="flex-1 data-[state=active]:bg-blue-600 data-[state=active]:text-white text-gray-600 rounded-md"
      >
        <FileText className="h-4 w-4 mr-2" />
        Transcripts
      </TabsTrigger>
      <TabsTrigger 
        value="logs" 
        className="flex-1 data-[state=active]:bg-blue-600 data-[state=active]:text-white text-gray-600 rounded-md"
      >
        <Activity className="h-4 w-4 mr-2" />
        Logs
      </TabsTrigger>
      <TabsTrigger 
        value="analysis" 
        className="flex-1 data-[state=active]:bg-blue-600 data-[state=active]:text-white text-gray-600 rounded-md"
      >
        <BarChart3 className="h-4 w-4 mr-2" />
        Analysis
      </TabsTrigger>
      <TabsTrigger 
        value="messages" 
        className="flex-1 data-[state=active]:bg-blue-600 data-[state=active]:text-white text-gray-600 rounded-md"
      >
        <MessageSquare className="h-4 w-4 mr-2" />
        Messages
      </TabsTrigger>
      <TabsTrigger 
        value="cost" 
        className="flex-1 data-[state=active]:bg-blue-600 data-[state=active]:text-white text-gray-600 rounded-md"
      >
        <DollarSign className="h-4 w-4 mr-2" />
        Call Cost
      </TabsTrigger>
    </TabsList>
  );
};

export default TabNavigation; 