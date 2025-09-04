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

    const { end_user, allowed_integrations } = await req.json();

    // Call Nango's session creation endpoint
    const nangoSecretKey = Deno.env.get('NANGO_SECRET_KEY');
    if (!nangoSecretKey) {
      throw new Error('NANGO_SECRET_KEY is not configured');
    }

    const nangoResponse = await fetch('https://api.nango.dev/connect/sessions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${nangoSecretKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        end_user,
        allowed_integrations
      })
    });

    if (!nangoResponse.ok) {
      const errorText = await nangoResponse.text();
      console.error('Nango API error:', errorText);
      throw new Error(`Failed to create Nango session: ${nangoResponse.status}`);
    }

    const sessionData = await nangoResponse.json();
    
    // Extract the session token from the response - Nango returns it nested under 'data'
    const sessionToken = sessionData.data?.token || sessionData.token || sessionData.session_token || sessionData.sessionToken;
    
    if (!sessionToken) {
      console.error('No session token in response:', sessionData);
      throw new Error('Session token not found in response');
    }

    return new Response(JSON.stringify({ sessionToken }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    console.error('Error in nango-create-session:', error);
    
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