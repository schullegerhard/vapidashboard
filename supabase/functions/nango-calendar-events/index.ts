import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Get the authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Authorization header is required');
    }

    // Create Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      { global: { headers: { Authorization: authHeader } } }
    );

    // Get the authenticated user
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();

    if (userError || !user) {
      throw new Error('User not authenticated');
    }

    // Get user's Google Calendar integration
    const { data: integration, error: integrationError } = await supabaseClient
      .from('user_integrations')
      .select('*')
      .eq('user_id', user.id)
      .eq('provider', 'google-calendar')
      .maybeSingle();

    if (integrationError) {
      throw new Error(`Failed to get integration: ${integrationError.message}`);
    }

    if (!integration) {
      throw new Error('Google Calendar integration not found');
    }

    const { startDate, endDate, maxResults = 10 } = await req.json();

    const nangoSecretKey = Deno.env.get('NANGO_SECRET_KEY');
    if (!nangoSecretKey) {
      throw new Error('NANGO_SECRET_KEY is not configured');
    }

    // Build query parameters
    const params = new URLSearchParams({
      provider_config_key: 'google-calendar',
      connection_id: integration.connection_id
    });

    if (startDate) params.append('start_date', startDate);
    if (endDate) params.append('end_date', endDate);
    if (maxResults) params.append('max_results', maxResults.toString());

    // Call Nango's unified API for calendar events
    const nangoResponse = await fetch(`https://api.nango.dev/v1/calendar/events?${params}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${nangoSecretKey}`,
        'Content-Type': 'application/json'
      }
    });

    if (!nangoResponse.ok) {
      const errorText = await nangoResponse.text();
      console.error('Nango calendar API error:', errorText);
      throw new Error(`Failed to fetch calendar events: ${nangoResponse.status}`);
    }

    const eventsData = await nangoResponse.json();

    return new Response(JSON.stringify(eventsData), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    console.error('Error in nango-calendar-events:', error);
    
    return new Response(
      JSON.stringify({ 
        error: error.message || 'Internal server error' 
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});