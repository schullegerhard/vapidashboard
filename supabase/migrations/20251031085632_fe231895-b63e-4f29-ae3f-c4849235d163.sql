-- Drop existing policies
DROP POLICY IF EXISTS "Users can view their own API keys" ON public.vapi_api_keys;
DROP POLICY IF EXISTS "Users can create their own API keys" ON public.vapi_api_keys;
DROP POLICY IF EXISTS "Users can update their own API keys" ON public.vapi_api_keys;
DROP POLICY IF EXISTS "Users can delete their own API keys" ON public.vapi_api_keys;

-- Disable RLS for bypass authentication scenario
ALTER TABLE public.vapi_api_keys DISABLE ROW LEVEL SECURITY;

-- Create simple policies that allow all operations
-- (since we're using bypass authentication, not real Supabase auth)
ALTER TABLE public.vapi_api_keys ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all operations on vapi_api_keys"
ON public.vapi_api_keys
FOR ALL
USING (true)
WITH CHECK (true);