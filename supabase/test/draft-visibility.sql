\set ON_ERROR_STOP on

-- Minimal Auth contract for a disposable PostgreSQL database. Load the real DevNest schema below.
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users (id uuid primary key, raw_user_meta_data jsonb);
create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;
grant usage on schema auth to anon, authenticated;
\ir ../schema.sql

begin;
insert into auth.users (id, raw_user_meta_data) values
  ('00000000-0000-4000-8000-000000000001', '{"user_name":"draft_author"}'),
  ('00000000-0000-4000-8000-000000000002', '{"user_name":"draft_reader"}');

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
insert into public.content_items (id, author_id, kind, title, is_draft) values
  ('00000000-0000-4000-8000-000000000003', auth.uid(), 'post', 'Draft visibility check', true);
insert into public.posts (id, body_markdown, published) values
  ('00000000-0000-4000-8000-000000000003', 'Author draft text', false);
do $$
begin
  if not exists (select 1 from public.content_items c join public.posts p using (id)
    where c.id = '00000000-0000-4000-8000-000000000003' and c.is_draft and not p.published) then
    raise exception 'The author cannot read the saved draft';
  end if;
end $$;
\echo PASS: the author can read the saved draft

select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
do $$
begin
  if exists (select 1 from public.content_items where id = '00000000-0000-4000-8000-000000000003')
    or exists (select 1 from public.posts where id = '00000000-0000-4000-8000-000000000003') then
    raise exception 'A second account can read the draft';
  end if;
  update public.posts set published = true where id = '00000000-0000-4000-8000-000000000003';
  if found then raise exception 'A second account can publish the draft'; end if;
end $$;
\echo PASS: the second account cannot read or publish the draft

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
do $$
begin
  if exists (select 1 from public.content_items where id = '00000000-0000-4000-8000-000000000003')
    or exists (select 1 from public.posts where id = '00000000-0000-4000-8000-000000000003') then
    raise exception 'A guest can read the draft';
  end if;
end $$;
\echo PASS: the guest cannot read the draft

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
update public.posts set published = true, published_at = now() where id = '00000000-0000-4000-8000-000000000003';

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
do $$
begin
  if not exists (select 1 from public.content_items c join public.posts p using (id)
    where c.id = '00000000-0000-4000-8000-000000000003' and not c.is_draft and p.published
      and p.body_markdown = 'Author draft text') then
    raise exception 'The guest cannot read the published article';
  end if;
end $$;
\echo PASS: publish updates draft visibility and the guest can read the article
rollback;
