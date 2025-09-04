-- Fix the function to set search_path for security
CREATE OR REPLACE FUNCTION public.set_active_api_key()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $$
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
$$;