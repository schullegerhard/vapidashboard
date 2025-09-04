-- Rename 'name' column to 'assistant_name' in organization_user_access table
ALTER TABLE public.organization_user_access 
RENAME COLUMN name TO assistant_name;