import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search,
  ChevronRight,
  Bot,
  RefreshCw,
  ArrowLeft
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { vapiAssistantService, VapiAssistant } from '@/services/vapiassistance/vapiAssistantService';
import { useToast } from '@/hooks/use-toast';
import { useProfile } from '@/hooks/useProfile';

import AssistantDetailTabs from './components/AssistantDetailTabs';

interface VapiAssistanceLayoutProps {
  isCollapsed: boolean;
  onToggle: () => void;
}

const VapiAssistanceLayout = ({ isCollapsed, onToggle }: VapiAssistanceLayoutProps) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [assistants, setAssistants] = useState<VapiAssistant[]>([]);
  const [selectedAssistant, setSelectedAssistant] = useState<VapiAssistant | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updateAssistantHandler, setUpdateAssistantHandler] = useState<(() => Promise<void>) | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  
  const { toast } = useToast();
  const navigate = useNavigate();
  const { data: profile } = useProfile();

  useEffect(() => {
    loadAssistants();
  }, []);

  const loadAssistants = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await vapiAssistantService.listAssistants();
      setAssistants(data);
      console.log('Loaded assistants:', data);
    } catch (error) {
      console.error('Error loading assistants:', error);
      const errorMessage = error instanceof Error ? error.message : 'Failed to load assistants';
      setError(errorMessage);
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredAssistants = assistants.filter(assistant => 
    assistant.name?.toLowerCase().includes(searchQuery.toLowerCase())
  );


  const handleSelectAssistant = (assistant: VapiAssistant | null) => {
    setSelectedAssistant(assistant);
  };

  const handleRefresh = () => {
    loadAssistants();
  };

  const handleAssistantUpdated = async () => {
    console.log('handleAssistantUpdated called, current selected assistant:', selectedAssistant?.id);
    await loadAssistants();
    
    if (selectedAssistant) {
      try {
        console.log('Fetching updated assistant data from VAPI for ID:', selectedAssistant.id);
        const updatedAssistant = await vapiAssistantService.getAssistant(selectedAssistant.id);
        console.log('Refreshed selected assistant:', updatedAssistant);
        setSelectedAssistant(updatedAssistant);
      } catch (error) {
        console.error('Error refreshing selected assistant:', error);
        toast({
          title: "Warning",
          description: "Assistant updated but failed to refresh details. Please reselect the assistant.",
          variant: "default"
        });
      }
    }
  };

  const handleDeleteAssistant = async () => {
    if (!selectedAssistant) return;
    
    if (confirm(`Are you sure you want to delete assistant "${selectedAssistant.name || 'Unnamed Assistant'}"? This action cannot be undone.`)) {
      try {
        await vapiAssistantService.deleteAssistant(selectedAssistant.id);
        toast({
          title: "Assistant Deleted",
          description: `${selectedAssistant.name || 'Assistant'} has been deleted successfully.`,
        });
        setSelectedAssistant(null);
        loadAssistants();
      } catch (error) {
        console.error('Error deleting assistant:', error);
        toast({
          title: "Error deleting assistant",
          description: error instanceof Error ? error.message : "Failed to delete assistant",
          variant: "destructive"
        });
      }
    }
  };

  return (
    <div className="flex h-full">
      {/* VAPI Assistance Sidebar */}
      <div className={cn(
        "bg-sidebar text-sidebar-foreground flex flex-col transition-all duration-300 relative group border-r border-sidebar-border",
        isCollapsed ? "w-6" : "w-80"
      )}>
        {/* Chevron toggle button */}
        <div className={cn(
          "absolute top-1/2 -translate-y-1/2 z-10 transition-opacity duration-200",
          isCollapsed ? "left-1 opacity-0 group-hover:opacity-100" : "-right-3 opacity-100"
        )}>
          <button 
            onClick={onToggle}
            className={cn(
              "p-1 bg-sidebar border border-sidebar-border rounded-full hover:bg-sidebar-accent transition-colors",
              isCollapsed ? "shadow-lg" : "shadow-sm"
            )}
          >
            <ChevronRight className={cn(
              "h-4 w-4 text-sidebar-foreground/60 transition-transform duration-200",
              isCollapsed ? "rotate-0" : "rotate-180"
            )} />
          </button>
        </div>

        {/* VAPI Assistance Content - hidden when collapsed */}
        {!isCollapsed && (
          <>
            <div className="p-4 space-y-4">
              {/* Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => navigate(-1)} title="Go back">
                    <ArrowLeft className="h-4 w-4" />
                  </Button>
                  <Bot className="h-5 w-5" />
                  <h2 className="text-lg font-semibold">Assistants</h2>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="ghost" size="icon" className="h-6 w-6" onClick={handleRefresh} title="Refresh assistants">
                    <RefreshCw className={cn("h-4 w-4", loading && "animate-spin")} />
                  </Button>
                </div>
              </div>


              {/* Search Box */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search Assistants"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>

            {/* Assistants List */}
            <div className="flex-1 overflow-hidden">
              <ScrollArea className="h-full px-4 pb-4">
                <div className="space-y-2">
                  {loading ? (
                    <div className="text-center py-4 text-muted-foreground">
                      <p>Loading assistants...</p>
                    </div>
                  ) : error ? (
                    <div className="text-center py-4">
                      <p className="text-red-500 text-sm mb-2">{error}</p>
                      <Button variant="outline" size="sm" onClick={handleRefresh}>
                        Retry
                      </Button>
                    </div>
                  ) : filteredAssistants.length === 0 ? (
                    <div className="text-center py-4 text-muted-foreground">
                      <p>No assistants found</p>
                      {searchQuery && (
                        <p className="text-xs mt-1">Try adjusting your search</p>
                      )}
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {filteredAssistants.map(assistant => (
                        <li key={assistant.id}>
                          <button
                            onClick={() => handleSelectAssistant(assistant)}
                            className={cn(
                              "w-full text-left p-3 rounded-lg hover:bg-sidebar-accent transition-colors group",
                              selectedAssistant?.id === assistant.id && "bg-sidebar-accent"
                            )}
                          >
                            <div className="font-medium text-sm">{assistant.name || 'Unnamed Assistant'}</div>
                            {assistant.metadata?.type && (
                              <div className="text-xs text-muted-foreground mt-0.5">{assistant.metadata.type}</div>
                            )}
                            <div className="text-xs text-muted-foreground mt-0.5">
                              {assistant.model?.provider} • {assistant.voice?.provider}
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </ScrollArea>
            </div>
          </>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 bg-gray-50">
        {!isCollapsed ? (
          selectedAssistant ? (
            <div className="h-full bg-white flex flex-col">
              <div className="flex justify-between items-center px-6 py-4 border-b border-gray-200 bg-white flex-shrink-0">
                <h1 className="text-2xl font-semibold text-gray-900">{selectedAssistant.name || 'Unnamed Assistant'}</h1>
                <div className="flex gap-3">
                  <Button 
                    variant="outline" 
                    onClick={() => handleSelectAssistant(null)}
                    className="border-gray-300 text-gray-700 hover:bg-gray-50"
                  >
                    <ArrowLeft className="h-4 w-4 mr-2" />
                    Back
                  </Button>
                  <Button 
                    onClick={() => updateAssistantHandler && updateAssistantHandler()}
                    disabled={isUpdating || !updateAssistantHandler}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-lg font-medium shadow-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isUpdating ? 'Updating...' : 'Update Assistant'}
                  </Button>
                </div>
              </div>
              
              <div className="flex-1 overflow-hidden">
                <AssistantDetailTabs 
                  assistant={selectedAssistant}
                  onUpdate={handleAssistantUpdated}
                  onUpdateAssistant={(handleUpdate) => {
                    setUpdateAssistantHandler(() => async () => {
                      setIsUpdating(true);
                      try {
                        await handleUpdate();
                      } finally {
                        setIsUpdating(false);
                      }
                    });
                  }}
                />
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center p-8">
                <Bot className="h-16 w-16 mx-auto mb-6 text-gray-400" />
                <h2 className="text-2xl font-semibold text-gray-900 mb-3">No Assistant Selected</h2>
                <p className="text-gray-500 mb-6 max-w-md">
                  Select an existing assistant from the sidebar to get started.
                </p>
              </div>
            </div>
          )
        ) : (
          <div className="flex items-center justify-center h-full">
            <div className="text-center p-8">
              <Bot className="h-16 w-16 mx-auto mb-6 text-gray-400" />
              <h2 className="text-2xl font-semibold text-gray-900 mb-3">VAPI Assistants</h2>
              <p className="text-gray-500 mb-6 max-w-md">
                Click the arrow to expand the sidebar and view assistants.
              </p>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};

export default VapiAssistanceLayout;