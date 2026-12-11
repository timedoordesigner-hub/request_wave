-- Save requests together with their branch links in ONE transaction.
-- A function body runs atomically: if any statement fails, everything is rolled back,
-- so a request can never be stored without the branches that were chosen for it.
-- Safe to run more than once. Requires 0005_branches.sql.
--
-- security invoker: row level security still applies, so only PMs can write.

-- Insert many requests; each element carries "branch_ids": ["...", ...].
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

  return inserted;
end;
$$;

-- Replace the branch links of existing requests (used by edit and by import "update").
-- p_links: [{"request_id": "...", "branch_ids": ["..."]}, ...]
create or replace function public.set_request_branches(p_links jsonb)
returns void
language plpgsql
security invoker
set search_path = public
as $$
begin
  if not public.is_pm() then raise exception 'Not authorized'; end if;
  if jsonb_typeof(p_links) <> 'array' then
    raise exception 'p_links must be a JSON array';
  end if;

  delete from public.request_branches
  where request_id in (select l->>'request_id' from jsonb_array_elements(p_links) as l);

  insert into public.request_branches (request_id, branch_id)
  select distinct l->>'request_id', b
  from jsonb_array_elements(p_links) as l,
       jsonb_array_elements_text(coalesce(l->'branch_ids', '[]'::jsonb)) as b
  on conflict do nothing;
end;
$$;

-- Replace a whole month: delete the month's requests, insert the new ones with their
-- branches. If anything fails the month is left exactly as it was.
create or replace function public.replace_month_with_branches(p_start date, p_end date, p_requests jsonb)
returns integer
language plpgsql
security invoker
set search_path = public
as $$
declare
  inserted integer;
begin
  if not public.is_pm() then raise exception 'Not authorized'; end if;
  if p_start is null or p_end is null or p_end <= p_start then
    raise exception 'Invalid month range';
  end if;
  if jsonb_typeof(p_requests) <> 'array' or jsonb_array_length(p_requests) = 0 then
    raise exception 'Nothing to import';
  end if;

  delete from public.requests where request_date >= p_start and request_date < p_end;
  inserted := public.create_requests_with_branches(p_requests);
  return inserted;
end;
$$;

revoke all on function public.create_requests_with_branches(jsonb) from public, anon;
grant execute on function public.create_requests_with_branches(jsonb) to authenticated;
revoke all on function public.set_request_branches(jsonb) from public, anon;
grant execute on function public.set_request_branches(jsonb) to authenticated;
revoke all on function public.replace_month_with_branches(date, date, jsonb) from public, anon;
grant execute on function public.replace_month_with_branches(date, date, jsonb) to authenticated;
