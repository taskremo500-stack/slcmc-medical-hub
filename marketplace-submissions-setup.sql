-- SLCMC Medical Hub: student Marketplace photo submissions
-- Run once in Supabase Dashboard > SQL Editor > New query.
-- Submitted photos are publicly readable by URL so the administrator can open
-- them from WhatsApp. They are NOT published as Marketplace listings automatically.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'marketplace-submissions',
  'marketplace-submissions',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Students may upload new objects only inside the submissions/ folder.
-- No public update or delete permission is granted.
drop policy if exists "Students upload marketplace submission photos" on storage.objects;
create policy "Students upload marketplace submission photos"
on storage.objects
for insert
to anon, authenticated
with check (
  bucket_id = 'marketplace-submissions'
  and (storage.foldername(name))[1] = 'submissions'
);

-- WhatsApp recipients need to be able to open the photo link.
drop policy if exists "Marketplace submission photos readable by link" on storage.objects;
create policy "Marketplace submission photos readable by link"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'marketplace-submissions');

-- Only the SLCMC administrator can remove submitted photos.
drop policy if exists "SLCMC admin deletes marketplace submission photos" on storage.objects;
create policy "SLCMC admin deletes marketplace submission photos"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'marketplace-submissions'
  and auth.uid() = '2199a523-73cc-427f-9b22-71f408e41802'::uuid
);
