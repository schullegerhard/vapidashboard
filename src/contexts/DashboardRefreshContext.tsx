import React, { createContext, useContext, useCallback, useState } from 'react';

interface DashboardRefreshContextType {
  isRefreshing: boolean;
  refreshAll: () => Promise<void>;
  registerRefreshHandler: (key: string, handler: () => Promise<void>) => void;
  unregisterRefreshHandler: (key: string) => void;
}

const DashboardRefreshContext = createContext<DashboardRefreshContextType | undefined>(undefined);

export const useDashboardRefresh = () => {
  const context = useContext(DashboardRefreshContext);
  if (!context) {
    throw new Error('useDashboardRefresh must be used within a DashboardRefreshProvider');
  }
  return context;
};

interface DashboardRefreshProviderProps {
  children: React.ReactNode;
}

export const DashboardRefreshProvider: React.FC<DashboardRefreshProviderProps> = ({ children }) => {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshHandlers, setRefreshHandlers] = useState<Map<string, () => Promise<void>>>(new Map());

  const registerRefreshHandler = useCallback((key: string, handler: () => Promise<void>) => {
    setRefreshHandlers(prev => new Map(prev.set(key, handler)));
  }, []);

  const unregisterRefreshHandler = useCallback((key: string) => {
    setRefreshHandlers(prev => {
      const newMap = new Map(prev);
      newMap.delete(key);
      return newMap;
    });
  }, []);

  const refreshAll = useCallback(async () => {
    if (isRefreshing) return; // Prevent multiple simultaneous refreshes
    
    setIsRefreshing(true);
    try {
      // Execute all registered refresh handlers in parallel
      const handlers = Array.from(refreshHandlers.values());
      await Promise.allSettled(handlers.map(handler => handler()));
    } catch (error) {
      console.error('Error during dashboard refresh:', error);
    } finally {
      setIsRefreshing(false);
    }
  }, [refreshHandlers, isRefreshing]);

  const value: DashboardRefreshContextType = {
    isRefreshing,
    refreshAll,
    registerRefreshHandler,
    unregisterRefreshHandler
  };

  return (
    <DashboardRefreshContext.Provider value={value}>
      {children}
    </DashboardRefreshContext.Provider>
  );
};
