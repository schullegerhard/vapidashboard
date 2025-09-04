-- Update RLS policies to use the correct column names
DROP POLICY IF EXISTS "Users can view their own API access" ON public.user_api_access;

CREATE POLICY "Users can view their own API access" 
ON public.user_api_access 
FOR SELECT 
USING (auth.uid() = granted_to_user_id);