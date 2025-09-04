import { useState, useEffect, useCallback } from 'react';
import { useAuth } from './useAuth';

export const useActiveApiKey = () => {
  const { user } = useAuth();
  const [activeApiKey, setActiveApiKey] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchActiveApiKey = useCallback(async () => {
    // Mock implementation - API key functionality disabled
    setActiveApiKey(null);
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchActiveApiKey();
  }, [fetchActiveApiKey]);

  return { activeApiKey, isLoading, refetch: fetchActiveApiKey };
};