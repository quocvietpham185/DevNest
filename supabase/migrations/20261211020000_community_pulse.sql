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
