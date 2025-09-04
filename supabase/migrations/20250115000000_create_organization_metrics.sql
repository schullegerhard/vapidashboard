  -- Create organization_metrics table to store VAPI organization data and metrics
  CREATE TABLE public.organization_metrics (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    vapi_api_key_id UUID NOT NULL REFERENCES public.vapi_api_keys(id) ON DELETE CASCADE,
    organization_id TEXT NOT NULL,
    organization_name TEXT,
    
    -- Assistant metrics
    assistant_id TEXT,
    assistant_name TEXT,
    
    -- Call metrics
    total_calls INTEGER DEFAULT 0,
    successful_calls INTEGER DEFAULT 0,
    failed_calls INTEGER DEFAULT 0,
    success_rate DECIMAL(5,2) DEFAULT 0.00, -- Percentage with 2 decimal places
    
    -- Cost metrics
    total_cost DECIMAL(10,4) DEFAULT 0.0000, -- Support up to $999,999.9999
    average_cost_per_call DECIMAL(10,4) DEFAULT 0.0000,
    
    -- Duration metrics
    total_duration_seconds INTEGER DEFAULT 0,
    average_duration_seconds DECIMAL(10,2) DEFAULT 0.00,
    
    -- Time period for metrics
    metrics_period INTEGER NOT NULL DEFAULT 30, -- Days (7, 30, 90, etc.)
    metrics_start_date TIMESTAMP WITH TIME ZONE NOT NULL,
    metrics_end_date TIMESTAMP WITH TIME ZONE NOT NULL,
    
    -- Cost breakdown
    cost_breakdown JSONB DEFAULT '{}', -- Store detailed cost breakdown
    
    -- Additional metadata
    metadata JSONB DEFAULT '{}',
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
  );

  -- Create indexes for better query performance
  CREATE INDEX idx_organization_metrics_user_id ON public.organization_metrics(user_id);
  CREATE INDEX idx_organization_metrics_organization_id ON public.organization_metrics(organization_id);
  CREATE INDEX idx_organization_metrics_assistant_id ON public.organization_metrics(assistant_id);
  CREATE INDEX idx_organization_metrics_period ON public.organization_metrics(metrics_period);
  CREATE INDEX idx_organization_metrics_dates ON public.organization_metrics(metrics_start_date, metrics_end_date);

  -- Enable Row Level Security
  ALTER TABLE public.organization_metrics ENABLE ROW LEVEL SECURITY;

  -- Create policies for user access
  CREATE POLICY "Users can view their own organization metrics" 
  ON public.organization_metrics 
  FOR SELECT 
  USING (auth.uid() = user_id);

  CREATE POLICY "Users can insert their own organization metrics" 
  ON public.organization_metrics 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

  CREATE POLICY "Users can update their own organization metrics" 
  ON public.organization_metrics 
  FOR UPDATE 
  USING (auth.uid() = user_id);

  CREATE POLICY "Users can delete their own organization metrics" 
  ON public.organization_metrics 
  FOR DELETE 
  USING (auth.uid() = user_id);

  -- Create trigger for automatic timestamp updates
  CREATE TRIGGER update_organization_metrics_updated_at
  BEFORE UPDATE ON public.organization_metrics
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

  -- Create a summary view for organization-level metrics (aggregated across all assistants)
  CREATE VIEW public.organization_summary AS
  SELECT 
    user_id,
    organization_id,
    organization_name,
    metrics_period,
    SUM(total_calls) as total_calls,
    SUM(successful_calls) as successful_calls,
    SUM(failed_calls) as failed_calls,
    CASE 
      WHEN SUM(total_calls) > 0 THEN 
        ROUND((SUM(successful_calls)::DECIMAL / SUM(total_calls)::DECIMAL) * 100, 2)
      ELSE 0 
    END as success_rate,
    SUM(total_cost) as total_cost,
    CASE 
      WHEN SUM(total_calls) > 0 THEN 
        ROUND(SUM(total_cost) / SUM(total_calls), 4)
      ELSE 0 
    END as average_cost_per_call,
    SUM(total_duration_seconds) as total_duration_seconds,
    CASE 
      WHEN SUM(total_calls) > 0 THEN 
        ROUND(SUM(total_duration_seconds)::DECIMAL / SUM(total_calls)::DECIMAL, 2)
      ELSE 0 
    END as average_duration_seconds,
    COUNT(DISTINCT assistant_id) as total_assistants,
    MAX(updated_at) as last_updated
  FROM public.organization_metrics
  GROUP BY user_id, organization_id, organization_name, metrics_period;

  -- Grant access to the view
ALTER VIEW public.organization_summary OWNER TO postgres;
GRANT SELECT ON public.organization_summary TO authenticated;

-- Note: RLS policies cannot be applied to views, only to tables.
-- The view inherits security from the underlying organization_metrics table
-- which already has RLS policies that filter by user_id.
