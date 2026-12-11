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
