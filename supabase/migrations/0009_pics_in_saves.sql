-- Markdown import can now carry PICs. Apply after 0006, 0007 and 0008. Safe to run more than once.
-- Same function names and signatures as before; an element may now also contain:
--   "pic_ids":  ["pic-mr-woyo", ...]   -> replaces that request's PICs ("[]" clears them); key absent = PICs untouched
--   "new_pics": [{"id": "...", "name": "..."}]   -> PICs created in the same transaction (existing ids are kept)
-- Everything stays ONE transaction: if any part fails nothing is saved.

create or replace function public.pic_support() returns boolean language sql immutable as $$ select true $$;
grant execute on function public.pic_support() to authenticated;

create or replace function public.create_requests_with_branches(p_requests jsonb)
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  inserted integer;
begin
  if not public.is_pm() then raise exception 'Not authorized'; end if;
  if jsonb_typeof(p_requests) <> 'array' then
    raise exception 'p_requests must be a JSON array';
  end if;

  insert into public.pics (id, name)
  select distinct on (p->>'id') p->>'id', p->>'name'
  from jsonb_array_elements(p_requests) as r, jsonb_array_elements(coalesce(r->'new_pics', '[]'::jsonb)) as p
  on conflict (id) do nothing;

  insert into public.requests (
    id, request_code, notion_id, title, team_id, category_id, requester_id, designer_id,
    request_date, deadline, completed_date, priority, status, estimated_hours, actual_hours,
    output_count, description, figma_url, drive_url
  )
  select
    r->>'id', r->>'request_code', r->>'notion_id', r->>'title', r->>'team_id', r->>'category_id',
    (r->>'requester_id')::uuid, nullif(r->>'designer_id', '')::uuid,
    (r->>'request_date')::date, (r->>'deadline')::date, nullif(r->>'completed_date', '')::date,
    r->>'priority', r->>'status', coalesce((r->>'estimated_hours')::numeric, 0),
    nullif(r->>'actual_hours', '')::numeric,
    coalesce((r->>'output_count')::integer, 1), r->>'description', r->>'figma_url', r->>'drive_url'
  from jsonb_array_elements(p_requests) as r;
  get diagnostics inserted = row_count;

  insert into public.request_branches (request_id, branch_id)
  select distinct r->>'id', b
  from jsonb_array_elements(p_requests) as r,
       jsonb_array_elements_text(coalesce(r->'branch_ids', '[]'::jsonb)) as b
  on conflict do nothing;

  insert into public.request_pics (request_id, pic_id)
  select distinct r->>'id', x
  from jsonb_array_elements(p_requests) as r,
       jsonb_array_elements_text(coalesce(r->'pic_ids', '[]'::jsonb)) as x
  on conflict do nothing;

  return inserted;
end;
$$;

create or replace function public.update_requests_with_branches(p_updates jsonb)
returns void language plpgsql security invoker set search_path = public as $$
declare item jsonb; changed integer;
begin
  if not public.is_pm() then raise exception 'Not authorized'; end if;
  if p_updates is null or jsonb_typeof(p_updates) <> 'array' then raise exception 'Invalid updates'; end if;

  insert into public.pics (id, name)
  select distinct on (p->>'id') p->>'id', p->>'name'
  from jsonb_array_elements(p_updates) as r, jsonb_array_elements(coalesce(r->'new_pics', '[]'::jsonb)) as p
  on conflict (id) do nothing;

  for item in select value from jsonb_array_elements(p_updates) loop
    update public.requests set
      title = item->>'title', notion_id = item->>'notion_id', team_id = item->>'team_id',
      category_id = item->>'category_id', output_count = (item->>'output_count')::integer,
      description = case when item ? 'description' then item->>'description' else description end
    where id = item->>'id';
    get diagnostics changed = row_count;
    if changed <> 1 then raise exception 'Request not found: %', item->>'id'; end if;
    delete from public.request_branches where request_id = item->>'id';
    insert into public.request_branches (request_id, branch_id)
    select distinct item->>'id', b.value from jsonb_array_elements_text(coalesce(item->'branch_ids', '[]'::jsonb)) b;
    if item ? 'pic_ids' then
      delete from public.request_pics where request_id = item->>'id';
      insert into public.request_pics (request_id, pic_id)
      select distinct item->>'id', x.value from jsonb_array_elements_text(item->'pic_ids') x;
    end if;
  end loop;
end $$;

-- import_requests_with_branches and replace_month_with_branches call the two functions above; unchanged.
