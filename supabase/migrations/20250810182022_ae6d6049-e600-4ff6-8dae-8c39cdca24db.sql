-- Create user_api_access table for granting API key access to users
CREATE TABLE IF NOT EXISTS public.user_api_access (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  api_key_id UUID NOT NULL REFERENCES public.vapi_api_keys(id) ON DELETE CASCADE,
  granted_by UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, api_key_id)
);

-- Enable Row Level Security
ALTER TABLE public.user_api_access ENABLE ROW LEVEL SECURITY;

-- Create policies for user_api_access
CREATE POLICY "Admins can view all user API access" 
ON public.user_api_access 
FOR SELECT 
USING (is_current_user_admin());

CREATE POLICY "Users can view their own API access" 
ON public.user_api_access 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Admins can grant API access" 
ON public.user_api_access 
FOR INSERT 
WITH CHECK (is_current_user_admin());

CREATE POLICY "Admins can revoke API access" 
ON public.user_api_access 
FOR DELETE 
USING (is_current_user_admin());

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_user_api_access_updated_at
BEFORE UPDATE ON public.user_api_access
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();