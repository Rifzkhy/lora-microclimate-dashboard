-- LoRa 433MHz Microclimate Telemetry Schema & RLS
-- Jalankan script ini di Supabase SQL Editor.

create table if not exists public.telemetry (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  node_id text not null check (node_id in ('N1', 'N2')),
  is_relay boolean not null default false,
  temperature real,
  humidity real,
  pressure real,
  distance real,
  rain integer check (rain is null or (rain >= 0 and rain <= 4095)),
  rssi integer,
  snr real
);

-- Aktifkan Row Level Security (RLS)
alter table public.telemetry enable row level security;

-- Dashboard client (role anon) hanya boleh membaca (SELECT)
drop policy if exists "Allow anon read telemetry" on public.telemetry;
create policy "Allow anon read telemetry"
  on public.telemetry
  for select
  to anon
  using (true);

-- Aktifkan Supabase Realtime untuk tabel telemetry
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'telemetry'
  ) then
    alter publication supabase_realtime add table public.telemetry;
  end if;
end $$;
