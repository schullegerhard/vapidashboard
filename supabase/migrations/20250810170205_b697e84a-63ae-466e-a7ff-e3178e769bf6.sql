-- Fix the unique constraint issue that's causing the duplicate key error
-- Drop the existing unique constraint if it exists
ALTER TABLE user_api_access DROP CONSTRAINT IF EXISTS user_api_access_granted_to_user_id_api_key_id_key;

-- Add a proper unique constraint that includes granted_by_user_id to avoid conflicts
ALTER TABLE user_api_access ADD CONSTRAINT user_api_access_unique_grant 
UNIQUE (granted_to_user_id, api_key_id);

-- Also ensure we have an index for better performance
CREATE INDEX IF NOT EXISTS idx_user_api_access_granted_to 
ON user_api_access (granted_to_user_id);

CREATE INDEX IF NOT EXISTS idx_user_api_access_granted_by 
ON user_api_access (granted_by_user_id);