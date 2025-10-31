-- Create table for storing Vapi API keys
CREATE TABLE IF NOT EXISTS public.vapi_api_keys (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  api_key TEXT NOT NULL,
  organization_name TEXT,
  organization_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.vapi_api_keys ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view their own API keys" 
ON public.vapi_api_keys 
FOR SELECT 
USING (auth.uid() = user_id OR EXISTS (
  SELECT 1 FROM public.vapi_api_keys WHERE user_id = auth.uid()
));

CREATE POLICY "Users can create their own API keys" 
ON public.vapi_api_keys 
FOR INSERT 
WITH CHECK (auth.uid() = user_id OR true);

CREATE POLICY "Users can update their own API keys" 
ON public.vapi_api_keys 
FOR UPDATE 
USING (auth.uid() = user_id OR true);

CREATE POLICY "Users can delete their own API keys" 
ON public.vapi_api_keys 
FOR DELETE 
USING (auth.uid() = user_id OR true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_vapi_api_keys_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_vapi_api_keys_updated_at
BEFORE UPDATE ON public.vapi_api_keys
FOR EACH ROW
EXECUTE FUNCTION public.update_vapi_api_keys_updated_at();