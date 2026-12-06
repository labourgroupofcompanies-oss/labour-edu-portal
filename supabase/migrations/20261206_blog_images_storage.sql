-- =============================================================================
-- Migration: 20261206_blog_images_storage
-- Purpose  : Create a public Supabase Storage bucket ("blog-images") so blog
--            cover images and inline article images are stored as lightweight
--            compressed WebP files (never base64) and readable across all
--            portals (Admin, School, Parent, and Public Blog).
-- =============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'blog-images',
  'blog-images',
  true,
  5242880, -- 5 MB max per compressed upload
  ARRAY['image/webp', 'image/jpeg', 'image/png', 'image/gif', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE
SET
  public = true,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public read access so every app/section reading blog_posts can display images
DROP POLICY IF EXISTS "Public read blog images" ON storage.objects;
CREATE POLICY "Public read blog images"
  ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'blog-images');

-- Authenticated users (Platform Admins / Editors) can upload blog images
DROP POLICY IF EXISTS "Authenticated upload blog images" ON storage.objects;
CREATE POLICY "Authenticated upload blog images"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'blog-images');

-- Authenticated users can update/replace blog images
DROP POLICY IF EXISTS "Authenticated update blog images" ON storage.objects;
CREATE POLICY "Authenticated update blog images"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'blog-images')
  WITH CHECK (bucket_id = 'blog-images');

-- Authenticated users can delete blog images
DROP POLICY IF EXISTS "Authenticated delete blog images" ON storage.objects;
CREATE POLICY "Authenticated delete blog images"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'blog-images');
