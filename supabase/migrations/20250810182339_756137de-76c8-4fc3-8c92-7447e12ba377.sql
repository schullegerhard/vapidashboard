-- Fix column name mismatch - rename user_id to granted_to_user_id
ALTER TABLE public.user_api_access 
RENAME COLUMN user_id TO granted_to_user_id;