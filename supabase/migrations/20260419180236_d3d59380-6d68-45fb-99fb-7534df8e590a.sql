-- Replace broad SELECT with a no-listing policy.
-- Public URLs (getPublicUrl) still work because they bypass storage.objects RLS;
-- this only blocks anonymous LIST queries against the bucket.
DROP POLICY IF EXISTS "Public can view campus images" ON storage.objects;

CREATE POLICY "Owners can list their campus images"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'campus-images' AND auth.uid() = owner);