CREATE POLICY "Users can delete their own security events"
ON public.security_events
FOR DELETE
TO authenticated
USING (auth.uid() = user_id);