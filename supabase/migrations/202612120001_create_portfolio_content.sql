create table if not exists public.portfolio_content (
  id text primary key,
  content jsonb not null,
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.portfolio_content enable row level security;

create policy "portfolio_content_service_role" on public.portfolio_content
  for all
  to service_role
  using (true)
  with check (true);
