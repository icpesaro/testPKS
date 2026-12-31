-- Schema del database condiviso.
-- Supabase → SQL Editor → New query → incolla tutto → Run.
-- Si può eseguire più volte senza errori.

create table if not exists public.players (
  id   text primary key,
  name text not null
);

create table if not exists public.tournaments (
  id         text primary key,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

-- Impostazioni generali (quote, fiches, costi, struttura dei blind generica)
create table if not exists public.settings (
  id   text primary key,
  data jsonb not null
);

-- Aggiornamenti in tempo reale (timer, eliminazioni e spostamenti visibili su tutti i telefoni)
do $$
declare t text;
begin
  foreach t in array array['players', 'tournaments', 'settings'] loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;

-- Accesso: chiunque abbia l'indirizzo dell'app (e quindi la chiave pubblica)
-- può leggere e modificare. Va bene per un gruppo di amici; non condividere
-- il link pubblicamente. Per proteggere le modifiche si può aggiungere il login.
-- Permessi delle tabelle per l'app (i progetti Supabase recenti non li danno in automatico)
grant usage on schema public to anon;
grant select, insert, update, delete on public.players, public.tournaments, public.settings to anon;

alter table public.players     enable row level security;
alter table public.tournaments enable row level security;
alter table public.settings    enable row level security;

drop policy if exists "accesso amici" on public.players;
drop policy if exists "accesso amici" on public.tournaments;
drop policy if exists "accesso amici" on public.settings;

create policy "accesso amici" on public.players
  for all to anon using (true) with check (true);
create policy "accesso amici" on public.tournaments
  for all to anon using (true) with check (true);
create policy "accesso amici" on public.settings
  for all to anon using (true) with check (true);
