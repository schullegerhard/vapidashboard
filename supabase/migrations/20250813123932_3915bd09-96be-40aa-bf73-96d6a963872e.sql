-- Add foreign key relationship between feature_requests and profiles
ALTER TABLE public.feature_requests 
ADD CONSTRAINT feature_requests_user_id_fkey 
FOREIGN KEY (user_id) REFERENCES public.profiles(user_id) 
ON DELETE CASCADE;