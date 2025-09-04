-- Add organization_name column to vapi_api_keys table
ALTER TABLE public.vapi_api_keys 
ADD COLUMN organization_name text;