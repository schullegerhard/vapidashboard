-- Add INSERT policy to allow admins to grant API access to users
CREATE POLICY "Admins can grant API access to users" 
ON public.user_api_access 
FOR INSERT 
WITH CHECK (
  public.is_current_user_admin() AND 
  auth.uid() = granted_by_user_id
);