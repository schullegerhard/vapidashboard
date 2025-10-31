-- Create clients table
CREATE TABLE IF NOT EXISTS public.clients (
  client_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number VARCHAR(25) UNIQUE NOT NULL,
  full_name VARCHAR(255) NULL,
  email VARCHAR(255) UNIQUE NULL,
  first_seen TIMESTAMP NOT NULL DEFAULT now(),
  last_seen TIMESTAMP NOT NULL DEFAULT now()
);

-- Create calls table
CREATE TABLE IF NOT EXISTS public.calls (
  call_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id UUID NOT NULL,
  start_time TIMESTAMP NOT NULL DEFAULT now(),
  end_time TIMESTAMP NULL,
  duration_seconds INTEGER NULL,
  call_outcome VARCHAR(50) NULL,
  call_source VARCHAR(20) NOT NULL,
  CONSTRAINT fk_client FOREIGN KEY (client_id) REFERENCES public.clients(client_id) ON DELETE CASCADE
);

-- Create transcripts table
CREATE TABLE IF NOT EXISTS public.transcripts (
  transcript_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  call_id UUID UNIQUE NOT NULL,
  full_transcript TEXT NOT NULL,
  CONSTRAINT fk_call_transcript FOREIGN KEY (call_id) REFERENCES public.calls(call_id) ON DELETE CASCADE
);

-- Create call_analysis table
CREATE TABLE IF NOT EXISTS public.call_analysis (
  analysis_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  call_id UUID UNIQUE NOT NULL,
  sentiment_score NUMERIC(3, 2) NULL CHECK (sentiment_score >= -1 AND sentiment_score <= 1),
  sentiment_label VARCHAR(20) NULL,
  summary TEXT NULL,
  extracted_entities JSONB NULL,
  CONSTRAINT fk_call_analysis FOREIGN KEY (call_id) REFERENCES public.calls(call_id) ON DELETE CASCADE
);

-- Enable Row Level Security
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.calls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transcripts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.call_analysis ENABLE ROW LEVEL SECURITY;

-- Create RLS policies (allow all for now)
CREATE POLICY "Allow all operations on clients" ON public.clients FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on calls" ON public.calls FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on transcripts" ON public.transcripts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all operations on call_analysis" ON public.call_analysis FOR ALL USING (true) WITH CHECK (true);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_clients_phone_number ON public.clients(phone_number);
CREATE INDEX IF NOT EXISTS idx_clients_email ON public.clients(email);
CREATE INDEX IF NOT EXISTS idx_clients_last_seen ON public.clients(last_seen DESC);
CREATE INDEX IF NOT EXISTS idx_calls_client_id ON public.calls(client_id);
CREATE INDEX IF NOT EXISTS idx_calls_start_time ON public.calls(start_time DESC);
CREATE INDEX IF NOT EXISTS idx_calls_call_outcome ON public.calls(call_outcome);
CREATE INDEX IF NOT EXISTS idx_transcripts_call_id ON public.transcripts(call_id);
CREATE INDEX IF NOT EXISTS idx_call_analysis_call_id ON public.call_analysis(call_id);

-- Create trigger to update last_seen on clients when a new call is created
CREATE OR REPLACE FUNCTION update_client_last_seen()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE public.clients
  SET last_seen = NEW.start_time
  WHERE client_id = NEW.client_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_client_last_seen
AFTER INSERT ON public.calls
FOR EACH ROW
EXECUTE FUNCTION update_client_last_seen();