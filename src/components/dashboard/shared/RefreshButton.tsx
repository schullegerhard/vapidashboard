import React from 'react';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';
import { useDashboardRefresh } from '@/contexts/DashboardRefreshContext';

interface RefreshButtonProps {
  variant?: 'default' | 'outline' | 'ghost' | 'destructive' | 'secondary';
  size?: 'default' | 'sm' | 'lg' | 'icon';
  className?: string;
  disabled?: boolean;
}

export const RefreshButton: React.FC<RefreshButtonProps> = ({
  variant = 'outline',
  size = 'sm',
  className = '',
  disabled = false
}) => {
  const { isRefreshing, refreshAll } = useDashboardRefresh();

  return (
    <Button 
      variant={variant}
      size={size}
      onClick={refreshAll}
      disabled={disabled || isRefreshing}
      className={`flex items-center space-x-2 ${className}`}
    >
      <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
      <span>Refresh</span>
    </Button>
  );
};
