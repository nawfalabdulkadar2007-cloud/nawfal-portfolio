-- Safe, non-destructive SQL migration for Portfolio Certificates Storage
-- Purpose: Allow PNG, JPEG, and WebP certificate images in addition to PDFs
-- inside the existing `certificate-pdfs` Storage bucket.
--
-- Review and run this in the Supabase SQL Editor BEFORE importing the 7
-- original PNG certificates if the `certificate-pdfs` bucket currently
-- restricts `allowed_mime_types` to `application/pdf` only.

UPDATE storage.buckets
SET allowed_mime_types = ARRAY[
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp'
]
WHERE id = 'certificate-pdfs'
  AND allowed_mime_types IS NOT NULL
  AND NOT (allowed_mime_types @> ARRAY['image/png', 'image/jpeg', 'image/webp']);
