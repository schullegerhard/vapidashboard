import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, CheckCircle, XCircle } from 'lucide-react';

interface IntegrationCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  connected: boolean;
  connecting?: boolean;
  connectionId?: string;
  connectedAt?: string;
  onConnect: () => void;
  onDisconnect: () => void;
  buttonColor?: string;
  buttonHoverColor?: string;
}

const IntegrationCard: React.FC<IntegrationCardProps> = ({
  title,
  description,
  icon,
  connected,
  connecting = false,
  connectionId,
  connectedAt,
  onConnect,
  onDisconnect,
  buttonColor = "bg-primary",
  buttonHoverColor = "hover:bg-primary/90"
}) => {
  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            {icon}
            <div>
              <CardTitle className="text-lg">{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {connected ? (
              <Badge variant="secondary" className="flex items-center gap-1 bg-green-100 text-green-800">
                <CheckCircle className="h-3 w-3" />
                Connected
              </Badge>
            ) : (
              <Badge variant="secondary" className="flex items-center gap-1 bg-gray-100 text-gray-800">
                <XCircle className="h-3 w-3" />
                Not Connected
              </Badge>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {connected && (
            <div className="text-sm text-muted-foreground space-y-1">
              {connectionId && <p>Connection ID: {connectionId}</p>}
              {connectedAt && <p>Connected: {formatDate(connectedAt)}</p>}
            </div>
          )}
          
          <div className="flex gap-2">
            {connected ? (
              <Button 
                onClick={onDisconnect}
                variant="destructive"
                size="sm"
                disabled={connecting}
              >
                {connecting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Disconnect
              </Button>
            ) : (
              <Button 
                onClick={onConnect}
                size="sm"
                disabled={connecting}
                className={`${buttonColor} ${buttonHoverColor}`}
              >
                {connecting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Connect
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default IntegrationCard;