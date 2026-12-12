
-- Create storage bucket for encrypted attachments
INSERT INTO storage.buckets (id, name, public) VALUES ('encrypted-attachments', 'encrypted-attachments', true);

-- Create email_attachments table
CREATE TABLE public.email_attachments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email_id UUID REFERENCES public.emails(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL,
  file_name TEXT NOT NULL,
  file_size BIGINT NOT NULL,
  file_type TEXT NOT NULL,
  storage_path TEXT NOT NULL,
  integrity_hash TEXT NOT NULL,
  encryption_algorithm TEXT NOT NULL DEFAULT 'KYBER-1024',
  is_verified BOOLEAN DEFAULT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.email_attachments ENABLE ROW LEVEL SECURITY;

-- Users can insert attachments they send
CREATE POLICY "Users can insert their own attachments"
  ON public.email_attachments FOR INSERT
  WITH CHECK (auth.uid() = sender_id);

-- Users can view attachments for emails they sent or received
CREATE POLICY "Users can view attachments for their emails"
  ON public.email_attachments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.emails
      WHERE emails.id = email_attachments.email_id
      AND (emails.sender_id = auth.uid() OR emails.receiver_id = auth.uid())
    )
  );

-- Storage policies for encrypted-attachments bucket
CREATE POLICY "Authenticated users can upload attachments"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'encrypted-attachments');

CREATE POLICY "Authenticated users can read attachments"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'encrypted-attachments');
