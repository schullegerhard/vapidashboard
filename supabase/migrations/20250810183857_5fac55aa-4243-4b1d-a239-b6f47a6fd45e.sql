-- Add api_key and organization_name columns to user_api_access table
ALTER TABLE public.user_api_access 
ADD COLUMN api_key TEXT,
ADD COLUMN organization_name TEXT;