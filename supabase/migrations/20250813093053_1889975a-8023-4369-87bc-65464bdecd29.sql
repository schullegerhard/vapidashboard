-- Create organization_user_access table
CREATE TABLE public.organization_user_access (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  email TEXT NOT NULL,
  organization_id TEXT NOT NULL,
  assistant_id TEXT NOT NULL,
  name TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.organization_user_access ENABLE ROW LEVEL SECURITY;

-- Create policies for organization_user_access
CREATE POLICY "Admins can view all organization user access" 
ON public.organization_user_access 
FOR SELECT 
USING (is_current_user_admin());

CREATE POLICY "Admins can insert organization user access" 
ON public.organization_user_access 
FOR INSERT 
WITH CHECK (is_current_user_admin());

CREATE POLICY "Admins can update organization user access" 
ON public.organization_user_access 
FOR UPDATE 
USING (is_current_user_admin());

CREATE POLICY "Admins can delete organization user access" 
ON public.organization_user_access 
FOR DELETE 
USING (is_current_user_admin());

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_organization_user_access_updated_at
BEFORE UPDATE ON public.organization_user_access
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();