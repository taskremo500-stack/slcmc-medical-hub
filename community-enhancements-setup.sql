-- SLCMC Community enhancements: PDF sharing and administrator message deletion
-- Run once in Supabase SQL Editor after community-setup.sql.

alter table public.community_messages
  add column if not exists attachment_path text,
  add column if not exists attachment_name text;

alter table public.community_messages
  drop constraint if exists community_message_has_content;
alter table public.community_messages
  add constraint community_message_has_content check (
    char_length(trim(message_text)) > 0
    or voice_path is not null
    or attachment_path is not null
  );

drop policy if exists "Students can post community messages" on public.community_messages;
create policy "Students can post community messages"
on public.community_messages for insert to anon, authenticated
with check (
  char_length(sender_name) <= 40
  and char_length(message_text) <= 2000
  and (
    char_length(trim(message_text)) > 0
    or voice_path is not null
    or attachment_path is not null
  )
  and (voice_path is null or voice_path like 'voice/%')
  and (attachment_path is null or attachment_path like 'files/%')
);

grant delete on public.community_messages to authenticated;
drop policy if exists "Only SLCMC admin can delete community messages" on public.community_messages;
create policy "Only SLCMC admin can delete community messages"
on public.community_messages for delete to authenticated
using (auth.uid() = '2199a523-73cc-427f-9b22-71f408e41802'::uuid);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('community-study-files', 'community-study-files', true, 15728640, array['application/pdf'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Community study PDFs are publicly readable" on storage.objects;
create policy "Community study PDFs are publicly readable"
on storage.objects for select to anon, authenticated
using (bucket_id = 'community-study-files');

drop policy if exists "Students can upload community study PDFs" on storage.objects;
create policy "Students can upload community study PDFs"
on storage.objects for insert to anon, authenticated
with check (
  bucket_id = 'community-study-files'
  and (storage.foldername(name))[1] = 'files'
  and lower(storage.extension(name)) = 'pdf'
);


-- Allow only the SLCMC administrator to remove stored community attachments.
drop policy if exists "Only SLCMC admin can delete community voice notes" on storage.objects;
create policy "Only SLCMC admin can delete community voice notes"
on storage.objects for delete to authenticated
using (
  bucket_id = 'community-voice-notes'
  and auth.uid() = '2199a523-73cc-427f-9b22-71f408e41802'::uuid
);

drop policy if exists "Only SLCMC admin can delete community study PDFs" on storage.objects;
create policy "Only SLCMC admin can delete community study PDFs"
on storage.objects for delete to authenticated
using (
  bucket_id = 'community-study-files'
  and auth.uid() = '2199a523-73cc-427f-9b22-71f408e41802'::uuid
);
