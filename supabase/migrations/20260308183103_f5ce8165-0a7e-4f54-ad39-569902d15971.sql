CREATE POLICY "Users can delete emails they received"
ON public.emails
FOR DELETE
TO authenticated
USING (auth.uid() = receiver_id);