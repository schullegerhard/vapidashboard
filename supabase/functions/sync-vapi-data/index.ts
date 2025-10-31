import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const VAPI_API_KEY = '4956e580-d361-45de-ac4d-2ff107f798f1';
const VAPI_BASE_URL = 'https://api.vapi.ai';

interface VapiCall {
  id: string;
  orgId: string;
  createdAt: string;
  updatedAt: string;
  startedAt?: string;
  endedAt?: string;
  status: string;
  endedReason?: string;
  type: string;
  phoneNumberId?: string;
  assistantId?: string;
  customer?: {
    number?: string;
    name?: string;
  };
  cost?: number;
  costs?: any[];
  costBreakdown?: any;
  transcript?: string;
  artifact?: any;
  messages?: any[];
  analysis?: any;
  summary?: string;
}

interface VapiAssistant {
  id: string;
  orgId: string;
  createdAt: string;
  updatedAt: string;
  name: string;
  voice: any;
  model: any;
  firstMessage?: string;
  voicemailMessage?: string;
  endCallMessage?: string;
  transcriber: any;
  silenceTimeoutSeconds?: number;
  maxDurationSeconds?: number;
  firstMessageMode?: string;
  isServerUrlSecretSet?: boolean;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    console.log('Starting Vapi data sync...');

    // Fetch calls from Vapi
    console.log('Fetching calls from Vapi API...');
    const callsResponse = await fetch(`${VAPI_BASE_URL}/call?limit=100`, {
      headers: {
        'Authorization': `Bearer ${VAPI_API_KEY}`,
        'Content-Type': 'application/json',
      },
    });

    if (!callsResponse.ok) {
      throw new Error(`Failed to fetch calls: ${callsResponse.status}`);
    }

    const calls: VapiCall[] = await callsResponse.json();
    console.log(`Fetched ${calls.length} calls from Vapi`);

    // Fetch assistants from Vapi
    console.log('Fetching assistants from Vapi API...');
    const assistantsResponse = await fetch(`${VAPI_BASE_URL}/assistant?limit=100`, {
      headers: {
        'Authorization': `Bearer ${VAPI_API_KEY}`,
        'Content-Type': 'application/json',
      },
    });

    if (!assistantsResponse.ok) {
      throw new Error(`Failed to fetch assistants: ${assistantsResponse.status}`);
    }

    const assistants: VapiAssistant[] = await assistantsResponse.json();
    console.log(`Fetched ${assistants.length} assistants from Vapi`);

    // Sync assistants to vapi_assistants table
    if (assistants.length > 0) {
      console.log('Syncing assistants to database...');
      const assistantsToUpsert = assistants.map(assistant => ({
        id: assistant.id,
        org_id: assistant.orgId,
        created_at: assistant.createdAt,
        updated_at: assistant.updatedAt,
        name: assistant.name,
        voice: assistant.voice,
        model: assistant.model,
        first_message: assistant.firstMessage,
        voicemail_message: assistant.voicemailMessage,
        end_call_message: assistant.endCallMessage,
        transcriber: assistant.transcriber,
        silence_timeout_seconds: assistant.silenceTimeoutSeconds,
        max_duration_seconds: assistant.maxDurationSeconds,
        first_message_mode: assistant.firstMessageMode,
        is_server_url_secret_set: assistant.isServerUrlSecretSet || false,
      }));

      const { error: assistantsError } = await supabaseClient
        .from('vapi_assistants')
        .upsert(assistantsToUpsert, { onConflict: 'id' });

      if (assistantsError) {
        console.error('Error syncing assistants:', assistantsError);
      } else {
        console.log(`Successfully synced ${assistants.length} assistants`);
      }
    }

    // Sync calls to vapi_calls table
    if (calls.length > 0) {
      console.log('Syncing calls to vapi_calls table...');
      const callsToUpsert = calls.map(call => ({
        id: call.id,
        org_id: call.orgId,
        created_at: call.createdAt,
        updated_at: call.updatedAt,
        started_at: call.startedAt,
        ended_at: call.endedAt,
        status: call.status,
        ended_reason: call.endedReason,
        type: call.type,
        phone_number_id: call.phoneNumberId,
        assistant_id: call.assistantId,
        customer: call.customer,
        cost: call.cost,
        costs: call.costs,
        cost_breakdown: call.costBreakdown,
        transcript: call.transcript || call.artifact?.transcript,
        recording_url: call.artifact?.recording?.recordingUrl || call.artifact?.recordingUrl,
        stereo_recording_url: call.artifact?.recording?.stereoRecordingUrl,
        analysis: call.analysis,
        messages: call.messages,
        artifact: call.artifact,
        summary: call.summary || call.artifact?.summary,
      }));

      const { error: callsError } = await supabaseClient
        .from('vapi_calls')
        .upsert(callsToUpsert, { onConflict: 'id' });

      if (callsError) {
        console.error('Error syncing calls:', callsError);
      } else {
        console.log(`Successfully synced ${calls.length} calls to vapi_calls`);
      }
    }

    // Sync to normalized tables (clients, calls, transcripts, call_analysis)
    console.log('Syncing to normalized tables...');
    let syncedClients = 0;
    let syncedCalls = 0;
    let syncedTranscripts = 0;
    let syncedAnalysis = 0;

    for (const call of calls) {
      if (call.customer?.number) {
        // Upsert client
        const { error: clientError } = await supabaseClient
          .from('clients')
          .upsert({
            phone_number: call.customer.number,
            full_name: call.customer.name || null,
            first_seen: call.createdAt,
            last_seen: call.endedAt || call.createdAt,
          }, { onConflict: 'phone_number' });

        if (!clientError) {
          syncedClients++;
        }

        // Get client_id
        const { data: clientData } = await supabaseClient
          .from('clients')
          .select('client_id')
          .eq('phone_number', call.customer.number)
          .single();

        if (clientData) {
          // Calculate duration
          let durationSeconds = null;
          if (call.startedAt && call.endedAt) {
            const start = new Date(call.startedAt).getTime();
            const end = new Date(call.endedAt).getTime();
            durationSeconds = Math.floor((end - start) / 1000);
          }

          // Upsert call
          const { data: callData, error: callError } = await supabaseClient
            .from('calls')
            .upsert({
              call_id: call.id,
              client_id: clientData.client_id,
              start_time: call.startedAt || call.createdAt,
              end_time: call.endedAt,
              duration_seconds: durationSeconds,
              call_outcome: call.endedReason || call.status,
              call_source: call.type.toUpperCase(),
            }, { onConflict: 'call_id' });

          if (!callError) {
            syncedCalls++;

            // Upsert transcript if exists
            const transcript = call.transcript || call.artifact?.transcript;
            if (transcript) {
              const { error: transcriptError } = await supabaseClient
                .from('transcripts')
                .upsert({
                  call_id: call.id,
                  full_transcript: transcript,
                }, { onConflict: 'call_id' });

              if (!transcriptError) {
                syncedTranscripts++;
              }
            }

            // Upsert analysis if exists
            if (call.analysis || call.artifact?.successEvaluation || call.summary) {
              const { error: analysisError } = await supabaseClient
                .from('call_analysis')
                .upsert({
                  call_id: call.id,
                  sentiment_score: null, // Would need to extract from analysis
                  sentiment_label: null,
                  summary: call.summary || call.artifact?.summary,
                  extracted_entities: call.analysis || {},
                }, { onConflict: 'call_id' });

              if (!analysisError) {
                syncedAnalysis++;
              }
            }
          }
        }
      }
    }

    console.log('Sync completed successfully!');
    const result = {
      success: true,
      synced: {
        vapi_assistants: assistants.length,
        vapi_calls: calls.length,
        clients: syncedClients,
        calls: syncedCalls,
        transcripts: syncedTranscripts,
        call_analysis: syncedAnalysis,
      },
      timestamp: new Date().toISOString(),
    };

    console.log('Sync results:', result);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });

  } catch (error) {
    console.error('Error syncing Vapi data:', error);
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message 
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
