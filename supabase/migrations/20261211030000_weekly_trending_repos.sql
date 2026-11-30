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
