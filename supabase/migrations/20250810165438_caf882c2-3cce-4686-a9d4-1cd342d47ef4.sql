-- Fix RLS policy for user_api_access to allow admins to view all grants
DROP POLICY IF EXISTS "Users can view access grants they made or received" ON user_api_access;

CREATE POLICY "Users can view access grants they made or received" 
ON user_api_access 
FOR SELECT 
USING (
  (auth.uid() = granted_by_user_id) 
  OR (auth.uid() = granted_to_user_id) 
  OR is_current_user_admin()
);

-- Also ensure admins can view all API keys  
DROP POLICY IF EXISTS "Users can view their own API key" ON vapi_api_keys;

CREATE POLICY "Users can view their own API key" 
ON vapi_api_keys 
FOR SELECT 
USING (
  (auth.uid() = user_id) 
  OR is_current_user_admin()
);