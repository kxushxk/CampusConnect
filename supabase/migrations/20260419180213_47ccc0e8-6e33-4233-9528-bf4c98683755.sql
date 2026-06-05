-- Create public bucket for campus images
INSERT INTO storage.buckets (id, name, public)
VALUES ('campus-images', 'campus-images', true)
ON CONFLICT (id) DO NOTHING;

-- Anyone can view images
CREATE POLICY "Public can view campus images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'campus-images');

-- Authenticated users can upload (any path within the bucket)
CREATE POLICY "Authenticated users can upload campus images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'campus-images' AND auth.uid() = owner);

-- Users can update their own uploads
CREATE POLICY "Users can update their own campus images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'campus-images' AND auth.uid() = owner);

-- Users can delete their own uploads
CREATE POLICY "Users can delete their own campus images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'campus-images' AND auth.uid() = owner);