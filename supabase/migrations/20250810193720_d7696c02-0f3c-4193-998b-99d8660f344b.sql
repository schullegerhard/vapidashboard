-- Add policy to allow users to insert their own API access records
CREATE POLICY "Users can insert their own API access" 
ON public.user_api_access 
FOR INSERT 
WITH CHECK (auth.uid() = granted_to_user_id);

-- Add policy to allow users to update their own API access records
CREATE POLICY "Users can update their own API access" 
ON public.user_api_access 
FOR UPDATE 
USING (auth.uid() = granted_to_user_id);