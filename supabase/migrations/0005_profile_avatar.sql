-- ============================================================
-- Profile avatar support.
-- 1. Track the private storage object path on user_profiles.
-- 2. Provision a private `profile-photos` bucket capped at 500 KB
--    and restricted to JPEG/PNG uploads.
-- 3. Allow each authenticated user to manage only objects inside
--    their own `auth.uid()` folder.
-- ============================================================
ALTER TABLE user_profiles
  ADD COLUMN IF NOT EXISTS avatar_path TEXT;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'profile-photos',
  'profile-photos',
  FALSE,
  512000,
  ARRAY['image/jpeg', 'image/png']
)
ON CONFLICT (id) DO UPDATE
SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "profile_photos_owner_all" ON storage.objects;
CREATE POLICY "profile_photos_owner_all"
ON storage.objects
FOR ALL
TO authenticated
USING (
  bucket_id = 'profile-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
)
WITH CHECK (
  bucket_id = 'profile-photos'
  AND (storage.foldername(name))[1] = auth.uid()::text
);
