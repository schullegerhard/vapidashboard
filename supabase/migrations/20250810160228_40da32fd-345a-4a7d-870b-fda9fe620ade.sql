-- Create table for managing user API key access grants
CREATE TABLE public.user_api_access (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  granted_by_user_id UUID NOT NULL,
  granted_to_user_id UUID NOT NULL,
  api_key_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(granted_to_user_id, api_key_id)
);

-- Enable Row Level Security
ALTER TABLE public.user_api_access ENABLE ROW LEVEL SECURITY;

-- Create policies for user access
CREATE POLICY "Users can view access grants they made or received" 
ON public.user_api_access 
FOR SELECT 
USING (auth.uid() = granted_by_user_id OR auth.uid() = granted_to_user_id);

CREATE POLICY "Admins can create access grants" 
ON public.user_api_access 
FOR INSERT 
WITH CHECK (
  auth.uid() = granted_by_user_id AND 
  EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE user_id = auth.uid() AND is_admin = true
  )
);

CREATE POLICY "Users can delete access grants they made" 
ON public.user_api_access 
FOR DELETE 
USING (auth.uid() = granted_by_user_id);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_user_api_access_updated_at
BEFORE UPDATE ON public.user_api_access
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();