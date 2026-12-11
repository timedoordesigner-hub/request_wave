-- PIC (requester person) per request. Many-to-many: a task can have several PICs.
-- A PIC is matched to requests by Notion ID (DESIGN-xxxx). Safe to run more than once.

create table if not exists public.pics (
  id text primary key,
  name text not null,
  created_at timestamptz not null default now()
);

-- One person = one row, regardless of letter case or extra spaces.
create unique index if not exists pics_name_lower_idx on public.pics (lower(btrim(name)));

create table if not exists public.request_pics (
  request_id text not null references public.requests(id) on delete cascade,
  pic_id text not null references public.pics(id),
  primary key (request_id, pic_id)
);

create index if not exists request_pics_pic_idx on public.request_pics (pic_id);

alter table public.pics enable row level security;
alter table public.request_pics enable row level security;

drop policy if exists "authenticated read pics" on public.pics;
create policy "authenticated read pics" on public.pics
  for select to authenticated using (true);
drop policy if exists "pm write pics" on public.pics;
create policy "pm write pics" on public.pics
  for all to authenticated using (public.is_pm()) with check (public.is_pm());

drop policy if exists "authenticated read request_pics" on public.request_pics;
create policy "authenticated read request_pics" on public.request_pics
  for select to authenticated using (true);
drop policy if exists "pm write request_pics" on public.request_pics;
create policy "pm write request_pics" on public.request_pics
  for all to authenticated using (public.is_pm()) with check (public.is_pm());

-- New projects do not grant table access to the API roles by default.
grant select, insert, update, delete on public.pics, public.request_pics to authenticated, service_role;
