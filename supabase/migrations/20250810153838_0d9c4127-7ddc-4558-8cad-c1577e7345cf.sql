-- Drop the unique constraint that prevents users from having multiple API keys/organizations
ALTER TABLE public.vapi_api_keys 
DROP CONSTRAINT IF EXISTS unique_user_api_key;

-- Also drop any other unique constraints that might exist on user_id
ALTER TABLE public.vapi_api_keys 
DROP CONSTRAINT IF EXISTS vapi_api_keys_user_id_key;