
CREATE TABLE public.isolation_scans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  target_name text NOT NULL,
  target_type text NOT NULL DEFAULT 'file',
  target_size text,
  target_origin text,
  verdict text NOT NULL DEFAULT 'safe',
  phase text NOT NULL DEFAULT 'complete',
  logs jsonb DEFAULT '[]'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.isolation_scans ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own scans" ON public.isolation_scans FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own scans" ON public.isolation_scans FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own scans" ON public.isolation_scans FOR DELETE TO authenticated USING (auth.uid() = user_id);
