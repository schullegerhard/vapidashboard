import { supabase } from '@/integrations/supabase/client';
import { GoogleCalendarConnection, CalendarEventsResponse } from '@/types/nango';

export class GoogleCalendarService {
  private static readonly NANGO_PUBLIC_KEY = import.meta.env.VITE_NANGO_PUBLIC_KEY || '93a6cd67-c611-41b0-b854-80b7e65e6ca8';
  private static readonly INTEGRATION_ID = 'google-calendar';

  static async createSessionToken(): Promise<string> {
    // Get authenticated user from Supabase
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Call Supabase edge function to create Nango session
    const { data, error } = await supabase.functions.invoke('nango-create-session', {
      body: {
        end_user: {
          id: user.id,
          email: user.email,
          display_name: user.user_metadata?.full_name || user.email
        },
        allowed_integrations: [this.INTEGRATION_ID]
      }
    });

    if (error) {
      console.error('Error creating session token:', error);
      throw error;
    }

    return data.sessionToken;
  }

  static async connectGoogleCalendar(): Promise<void> {
    try {
      console.log('Starting Google Calendar connection...');
      
      // Get authenticated user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      console.log('User authenticated, opening Nango Connect UI...');
      
      // Import Nango frontend SDK dynamically
      const { default: Nango } = await import('@nangohq/frontend');
      const nango = new Nango({ publicKey: this.NANGO_PUBLIC_KEY });

      // Get session token
      const sessionToken = await this.createSessionToken();

      // Open Nango Connect UI (this opens the popup)
      const connect = nango.openConnectUI({
        onEvent: (event) => {
          console.log('Nango Connect Event:', event);
          if (event.type === 'connect') {
            // Save connection when successful
            this.saveConnectionId(event.payload.connectionId, event.payload.providerConfigKey);
          }
        },
      });

      connect.setSessionToken(sessionToken);
      
    } catch (error) {
      console.error('Error connecting to Google Calendar:', error);
      throw error;
    }
  }

  static async saveConnectionId(connectionId: string, providerConfigKey: string): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Fetch token information from Nango
    let tokenData = null;
    try {
      const tokenResponse = await supabase.functions.invoke('nango-auth', {
        body: {
          action: 'getToken',
          integrationId: this.INTEGRATION_ID,
          userId: user.id,
          connectionId: connectionId
        }
      });

      if (!tokenResponse.error && tokenResponse.data) {
        tokenData = tokenResponse.data;
        console.log('Token data retrieved for Google Calendar:', tokenData);
        console.log('Credentials from Nango:', tokenData.credentials);
      }
    } catch (error) {
      console.warn('Could not fetch token data:', error);
    }

    const updateData = {
      user_id: user.id,
      provider: 'google-calendar',
      connection_id: connectionId,
      provider_config_key: providerConfigKey,
      access_token: tokenData?.credentials?.access_token || null,
      refresh_token: tokenData?.credentials?.refresh_token || null,
      raw_token_response: tokenData ? tokenData : null,
      metadata: {
        provider_config_key: providerConfigKey,
        connected_at: new Date().toISOString()
      }
    };

    const { error } = await supabase
      .from('user_integrations')
      .upsert(updateData, {
        onConflict: 'user_id,provider'
      });

    if (error) {
      console.error('Error saving connection:', error);
      throw error;
    }

    console.log('Google Calendar connection saved successfully with tokens');
  }

  static async disconnectGoogleCalendar(): Promise<void> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Get the existing connection from database
      const { data: connection, error: fetchError } = await supabase
        .from('user_integrations')
        .select('*')
        .eq('user_id', user.id)
        .eq('provider', 'google-calendar')
        .maybeSingle();

      if (fetchError && fetchError.code !== 'PGRST116') {
        console.error('Error fetching connection:', fetchError);
        throw fetchError;
      }

      // Delete from Nango if connection exists
      if (connection) {
        const response = await supabase.functions.invoke('nango-auth', {
          body: {
            action: 'disconnect',
            integrationId: this.INTEGRATION_ID,
            userId: user.id,
            connectionId: connection.connection_id
          }
        });

        if (response.error) {
          console.error('Error disconnecting from Nango:', response.error);
          // Continue with database cleanup even if Nango disconnect fails
        }
      }

      // Delete from our database
      const { error: deleteError } = await supabase
        .from('user_integrations')
        .delete()
        .eq('user_id', user.id)
        .eq('provider', 'google-calendar');

      if (deleteError) {
        console.error('Error deleting connection from database:', deleteError);
        throw deleteError;
      }

      console.log('Google Calendar disconnected successfully');
    } catch (error) {
      console.error('Error disconnecting Google Calendar:', error);
      throw error;
    }
  }

  static async getGoogleCalendarConnection(): Promise<GoogleCalendarConnection | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return null;
      }

      // First, check our database
      const { data: integration, error: dbError } = await supabase
        .from('user_integrations')
        .select('*')
        .eq('user_id', user.id)
        .eq('provider', 'google-calendar')
        .maybeSingle();

      if (dbError) {
        console.error('Error fetching integration from database:', dbError);
        return null;
      }

      if (!integration) {
        return {
          connection_id: user.id,
          connected: false,
        };
      }

      // Check with Nango to verify the connection is still valid
      const response = await supabase.functions.invoke('nango-auth', {
        body: {
          action: 'status',
          integrationId: this.INTEGRATION_ID,
          userId: user.id,
          connectionId: integration.connection_id
        }
      });

      if (response.error) {
        console.error('Error checking connection status with Nango:', response.error);
        // If Nango check fails, assume connection exists based on database
        return {
          connection_id: integration.connection_id,
          connected: true,
          connectedAt: integration.created_at,
        };
      }

      return {
        connection_id: integration.connection_id,
        connected: response.data?.connected || false,
        connectedAt: integration.created_at,
        ...response.data,
      };
    } catch (error) {
      console.error('Error getting Google Calendar connection:', error);
      return null;
    }
  }

  static async getCalendarEvents(
    startDate?: string,
    endDate?: string,
    maxResults: number = 10
  ): Promise<CalendarEventsResponse | null> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const response = await supabase.functions.invoke('nango-calendar-events', {
        body: {
          startDate,
          endDate,
          maxResults
        }
      });

      if (response.error) {
        throw new Error(response.error.message || 'Failed to get calendar events');
      }

      return response.data as CalendarEventsResponse;
    } catch (error) {
      console.error('Error getting calendar events:', error);
      throw error;
    }
  }
}