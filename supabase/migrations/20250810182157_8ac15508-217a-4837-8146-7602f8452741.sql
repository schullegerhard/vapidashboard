-- Fix column name mismatch - rename granted_by to granted_by_user_id
ALTER TABLE public.user_api_access 
RENAME COLUMN granted_by TO granted_by_user_id;