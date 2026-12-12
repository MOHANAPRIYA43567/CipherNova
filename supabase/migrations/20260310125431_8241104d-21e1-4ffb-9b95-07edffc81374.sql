
CREATE TABLE public.trust_network (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  contact_id UUID NOT NULL,
  trust_level TEXT NOT NULL DEFAULT 'unverified',
  verified_key BOOLEAN NOT NULL DEFAULT false,
  manually_verified BOOLEAN NOT NULL DEFAULT false,
  interaction_count INTEGER NOT NULL DEFAULT 0,
  last_interaction_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, contact_id)
);

ALTER TABLE public.trust_network ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own trust network"
ON public.trust_network FOR SELECT TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own trust network"
ON public.trust_network FOR INSERT TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own trust network"
ON public.trust_network FOR UPDATE TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete from their own trust network"
ON public.trust_network FOR DELETE TO authenticated
USING (auth.uid() = user_id);
