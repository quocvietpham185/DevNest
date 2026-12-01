-- DevNest — security fixes + catch-up migration (2026-11-15)
--
-- Brings a database created from an OLDER schema.sql up to date and fixes
-- several RLS holes. Safe to run more than once. Run it in the Supabase SQL
-- Editor. (A fresh install from the current schema.sql already has all of this.)
--
-- Fixes:
--   1. "authors write own posts/projects/repos/questions" compared `c.id = id`,
--      which resolves to `c.id = c.id` (always true) — anyone who had authored
--      one item could edit or delete everybody's content.
--   2. Supabase grants table-wide UPDATE to `authenticated` by default, so the
--      column-level grant on profiles did not protect `role` / `is_banned`:
--      users could make themselves admin or lift their own ban.
--   3. Any answerer could set is_accepted_answer on their own comment, and the
--      asker could rewrite other people's answers. Best answer now goes
--      through the atomic, checked public.accept_answer() function.
--   4. Draft posts were publicly readable. New content_items.is_draft column
--      (kept in sync from posts.published) is filtered by RLS.
--   5. Banned users could still like / bookmark / follow.
--   6. GitHub sign-up failed when the GitHub username was already taken.
--   7. Missing pieces on older databases: profiles.role / is_banned, the
--      reports table, admin functions, Phase 2 GitHub columns, and the anon
--      SELECT grants on likes/comments/follows (logged-out visitors got 401).

-- ---------------------------------------------------------------------------
-- 1. Columns and tables older databases are missing
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists company text,
  add column if not exists location text,
  add column if not exists followers_count integer default 0,
  add column if not exists following_count integer default 0,
  add column if not exists public_repos_count integer default 0,
  add column if not exists github_synced_at timestamptz,
  add column if not exists pinned_repos jsonb default '[]'::jsonb,
  add column if not exists github_activity jsonb default '[]'::jsonb,
  add column if not exists role text not null default 'user',
  add column if not exists is_banned boolean not null default false,
  add column if not exists banned_reason text;

do $$ begin
  alter table public.profiles add constraint profiles_role_check check (role in ('user', 'admin'));
exception when duplicate_object then null;
end $$;

alter table public.repos
  add column if not exists metadata_fetched_at timestamptz not null default now(),
  add column if not exists readme_markdown text,
  add column if not exists readme_fetched_at timestamptz,
  add column if not exists last_synced_at timestamptz default now();

alter table public.comments
  add column if not exists is_accepted_answer boolean not null default false;

alter table public.content_items
  add column if not exists is_draft boolean not null default false;

update public.content_items c
set is_draft = not p.published
from public.posts p
where p.id = c.id and c.is_draft is distinct from (not p.published);

create index if not exists content_items_feed_idx on public.content_items (is_draft, created_at desc);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null references public.content_items (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 500),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  unique (content_id, reporter_id)
);
create index if not exists reports_status_idx on public.reports (status, created_at desc);

-- ---------------------------------------------------------------------------
-- 2. Functions
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.set_user_role(target_user uuid, new_role text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only admins can change roles'; end if;
  if target_user = auth.uid() then raise exception 'You cannot change your own role'; end if;
  if new_role not in ('user', 'admin') then raise exception 'Invalid role'; end if;
  update public.profiles set role = new_role where id = target_user;
end;
$$;

create or replace function public.is_banned()
returns boolean language sql stable security definer set search_path = public as $$
  select coalesce((select is_banned from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.set_user_banned(target_user uuid, banned boolean, reason text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'Only admins can ban users'; end if;
  if target_user = auth.uid() then raise exception 'You cannot ban yourself'; end if;
  if exists (select 1 from public.profiles where id = target_user and role = 'admin') then
    raise exception 'Demote this admin before banning';
  end if;
  update public.profiles
  set is_banned = banned,
      banned_reason = case when banned then nullif(trim(reason), '') else null end
  where id = target_user;
end;
$$;

-- Only the asker may accept; comments and question status change together.
create or replace function public.accept_answer(p_question uuid, p_comment uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  if public.is_banned() then raise exception 'Banned accounts cannot accept answers'; end if;
  if not exists (
    select 1 from public.content_items
    where id = p_question and kind = 'question' and author_id = auth.uid()
  ) then
    raise exception 'Only the person who asked can accept an answer';
  end if;
  if not exists (select 1 from public.comments where id = p_comment and content_id = p_question) then
    raise exception 'That answer does not belong to this question';
  end if;

  update public.comments
  set is_accepted_answer = (id = p_comment)
  where content_id = p_question and (is_accepted_answer or id = p_comment);

  update public.questions
  set status = 'resolved', accepted_comment_id = p_comment
  where id = p_question;
end;
$$;

revoke all on function public.set_user_role(uuid, text) from public, anon;
revoke all on function public.set_user_banned(uuid, boolean, text) from public, anon;
revoke all on function public.accept_answer(uuid, uuid) from public, anon;
grant execute on function public.set_user_role(uuid, text) to authenticated;
grant execute on function public.set_user_banned(uuid, boolean, text) to authenticated;
grant execute on function public.accept_answer(uuid, uuid) to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_banned() to authenticated;

-- Keep content_items.is_draft in sync with posts.published.
create or replace function public.sync_post_draft_flag()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.content_items
  set is_draft = not new.published
  where id = new.id and is_draft is distinct from (not new.published);
  return new;
end;
$$;

drop trigger if exists posts_draft_sync on public.posts;
create trigger posts_draft_sync
  after insert or update of published on public.posts
  for each row execute function public.sync_post_draft_flag();

-- A GitHub username that an email user already claimed no longer breaks sign-up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  base_name text := coalesce(new.raw_user_meta_data ->> 'user_name', 'user_' || substr(new.id::text, 1, 8));
  final_name text := base_name;
begin
  if exists (select 1 from public.profiles where username = final_name) then
    final_name := base_name || '_' || substr(new.id::text, 1, 6);
  end if;
  insert into public.profiles (id, username, github_username, avatar_url)
  values (
    new.id,
    final_name,
    new.raw_user_meta_data ->> 'user_name',
    new.raw_user_meta_data ->> 'avatar_url'
  );
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Grants (revoke Supabase's broad defaults first, then grant precisely)
-- ---------------------------------------------------------------------------
alter table public.reports enable row level security;

revoke insert, update, delete, truncate on all tables in schema public from anon;
revoke truncate on all tables in schema public from authenticated;

grant usage on schema public to anon, authenticated;
grant select on public.content_items, public.profiles, public.tags,
  public.content_tags, public.posts, public.projects, public.repos,
  public.questions, public.likes, public.comments, public.user_follows,
  public.tag_follows to anon, authenticated;
grant select on public.bookmarks to authenticated;
grant insert, update, delete on public.content_items, public.content_tags,
  public.posts, public.projects, public.repos to authenticated;
grant insert, delete on public.questions to authenticated;
grant insert, delete on public.likes, public.comments, public.bookmarks,
  public.user_follows, public.tag_follows to authenticated;
grant insert on public.tags to authenticated;
grant select, insert on public.reports to authenticated;

-- Column-level UPDATE only works once the table-level privilege is gone.
revoke update on public.profiles from authenticated;
grant insert on public.profiles to authenticated;
grant update (username, github_username, avatar_url, bio) on public.profiles to authenticated;

revoke update on public.comments from authenticated;
grant update (body) on public.comments to authenticated;

-- accepted_comment_id is set only by accept_answer().
revoke update on public.questions from authenticated;
grant update (body_markdown, status) on public.questions to authenticated;

revoke update on public.reports from authenticated;
grant update (status) on public.reports to authenticated;

revoke update on public.likes, public.bookmarks, public.user_follows, public.tag_follows from authenticated;

-- ---------------------------------------------------------------------------
-- 4. Policies
-- ---------------------------------------------------------------------------
drop policy if exists "users update own profile" on public.profiles;
create policy "users update own profile" on public.profiles for update
  using (auth.uid() = id) with check (auth.uid() = id);

-- Drafts are visible only to their author.
drop policy if exists "content is publicly readable" on public.content_items;
create policy "content is publicly readable" on public.content_items for select
  using (not is_draft or author_id = auth.uid());

-- Child rows are readable exactly when their parent content_items row is.
drop policy if exists "posts are publicly readable" on public.posts;
create policy "posts are publicly readable" on public.posts for select
  using (exists (select 1 from public.content_items c where c.id = posts.id));

drop policy if exists "authors write own posts" on public.posts;
create policy "authors write own posts" on public.posts for all
  using (exists (select 1 from public.content_items c where c.id = posts.id and c.author_id = auth.uid()) and not public.is_banned())
  with check (exists (select 1 from public.content_items c where c.id = posts.id and c.author_id = auth.uid()) and not public.is_banned());

drop policy if exists "authors write own projects" on public.projects;
create policy "authors write own projects" on public.projects for all
  using (exists (select 1 from public.content_items c where c.id = projects.id and c.author_id = auth.uid()) and not public.is_banned())
  with check (exists (select 1 from public.content_items c where c.id = projects.id and c.author_id = auth.uid()) and not public.is_banned());

drop policy if exists "authors write own repos" on public.repos;
create policy "authors write own repos" on public.repos for all
  using (exists (select 1 from public.content_items c where c.id = repos.id and c.author_id = auth.uid()) and not public.is_banned())
  with check (exists (select 1 from public.content_items c where c.id = repos.id and c.author_id = auth.uid()) and not public.is_banned());

drop policy if exists "authors write own questions" on public.questions;
create policy "authors write own questions" on public.questions for all
  using (exists (select 1 from public.content_items c where c.id = questions.id and c.author_id = auth.uid()) and not public.is_banned())
  with check (exists (select 1 from public.content_items c where c.id = questions.id and c.author_id = auth.uid()) and not public.is_banned());

drop policy if exists "authors create own content" on public.content_items;
create policy "authors create own content" on public.content_items for insert to authenticated
  with check (auth.uid() = author_id and not public.is_banned());

drop policy if exists "authors update own content" on public.content_items;
create policy "authors update own content" on public.content_items for update
  using (auth.uid() = author_id and not public.is_banned())
  with check (auth.uid() = author_id and not public.is_banned());

drop policy if exists "authors delete own content" on public.content_items;
create policy "authors delete own content" on public.content_items for delete using (auth.uid() = author_id);

drop policy if exists "admins delete any content" on public.content_items;
create policy "admins delete any content" on public.content_items for delete to authenticated using (public.is_admin());

drop policy if exists "authors tag own content" on public.content_tags;
create policy "authors tag own content" on public.content_tags for insert to authenticated
  with check (exists (select 1 from public.content_items c where c.id = content_tags.content_id and c.author_id = auth.uid()) and not public.is_banned());

drop policy if exists "authors untag own content" on public.content_tags;
create policy "authors untag own content" on public.content_tags for delete to authenticated
  using (exists (select 1 from public.content_items c where c.id = content_tags.content_id and c.author_id = auth.uid()));

-- Comments: authors edit only their own text; best answer goes through accept_answer().
drop policy if exists "question owners mark accepted answer" on public.comments;
drop policy if exists "comments are publicly readable" on public.comments;
create policy "comments are publicly readable" on public.comments for select using (true);
drop policy if exists "authenticated users create comments" on public.comments;
create policy "authenticated users create comments" on public.comments for insert to authenticated
  with check (auth.uid() = author_id and not public.is_banned());
drop policy if exists "authors manage own comments" on public.comments;
create policy "authors manage own comments" on public.comments for update
  using (auth.uid() = author_id and not public.is_banned())
  with check (auth.uid() = author_id and not public.is_banned());
drop policy if exists "authors delete own comments" on public.comments;
create policy "authors delete own comments" on public.comments for delete using (auth.uid() = author_id);
drop policy if exists "admins delete any comment" on public.comments;
create policy "admins delete any comment" on public.comments for delete to authenticated using (public.is_admin());

-- Social: banned users can undo (delete) but not add.
drop policy if exists "likes are publicly readable" on public.likes;
create policy "likes are publicly readable" on public.likes for select using (true);
drop policy if exists "users manage own likes" on public.likes;
create policy "users manage own likes" on public.likes for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id and not public.is_banned());

drop policy if exists "users see own bookmarks" on public.bookmarks;
create policy "users see own bookmarks" on public.bookmarks for select using (auth.uid() = user_id);
drop policy if exists "users manage own bookmarks" on public.bookmarks;
create policy "users manage own bookmarks" on public.bookmarks for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id and not public.is_banned());

drop policy if exists "follows are publicly readable" on public.user_follows;
create policy "follows are publicly readable" on public.user_follows for select using (true);
drop policy if exists "users manage own follows" on public.user_follows;
create policy "users manage own follows" on public.user_follows for all
  using (auth.uid() = follower_id) with check (auth.uid() = follower_id and not public.is_banned());

drop policy if exists "tag follows are publicly readable" on public.tag_follows;
create policy "tag follows are publicly readable" on public.tag_follows for select using (true);
drop policy if exists "users manage own tag follows" on public.tag_follows;
create policy "users manage own tag follows" on public.tag_follows for all
  using (auth.uid() = user_id) with check (auth.uid() = user_id and not public.is_banned());

-- Reports
drop policy if exists "users file reports as themselves" on public.reports;
create policy "users file reports as themselves" on public.reports for insert to authenticated
  with check (auth.uid() = reporter_id and not public.is_banned());
drop policy if exists "admins read reports" on public.reports;
create policy "admins read reports" on public.reports for select to authenticated using (public.is_admin());
drop policy if exists "admins update reports" on public.reports;
create policy "admins update reports" on public.reports for update to authenticated using (public.is_admin());

-- Make PostgREST pick up the new columns/functions immediately.
notify pgrst, 'reload schema';
