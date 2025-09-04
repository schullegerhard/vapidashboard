export interface GoogleCalendarConnection {
  connection_id: string;
  connected: boolean;
  connectedAt?: string;
  error?: string;
  provider_config_key?: string;
  created_date?: string;
}

export interface UserIntegration {
  id: string;
  user_id: string;
  provider: string;
  connection_id: string;
  provider_config_key?: string;
  metadata: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface NangoConnection {
  connection_id: string;
  provider_config_key: string;
  provider: string;
  created_date: string;
  last_fetched_date?: string;
  connection_config?: Record<string, any>;
}

export interface NangoConnectionResponse {
  connections: NangoConnection[];
}

export interface CalendarEvent {
  id: string;
  summary: string;
  description?: string;
  start: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  end: {
    dateTime?: string;
    date?: string;
    timeZone?: string;
  };
  location?: string;
  attendees?: Array<{
    email: string;
    displayName?: string;
    responseStatus?: string;
  }>;
}

export interface CalendarEventsResponse {
  items: CalendarEvent[];
  nextPageToken?: string;
}

// Nango session and request types
export interface NangoSessionToken {
  sessionToken: string;
}

export interface NangoCreateSessionRequest {
  end_user: {
    id: string;
    email: string;
    display_name: string;
  };
  allowed_integrations: string[];
}

// Outlook types
export interface OutlookConnection extends NangoConnection {
  id: string;
  end_user_id: string;
  organization_id?: string;
  metadata: Record<string, any>;
  created_at: string;
  updated_at: string;
  email?: string;
  connected: boolean;
  connectedAt: string;
  connectionId: string;
}

export interface OutlookEmail {
  id: string;
  subject: string;
  body?: {
    content: string;
    contentType: string;
  };
  from: {
    emailAddress: {
      address: string;
      name?: string;
    };
  };
  toRecipients: Array<{
    emailAddress: {
      address: string;
      name?: string;
    };
  }>;
  ccRecipients?: Array<{
    emailAddress: {
      address: string;
      name?: string;
    };
  }>;
  bccRecipients?: Array<{
    emailAddress: {
      address: string;
      name?: string;
    };
  }>;
  receivedDateTime: string;
  sentDateTime?: string;
  importance: string;
  isRead: boolean;
  isDraft: boolean;
  hasAttachments: boolean;
  attachments?: Array<{
    id: string;
    name: string;
    contentType: string;
    size: number;
  }>;
}