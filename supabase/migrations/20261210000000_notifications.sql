-- Notifications are written by database triggers and visible only to recipients.
begin;

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  actor_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('comment', 'answer', 'follow')),
  content_id uuid references public.content_items (id) on delete cascade,
  comment_id uuid unique references public.comments (id) on delete cascade,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check (recipient_id <> actor_id),
  check ((kind = 'follow' and content_id is null and comment_id is null)
    or (kind in ('comment', 'answer') and content_id is not null and comment_id is not null))
);

create index if not exists notifications_inbox_idx
  on public.notifications (recipient_id, created_at desc, id desc);
create index if not exists notifications_unread_idx
  on public.notifications (recipient_id) where read_at is null;
-- Repeated unfollow/follow cycles should not flood the recipient.
create unique index if not exists notifications_follow_once_idx
  on public.notifications (recipient_id, actor_id) where kind = 'follow';

alter table public.notifications enable row level security;
revoke all on table public.notifications from public, anon, authenticated;
grant select, update (read_at) on public.notifications to authenticated;

drop policy if exists "recipients read own notifications" on public.notifications;
create policy "recipients read own notifications" on public.notifications for select to authenticated
  using ((select auth.uid()) = recipient_id);

drop policy if exists "recipients mark own notifications read" on public.notifications;
create policy "recipients mark own notifications read" on public.notifications for update to authenticated
  using ((select auth.uid()) = recipient_id)
  with check ((select auth.uid()) = recipient_id);

create or replace function public.notify_new_comment()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (recipient_id, actor_id, kind, content_id, comment_id)
  select item.author_id, new.author_id,
    case when item.kind = 'question' then 'answer' else 'comment' end,
    item.id, new.id
  from public.content_items item
  where item.id = new.content_id and not item.is_draft and item.author_id <> new.author_id;
  return new;
end;
$$;

create or replace function public.notify_new_follow()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (recipient_id, actor_id, kind)
  values (new.followee_id, new.follower_id, 'follow')
  on conflict (recipient_id, actor_id) where kind = 'follow' do nothing;
  return new;
end;
$$;

revoke execute on function public.notify_new_comment() from public, anon, authenticated;
revoke execute on function public.notify_new_follow() from public, anon, authenticated;

drop trigger if exists notify_new_comment on public.comments;
create trigger notify_new_comment after insert on public.comments
  for each row execute function public.notify_new_comment();

drop trigger if exists notify_new_follow on public.user_follows;
create trigger notify_new_follow after insert on public.user_follows
  for each row execute function public.notify_new_follow();

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
    )
  then
    alter publication supabase_realtime add table public.notifications;
  end if;
end;
$$;

commit;
