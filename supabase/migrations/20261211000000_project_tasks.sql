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
