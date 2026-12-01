-- Run this migration in the Supabase SQL Editor to enable podcast audio uploads.
-- The existing site-content bucket and its admin/public policies are reused.
-- Safe to rerun; preserves image MIME types and increases the bucket limit to 100 MiB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-content',
  'site-content',
  true,
  104857600,
  array[
    'image/jpeg','image/png','image/webp','image/gif',
    'audio/mpeg','audio/mp4','audio/aac','audio/ogg','audio/wav','audio/webm','audio/flac'
  ]
)
on conflict (id) do update
set public = true,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;
