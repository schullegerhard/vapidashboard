import { VapiCall } from '@/types/vapi';

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 4
  }).format(amount);
};

export const formatDate = (dateString: string) => {
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
};

export const formatDuration = (seconds: number) => {
  if (isNaN(seconds) || seconds < 0) return '0:00';
  
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60); // Remove decimals
  return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
};

export const getCallDuration = (call: VapiCall) => {
  if (call.startedAt && call.endedAt) {
    const duration = new Date(call.endedAt).getTime() - new Date(call.startedAt).getTime();
    return Math.round(duration / 1000);
  }
  return 0;
};

export const getStatusColor = (status: string) => {
  switch (status) {
    case 'ended':
      return 'bg-green-100 text-green-800';
    case 'in-progress':
      return 'bg-blue-100 text-blue-800';
    case 'failed':
      return 'bg-red-100 text-red-800';
    case 'scheduled':
    case 'queued':
    case 'ringing':
      return 'bg-yellow-100 text-yellow-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}; 