-- Soft delete: "deleting" a request in the app only hides it (hidden_at set).
-- Master data (/manage/tasks) still lists every row and can hide, unhide, edit or permanently delete.
-- Safe to run more than once.

alter table public.requests add column if not exists hidden_at timestamptz;

create index if not exists requests_hidden_at_idx on public.requests (hidden_at) where hidden_at is not null;
