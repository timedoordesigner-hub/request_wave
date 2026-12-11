-- Apply after 0005 and 0006. A single call is one PostgreSQL transaction.
create or replace function public.update_requests_with_branches(p_updates jsonb)
returns void language plpgsql security invoker set search_path = public as $$
declare item jsonb; changed integer;
begin
  if not public.is_pm() then raise exception 'Not authorized'; end if;
  if p_updates is null or jsonb_typeof(p_updates) <> 'array' then raise exception 'Invalid updates'; end if;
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
    select distinct item->>'id', b.value from jsonb_array_elements_text(item->'branch_ids') b;
  end loop;
end $$;
revoke all on function public.update_requests_with_branches(jsonb) from public, anon;
grant execute on function public.update_requests_with_branches(jsonb) to authenticated;

-- One transaction for an import: update existing requests (with branches) AND insert new ones.
-- If either part fails nothing is saved.
create or replace function public.import_requests_with_branches(p_updates jsonb, p_new jsonb)
returns void language plpgsql security invoker set search_path = public as $$
begin
  if not public.is_pm() then raise exception 'Not authorized'; end if;
  if jsonb_typeof(coalesce(p_updates, '[]'::jsonb)) <> 'array' or jsonb_typeof(coalesce(p_new, '[]'::jsonb)) <> 'array' then
    raise exception 'Invalid import payload';
  end if;
  perform public.update_requests_with_branches(coalesce(p_updates, '[]'::jsonb));
  perform public.create_requests_with_branches(coalesce(p_new, '[]'::jsonb));
end $$;
revoke all on function public.import_requests_with_branches(jsonb, jsonb) from public, anon;
grant execute on function public.import_requests_with_branches(jsonb, jsonb) to authenticated;
