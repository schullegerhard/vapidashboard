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

    const { action, integrationId, userId, connectionId } = await req.json();

    const nangoSecretKey = Deno.env.get('NANGO_SECRET_KEY');
    if (!nangoSecretKey) {
      throw new Error('NANGO_SECRET_KEY is not configured');
    }

    let nangoResponse;

    if (action === 'getToken') {
      // Get connection and credentials from Nango - correct API endpoint
      nangoResponse = await fetch(`https://api.nango.dev/connection/${connectionId}?provider_config_key=${integrationId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${nangoSecretKey}`,
          'Content-Type': 'application/json'
        }
      });
    } else if (action === 'disconnect') {
      // Disconnect from Nango
      nangoResponse = await fetch(`https://api.nango.dev/connection/${connectionId}?provider_config_key=${integrationId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${nangoSecretKey}`,
          'Content-Type': 'application/json'
        }
      });
    } else if (action === 'status') {
      // Check connection status
      nangoResponse = await fetch(`https://api.nango.dev/connection/${connectionId}?provider_config_key=${integrationId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${nangoSecretKey}`,
          'Content-Type': 'application/json'
        }
      });
    }

    if (!nangoResponse) {
      throw new Error('Invalid action specified');
    }

    if (!nangoResponse.ok) {
      if (nangoResponse.status === 404) {
        // Connection not found
        return new Response(JSON.stringify({ connected: false }), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        });
      }
      
      const errorText = await nangoResponse.text();
      console.error('Nango API error:', errorText);
      throw new Error(`Nango API failed: ${nangoResponse.status}`);
    }

    let responseData;
    if (action === 'disconnect') {
      responseData = { success: true };
    } else {
      responseData = await nangoResponse.json();
      console.log('Nango API raw response:', JSON.stringify(responseData, null, 2));
      if (action === 'status') {
        responseData = { connected: true, ...responseData };
      } else if (action === 'getToken') {
        console.log('Token extraction - credentials field:', responseData.credentials);
      }
    }

    return new Response(JSON.stringify(responseData), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    console.error('Error in nango-auth:', error);
    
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