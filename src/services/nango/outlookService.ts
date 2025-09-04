import { supabase } from '@/integrations/supabase/client';
import { OutlookConnection, OutlookEmail } from '@/types/nango';

export class OutlookService {
  private static readonly NANGO_PUBLIC_KEY = '93a6cd67-c611-41b0-b854-80b7e65e6ca8';
  private static readonly INTEGRATION_ID = 'outlook';

  // Step 1: Create session token for OAuth flow
  static async createSessionToken(): Promise<string> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('User not authenticated');
    }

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

    if (error || !data?.sessionToken) {
      throw new Error(`Failed to create session token: ${error?.message}`);
    }

    return data.sessionToken;
  }

  // Step 2: Open Nango Connect UI for OAuth
  static async connectOutlook(): Promise<void> {
    const Nango = (await import('@nangohq/frontend')).default;
    const nango = new Nango({ publicKey: this.NANGO_PUBLIC_KEY });

    const sessionToken = await this.createSessionToken();

    const connect = nango.openConnectUI({
      onEvent: (event) => {
        console.log('Nango event received:', event);
        if (event.type === 'connect') {
          console.log('Outlook connected successfully:', event.payload);
          if (event.payload?.connectionId) {
            this.saveConnectionId(event.payload.connectionId, event.payload.providerConfigKey);
          }
        }
      },
    });

    connect.setSessionToken(sessionToken);
  }

  // Step 3: Save connection info to database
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
        console.log('Token data retrieved for Outlook:', tokenData);
        console.log('Credentials from Nango:', tokenData.credentials);
      }
    } catch (error) {
      console.warn('Could not fetch token data for Outlook:', error);
    }

    const updateData = {
      user_id: user.id,
      provider: 'outlook',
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
      throw new Error(`Failed to save connection: ${error.message}`);
    }

    console.log('Outlook connection saved successfully with tokens');
  }

  // Get current connection status
  static async getOutlookConnection(): Promise<OutlookConnection | null> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const { data, error } = await supabase
      .from('user_integrations')
      .select('*')
      .eq('user_id', user.id)
      .eq('provider', 'outlook')
      .maybeSingle();

    if (error || !data) return null;

    const metadata = (data.metadata as any) || {};

    return {
      id: data.id,
      connection_id: data.connection_id,
      provider_config_key: data.provider_config_key || this.INTEGRATION_ID,
      provider: 'outlook',
      created_date: data.created_at,
      end_user_id: user.id,
      organization_id: metadata.organization_id,
      metadata: metadata,
      created_at: data.created_at,
      updated_at: data.updated_at,
      email: user.email || '',
      connected: !!data.connection_id,
      connectedAt: metadata.connected_at || data.created_at,
      connectionId: data.connection_id
    };
  }

  // Disconnect Outlook
  static async disconnectOutlook(): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      throw new Error('User not authenticated');
    }

    const connection = await this.getOutlookConnection();
    if (connection?.connection_id) {
      // Delete from Nango
      const { error: deleteError } = await supabase.functions.invoke('nango-delete-connection', {
        body: { connectionId: connection.connection_id }
      });
      if (deleteError) {
        console.warn('Failed to delete from Nango:', deleteError.message);
      }
    }

    // Delete from local database
    const { error } = await supabase
      .from('user_integrations')
      .delete()
      .eq('user_id', user.id)
      .eq('provider', 'outlook');

    if (error) {
      throw new Error(`Failed to disconnect Outlook: ${error.message}`);
    }
  }

  // Email Management Methods

  // List emails in Outlook
  static async listEmails(options: {
    folderId?: string;
    search?: string;
    limit?: number;
  } = {}): Promise<{ emails: OutlookEmail[]; hasMore: boolean }> {
    const { data, error } = await supabase.functions.invoke('nango-outlook-emails', {
      body: options
    });

    if (error) {
      throw new Error(`Failed to list Outlook emails: ${error.message}`);
    }

    return data;
  }

  // Send email via Outlook
  static async sendEmail(emailData: {
    to: string[];
    subject: string;
    body: string;
    cc?: string[];
    bcc?: string[];
    attachments?: Array<{
      name: string;
      content: string;
      contentType: string;
    }>;
  }): Promise<OutlookEmail> {
    const { data, error } = await supabase.functions.invoke('nango-outlook-send', {
      body: emailData
    });

    if (error) {
      throw new Error(`Failed to send email: ${error.message}`);
    }

    return data.email;
  }

  // Get email details
  static async getEmail(emailId: string): Promise<OutlookEmail> {
    const { data, error } = await supabase.functions.invoke('nango-outlook-email', {
      body: { emailId }
    });

    if (error) {
      throw new Error(`Failed to get email: ${error.message}`);
    }

    return data.email;
  }

  // Delete email
  static async deleteEmail(emailId: string): Promise<void> {
    const { error } = await supabase.functions.invoke('nango-outlook-delete', {
      body: { emailId }
    });

    if (error) {
      throw new Error(`Failed to delete email: ${error.message}`);
    }
  }

  // Mark email as read/unread
  static async markEmailAsRead(emailId: string, isRead: boolean = true): Promise<void> {
    const { error } = await supabase.functions.invoke('nango-outlook-mark-read', {
      body: { emailId, isRead }
    });

    if (error) {
      throw new Error(`Failed to mark email as ${isRead ? 'read' : 'unread'}: ${error.message}`);
    }
  }
}