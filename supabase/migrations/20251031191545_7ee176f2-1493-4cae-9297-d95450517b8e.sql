-- Create calls table
CREATE TABLE IF NOT EXISTS public.vapi_calls (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  status TEXT NOT NULL,
  ended_reason TEXT,
  type TEXT NOT NULL,
  phone_number_id TEXT,
  assistant_id TEXT,
  squad_id TEXT,
  campaign_id TEXT,
  customer JSONB,
  phone_call_provider TEXT,
  phone_call_provider_id TEXT,
  cost NUMERIC,
  costs JSONB,
  cost_breakdown JSONB,
  transcript TEXT,
  recording_url TEXT,
  stereo_recording_url TEXT,
  analysis JSONB,
  messages JSONB,
  artifact JSONB,
  summary TEXT,
  video JSONB,
  audio JSONB
);

-- Create assistants table
CREATE TABLE IF NOT EXISTS public.vapi_assistants (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  name TEXT NOT NULL,
  voice JSONB NOT NULL,
  model JSONB NOT NULL,
  first_message TEXT,
  voicemail_message TEXT,
  end_call_message TEXT,
  transcriber JSONB NOT NULL,
  silence_timeout_seconds INTEGER,
  max_duration_seconds INTEGER,
  first_message_mode TEXT,
  is_server_url_secret_set BOOLEAN DEFAULT false
);

-- Create chat_logs table
CREATE TABLE IF NOT EXISTS public.vapi_chat_logs (
  id TEXT PRIMARY KEY,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  messages JSONB NOT NULL,
  status TEXT NOT NULL
);

-- Create campaigns table
CREATE TABLE IF NOT EXISTS public.vapi_campaigns (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  status TEXT NOT NULL,
  phone_number_id TEXT,
  assistant_id TEXT,
  csv_file_id TEXT,
  scheduled_at TIMESTAMPTZ,
  started_at TIMESTAMPTZ,
  ended_at TIMESTAMPTZ,
  total_contacts INTEGER,
  called_contacts INTEGER,
  successful_calls INTEGER,
  failed_calls INTEGER,
  total_cost NUMERIC,
  settings JSONB
);

-- Create phone_numbers table
CREATE TABLE IF NOT EXISTS public.vapi_phone_numbers (
  id TEXT PRIMARY KEY,
  org_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  name TEXT,
  number TEXT NOT NULL,
  provider TEXT NOT NULL,
  provider_account_id TEXT,
  provider_application_id TEXT,
  enabled BOOLEAN DEFAULT true,
  inbound_enabled BOOLEAN,
  outbound_enabled BOOLEAN,
  voicemail_enabled BOOLEAN,
  cost NUMERIC,
  metadata JSONB
);

-- Enable Row Level Security
ALTER TABLE public.vapi_calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vapi_assistants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vapi_chat_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vapi_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vapi_phone_numbers ENABLE ROW LEVEL SECURITY;

-- Create RLS policies (allow all for now)
CREATE POLICY "Allow all operations on vapi_calls" ON public.vapi_calls FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on vapi_assistants" ON public.vapi_assistants FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on vapi_chat_logs" ON public.vapi_chat_logs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on vapi_campaigns" ON public.vapi_campaigns FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on vapi_phone_numbers" ON public.vapi_phone_numbers FOR ALL USING (true) WITH CHECK (true);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_vapi_calls_created_at ON public.vapi_calls(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_vapi_calls_assistant_id ON public.vapi_calls(assistant_id);
CREATE INDEX IF NOT EXISTS idx_vapi_calls_status ON public.vapi_calls(status);
CREATE INDEX IF NOT EXISTS idx_vapi_assistants_org_id ON public.vapi_assistants(org_id);
CREATE INDEX IF NOT EXISTS idx_vapi_campaigns_status ON public.vapi_campaigns(status);