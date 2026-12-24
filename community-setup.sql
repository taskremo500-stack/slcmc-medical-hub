-- SLCMC Medical Hub: unified academic community chat
-- Run this script once in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.community_messages (
  id uuid primary key default gen_random_uuid(),
  sender_name text not null default 'SLCMC Student' check (char_length(sender_name) <= 40),
  message_text text not null default '' check (char_length(message_text) <= 2000),
  voice_path text,
  created_at timestamptz not null default now(),
  constraint community_message_has_content check (
    char_length(trim(message_text)) > 0 or voice_path is not null
  )
);

create table if not exists public.community_reports (
  id uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.community_messages(id) on delete cascade,
  reason text not null check (char_length(reason) between 1 and 500),
  created_at timestamptz not null default now()
);

alter table public.community_messages enable row level security;
alter table public.community_reports enable row level security;

grant select, insert on public.community_messages to anon, authenticated;
grant insert on public.community_reports to anon, authenticated;

drop policy if exists "Community messages are readable by everyone" on public.community_messages;
create policy "Community messages are readable by everyone"
on public.community_messages for select to anon, authenticated using (true);

drop policy if exists "Students can post community messages" on public.community_messages;
create policy "Students can post community messages"
on public.community_messages for insert to anon, authenticated
with check (
  char_length(sender_name) <= 40
  and char_length(message_text) <= 2000
  and (char_length(trim(message_text)) > 0 or voice_path is not null)
  and (voice_path is null or voice_path like 'voice/%')
);

drop policy if exists "Students can report community messages" on public.community_reports;
create policy "Students can report community messages"
on public.community_reports for insert to anon, authenticated
with check (char_length(reason) between 1 and 500);

-- Public audio playback; only uploads into the voice/ folder are permitted.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('community-voice-notes', 'community-voice-notes', true, 15728640,
        array['audio/mpeg','audio/mp4','audio/aac','audio/wav','audio/ogg','audio/webm','audio/x-m4a'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Community voice notes are publicly readable" on storage.objects;
create policy "Community voice notes are publicly readable"
on storage.objects for select to anon, authenticated
using (bucket_id = 'community-voice-notes');

drop policy if exists "Students can upload community voice notes" on storage.objects;
create policy "Students can upload community voice notes"
on storage.objects for insert to anon, authenticated
with check (
  bucket_id = 'community-voice-notes'
  and (storage.foldername(name))[1] = 'voice'
);

-- Enable live updates for new messages. Safe to run more than once.
do $$
begin
  alter publication supabase_realtime add table public.community_messages;
exception
  when duplicate_object then null;
  when undefined_object then
    raise notice 'supabase_realtime publication is unavailable; live updates can be enabled later.';
end $$;
