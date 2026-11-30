-- DevNest — initial Postgres schema (Phase 1 / MVP, see ../PRD.md and ../FEATURES.md)
--
-- Apply with:
--   npx supabase db push
-- or paste into the Supabase SQL editor.
--
-- Design: blog posts, projects and shared repos are three distinct tables
-- (different fields each), but all three point back to one `content_items`
-- row. Likes, comments, bookmarks and tags attach to `content_items`, so the
-- feed/search/social layer doesn't need to care which content type it is.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with an auth.users row, created via trigger on sign-up)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  github_username text,
  avatar_url text,
  bio text,
  company text,
  location text,
  followers_count integer default 0,
  following_count integer default 0,
  public_repos_count integer default 0,
  github_synced_at timestamptz,
  pinned_repos jsonb default '[]'::jsonb,
  github_activity jsonb default '[]'::jsonb,
  -- Changed only through public.set_user_role(); column-level grants below
  -- stop users from updating it on their own row.
  role text not null default 'user' check (role in ('user', 'admin')),
  -- Set only through public.set_user_banned(); a banned user keeps read access
  -- but every write policy below requires `not public.is_banned()`.
  is_banned boolean not null default false,
  banned_reason text,
  created_at timestamptz not null default now()
);

-- Falls back to "<name>_<id prefix>" when the GitHub username is already taken
-- (e.g. by an email user), instead of failing the sign-up.
create function public.handle_new_user()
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

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Tags
-- ---------------------------------------------------------------------------
create table public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique
);

-- ---------------------------------------------------------------------------
-- Content items — shared parent row for posts / projects / repos
-- ---------------------------------------------------------------------------
create table public.content_items (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('post', 'project', 'repo', 'question')),
  title text not null,
  -- Mirrors `not posts.published` (trigger below) so feeds and RLS can hide
  -- drafts without joining posts.
  is_draft boolean not null default false,
  search_vector tsvector,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index content_items_search_idx on public.content_items using gin (search_vector);
create index content_items_kind_idx on public.content_items (kind, created_at desc);
create index content_items_feed_idx on public.content_items (is_draft, created_at desc);

create table public.content_tags (
  content_id uuid not null references public.content_items (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (content_id, tag_id)
);

-- ---------------------------------------------------------------------------
-- Blog posts
-- ---------------------------------------------------------------------------
create table public.posts (
  id uuid primary key references public.content_items (id) on delete cascade,
  body_markdown text not null,
  cover_image_url text,
  published boolean not null default false,
  published_at timestamptz
);

-- ---------------------------------------------------------------------------
-- Project showcases
-- ---------------------------------------------------------------------------
create table public.projects (
  id uuid primary key references public.content_items (id) on delete cascade,
  description text not null,
  status text not null default 'in_progress'
    check (status in ('in_progress', 'completed', 'looking_for_collaborators')),
  repo_url text,
  demo_url text,
  cover_image_url text
);

-- ---------------------------------------------------------------------------
-- Shared repos (metadata cached from the GitHub API — see PRD.md section 6)
-- ---------------------------------------------------------------------------
create table public.repos (
  id uuid primary key references public.content_items (id) on delete cascade,
  github_url text not null unique,
  owner text not null,
  name text not null,
  description text,
  stars integer not null default 0,
  primary_language text,
  note text,
  metadata_fetched_at timestamptz not null default now(),
  readme_markdown text,
  readme_fetched_at timestamptz,
  last_synced_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- Q&A questions (comments on a question double as answers — see is_accepted
-- below; accepted_comment_id is nullable until the asker picks a best answer)
-- ---------------------------------------------------------------------------
create table public.questions (
  id uuid primary key references public.content_items (id) on delete cascade,
  body_markdown text not null,
  status text not null default 'open' check (status in ('open', 'resolved')),
  accepted_comment_id uuid
);

-- Keep content_items.search_vector in sync whenever a child row changes.
create function public.sync_content_search_vector()
returns trigger as $$
declare
  v_title text;
  v_body text;
begin
  select title into v_title from public.content_items where id = coalesce(new.id, old.id);

  -- Child tables do not share the same body column, so inspect the row as JSON
  -- instead of dereferencing fields that may not exist on the current table.
  v_body := coalesce(
    to_jsonb(new) ->> 'body_markdown',
    to_jsonb(new) ->> 'description',
    to_jsonb(new) ->> 'note',
    ''
  );

  update public.content_items
  set search_vector = setweight(to_tsvector('simple', coalesce(v_title, '')), 'A')
                    || setweight(to_tsvector('simple', coalesce(v_body, '')), 'B'),
      updated_at = now()
  where id = new.id;

  return new;
end;
$$ language plpgsql;

create trigger posts_search_sync
  after insert or update on public.posts
  for each row execute function public.sync_content_search_vector();

create trigger projects_search_sync
  after insert or update on public.projects
  for each row execute function public.sync_content_search_vector();

create trigger repos_search_sync
  after insert or update on public.repos
  for each row execute function public.sync_content_search_vector();

create trigger questions_search_sync
  after insert or update on public.questions
  for each row execute function public.sync_content_search_vector();

create function public.sync_post_draft_flag()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.content_items
  set is_draft = not new.published
  where id = new.id and is_draft is distinct from (not new.published);
  return new;
end;
$$;

create trigger posts_draft_sync
  after insert or update of published on public.posts
  for each row execute function public.sync_post_draft_flag();

-- ---------------------------------------------------------------------------
-- Social: likes, comments, bookmarks, follows
-- ---------------------------------------------------------------------------
create table public.likes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  content_id uuid not null references public.content_items (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, content_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null references public.content_items (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  body text not null,
  -- Only meaningful when the parent content_items.kind = 'question'.
  is_accepted_answer boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.questions
  add constraint questions_accepted_comment_fkey
  foreign key (accepted_comment_id) references public.comments (id) on delete set null;

create table public.bookmarks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  content_id uuid not null references public.content_items (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, content_id)
);

create table public.user_follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  followee_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);

create table public.tag_follows (
  user_id uuid not null references public.profiles (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, tag_id)
);

-- ---------------------------------------------------------------------------
-- Moderation: reports + admin helpers
-- ---------------------------------------------------------------------------
-- A report row is removed together with its content (on delete cascade), so
-- "delete content" from the admin queue also clears that content's reports.
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null references public.content_items (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason text not null check (char_length(reason) between 3 and 500),
  status text not null default 'open' check (status in ('open', 'resolved', 'dismissed')),
  created_at timestamptz not null default now(),
  unique (content_id, reporter_id)
);

create index reports_status_idx on public.reports (status, created_at desc);

create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Only an admin may change roles, and never their own (avoids removing the last admin).
create function public.set_user_role(target_user uuid, new_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can change roles';
  end if;
  if target_user = auth.uid() then
    raise exception 'You cannot change your own role';
  end if;
  if new_role not in ('user', 'admin') then
    raise exception 'Invalid role';
  end if;
  update public.profiles set role = new_role where id = target_user;
end;
$$;

revoke all on function public.set_user_role(uuid, text) from public, anon;
grant execute on function public.set_user_role(uuid, text) to authenticated;
grant execute on function public.is_admin() to authenticated;

create function public.is_banned()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select is_banned from public.profiles where id = auth.uid()), false);
$$;

-- Admins only; cannot ban yourself or another admin (demote them first).
create function public.set_user_banned(target_user uuid, banned boolean, reason text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'Only admins can ban users';
  end if;
  if target_user = auth.uid() then
    raise exception 'You cannot ban yourself';
  end if;
  if exists (select 1 from public.profiles where id = target_user and role = 'admin') then
    raise exception 'Demote this admin before banning';
  end if;
  update public.profiles
  set is_banned = banned,
      banned_reason = case when banned then nullif(trim(reason), '') else null end
  where id = target_user;
end;
$$;

revoke all on function public.set_user_banned(uuid, boolean, text) from public, anon;
grant execute on function public.set_user_banned(uuid, boolean, text) to authenticated;
grant execute on function public.is_banned() to authenticated;

-- Only the asker may accept; comments and question status change together.
create function public.accept_answer(p_question uuid, p_comment uuid)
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

revoke all on function public.accept_answer(uuid, uuid) from public, anon;
grant execute on function public.accept_answer(uuid, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.tags enable row level security;
alter table public.content_items enable row level security;
alter table public.content_tags enable row level security;
alter table public.posts enable row level security;
alter table public.projects enable row level security;
alter table public.repos enable row level security;
alter table public.questions enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.bookmarks enable row level security;
alter table public.user_follows enable row level security;
alter table public.tag_follows enable row level security;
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
-- Policies
-- ---------------------------------------------------------------------------
create policy "profiles are publicly readable" on public.profiles for select using (true);

create policy "tags are publicly readable" on public.tags for select using (true);
create policy "authenticated users create tags" on public.tags for insert to authenticated with check (true);

create policy "content_tags are publicly readable" on public.content_tags for select using (true);
create policy "projects are publicly readable" on public.projects for select using (true);
create policy "repos are publicly readable" on public.repos for select using (true);
create policy "questions are publicly readable" on public.questions for select using (true);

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

begin;

create table if not exists public.project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  description text not null check (char_length(btrim(description)) between 1 and 1500),
  skill text check (char_length(btrim(skill)) between 1 and 40),
  assignee_id uuid references public.profiles(id) on delete set null,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists project_tasks_project_idx
  on public.project_tasks (project_id, created_at desc, id desc);
create index if not exists project_tasks_open_idx
  on public.project_tasks (created_at desc, id desc)
  where assignee_id is null and completed_at is null;

alter table public.project_tasks enable row level security;
revoke all on public.project_tasks from public, anon, authenticated;
grant select on public.project_tasks to anon, authenticated;
grant insert (project_id, title, description, skill) on public.project_tasks to authenticated;

drop policy if exists "read tasks on public projects" on public.project_tasks;
create policy "read tasks on public projects" on public.project_tasks for select to anon, authenticated
  using (exists (select 1 from public.content_items c where c.id = project_id and c.kind = 'project' and not c.is_draft));

drop policy if exists "project owners post tasks" on public.project_tasks;
create policy "project owners post tasks" on public.project_tasks for insert to authenticated
  with check (
    not public.is_banned() and exists (
      select 1 from public.content_items c where c.id = project_id
        and c.author_id = (select auth.uid()) and c.kind = 'project' and not c.is_draft
    )
  );

create or replace function public.transition_project_task(task_id uuid, task_action text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  member_id uuid := auth.uid();
begin
  if member_id is null or public.is_banned() then
    raise exception 'Bạn không có quyền cập nhật việc này.' using errcode = '42501';
  end if;

  update public.project_tasks t
  set assignee_id = case task_action
        when 'claim' then member_id when 'release' then null when 'reopen' then null else t.assignee_id end,
      completed_at = case when task_action = 'complete' then now() else null end
  from public.content_items c
  where t.id = task_id and c.id = t.project_id and c.kind = 'project' and not c.is_draft
    and (
      (task_action = 'claim' and c.author_id <> member_id and t.assignee_id is null and t.completed_at is null)
      or (task_action = 'release' and t.assignee_id = member_id and t.completed_at is null)
      or (task_action = 'complete' and t.assignee_id is not null and t.completed_at is null
          and member_id in (t.assignee_id, c.author_id))
      or (task_action = 'reopen' and c.author_id = member_id
          and (t.assignee_id is not null or t.completed_at is not null))
    );

  if not found then
    raise exception 'Việc đã đổi trạng thái hoặc bạn không có quyền cập nhật.' using errcode = 'P0001';
  end if;
end;
$$;

revoke all on function public.transition_project_task(uuid, text) from public, anon, authenticated;
grant execute on function public.transition_project_task(uuid, text) to authenticated;

commit;

begin;

create table if not exists public.challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  brief text not null check (char_length(btrim(brief)) between 1 and 5000),
  deadline timestamptz not null,
  created_at timestamptz not null default now(),
  check (deadline > created_at)
);

create table if not exists public.challenge_entries (
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  submitted_at timestamptz not null default now(),
  primary key (challenge_id, project_id)
);

create index if not exists challenges_deadline_idx on public.challenges (deadline desc, id desc);
create index if not exists challenge_entries_order_idx
  on public.challenge_entries (challenge_id, submitted_at desc, project_id desc);

alter table public.challenges enable row level security;
alter table public.challenge_entries enable row level security;
revoke all on public.challenges, public.challenge_entries from public, anon, authenticated;
grant select on public.challenges, public.challenge_entries to anon, authenticated;
grant insert (title, brief, deadline) on public.challenges to authenticated;
grant insert (challenge_id, project_id) on public.challenge_entries to authenticated;

drop policy if exists "read challenges" on public.challenges;
create policy "read challenges" on public.challenges for select to anon, authenticated using (true);

drop policy if exists "admins publish challenges" on public.challenges;
create policy "admins publish challenges" on public.challenges for insert to authenticated
  with check (public.is_admin() and not public.is_banned() and deadline > clock_timestamp());

drop policy if exists "read public challenge entries" on public.challenge_entries;
create policy "read public challenge entries" on public.challenge_entries for select to anon, authenticated
  using (exists (select 1 from public.content_items c where c.id = project_id and c.kind = 'project' and not c.is_draft));

drop policy if exists "owners submit projects before deadline" on public.challenge_entries;
create policy "owners submit projects before deadline" on public.challenge_entries for insert to authenticated
  with check (
    not public.is_banned()
    and exists (select 1 from public.challenges h where h.id = challenge_id and h.deadline > clock_timestamp())
    and exists (
      select 1 from public.projects p join public.content_items c on c.id = p.id
      where p.id = project_id and c.author_id = (select auth.uid()) and c.kind = 'project' and not c.is_draft
        and (coalesce(p.repo_url, '') ~* '^https?://[^[:space:]]+$'
          or coalesce(p.demo_url, '') ~* '^https?://[^[:space:]]+$')
    )
  );

commit;

begin;

create or replace function public.community_pulse(p_days integer default 7)
returns jsonb language sql stable security invoker set search_path = '' as $$
  with settings as (
    select case when p_days = 30 then 30 else 7 end as days,
      (now() at time zone 'Asia/Ho_Chi_Minh')::date as today
  ), calendar as (
    select s.today - (s.days - 1 - n) as day
    from settings s cross join lateral generate_series(0, s.days - 1) n
  ), published as (
    select c.id, c.kind, (c.created_at at time zone 'Asia/Ho_Chi_Minh')::date as day
    from public.content_items c cross join settings s
    where not c.is_draft
      and c.created_at >= ((s.today - (s.days - 1))::timestamp at time zone 'Asia/Ho_Chi_Minh')
      and c.created_at <= now()
  ), daily as (
    select day, count(*) filter (where kind = 'post') as posts,
      count(*) filter (where kind = 'question') as questions
    from published group by day
  ), top_tags as (
    select t.name, count(*) as total
    from published p
    join public.content_tags ct on ct.content_id = p.id
    join public.tags t on t.id = ct.tag_id
    group by t.id, t.name
    order by total desc, t.name
    limit 6
  )
  select jsonb_build_object(
    'posts', (select count(*) from published where kind = 'post'),
    'questions', (select count(*) from published where kind = 'question'),
    'resolved', (
      select count(*) from published p join public.questions q on q.id = p.id
      where p.kind = 'question' and q.status = 'resolved' and q.accepted_comment_id is not null
    ),
    'openTasks', (
      select count(*) from public.project_tasks where assignee_id is null and completed_at is null
    ),
    'daily', (
      select jsonb_agg(jsonb_build_object(
        'day', cal.day, 'posts', coalesce(d.posts, 0), 'questions', coalesce(d.questions, 0)
      ) order by cal.day)
      from calendar cal left join daily d on d.day = cal.day
    ),
    'tags', (select coalesce(jsonb_agg(to_jsonb(t) order by t.total desc, t.name), '[]'::jsonb) from top_tags t)
  );
$$;

revoke all on function public.community_pulse(integer) from public, anon, authenticated;
grant execute on function public.community_pulse(integer) to anon, authenticated;

commit;

begin;

create index if not exists bookmarks_recent_content_idx on public.bookmarks (created_at, content_id);
create index if not exists comments_recent_content_idx on public.comments (created_at, content_id);

-- Saves are private. Return only per-repo totals for public content.
create or replace function public.weekly_trending_repos(p_language text default null, p_offset integer default 0)
returns jsonb language sql stable security definer set search_path = '' as $$
  with public_repos as (
    select c.id, c.title, r.owner, r.name, r.description, r.primary_language as language
    from public.repos r join public.content_items c on c.id = r.id
    where c.kind = 'repo' and not c.is_draft
  ), activity as (
    select b.content_id, count(*) as saves, 0::bigint as discussions
    from public.bookmarks b join public_repos r on r.id = b.content_id
    where b.created_at between now() - interval '7 days' and now()
    group by b.content_id
    union all
    select c.content_id, 0::bigint as saves, count(*) as discussions
    from public.comments c join public_repos r on r.id = c.content_id
    where c.created_at between now() - interval '7 days' and now()
    group by c.content_id
  ), totals as (
    select content_id, sum(saves)::bigint as saves, sum(discussions)::bigint as discussions
    from activity group by content_id
  ), ranked as (
    select r.*, t.saves, t.discussions, t.saves + t.discussions as score,
      row_number() over (order by t.saves + t.discussions desc, t.discussions desc, r.id) as rank
    from totals t join public_repos r on r.id = t.content_id
    where nullif(btrim(p_language), '') is null or lower(btrim(r.language)) = lower(btrim(p_language))
    order by rank
    limit 21 offset greatest(coalesce(p_offset, 0), 0)
  ), languages as (
    select min(btrim(language)) as name from public_repos
    where nullif(btrim(language), '') is not null group by lower(btrim(language))
  )
  select jsonb_build_object(
    'repos', (select coalesce(jsonb_agg(to_jsonb(r) order by r.rank), '[]'::jsonb) from ranked r),
    'languages', (select coalesce(jsonb_agg(name order by lower(name)), '[]'::jsonb) from languages)
  );
$$;

revoke all on function public.weekly_trending_repos(text, integer) from public, anon, authenticated;
grant execute on function public.weekly_trending_repos(text, integer) to anon, authenticated;

commit;

