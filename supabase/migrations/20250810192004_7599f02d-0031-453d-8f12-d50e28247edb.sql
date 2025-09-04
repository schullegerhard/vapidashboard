-- Add active column to user_api_access table
ALTER TABLE public.user_api_access 
ADD COLUMN active boolean NOT NULL DEFAULT false;

-- Create a function to ensure only one API key is active per user
CREATE OR REPLACE FUNCTION public.set_active_api_key()
RETURNS TRIGGER AS $$
BEGIN
  -- If the new record is being set to active
  IF NEW.active = true THEN
    -- Set all other API keys for this user to inactive
    UPDATE public.user_api_access 
    SET active = false 
    WHERE granted_to_user_id = NEW.granted_to_user_id 
    AND id != NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to ensure only one active API key per user
CREATE TRIGGER ensure_one_active_api_key
  BEFORE UPDATE ON public.user_api_access
  FOR EACH ROW
  EXECUTE FUNCTION public.set_active_api_key();

-- Create an index for better performance when querying active API keys
CREATE INDEX idx_user_api_access_active ON public.user_api_access(granted_to_user_id, active) WHERE active = true;