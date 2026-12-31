-- Schema per il database condiviso (Supabase → SQL Editor → incolla ed esegui).

create table if not exists public.players (
  id   text primary key,
  name text not null
);

create table if not exists public.tournaments (
  id         text primary key,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

-- Impostazioni generali (quote, fiches, costi, struttura dei blind predefinita)
create table if not exists public.settings (
  id   text primary key,
  data jsonb not null
);

-- Aggiornamenti in tempo reale (timer ed eliminazioni visibili su tutti i telefoni)
alter publication supabase_realtime add table public.tournaments;
alter publication supabase_realtime add table public.players;
alter publication supabase_realtime add table public.settings;

-- Accesso: chiunque abbia l'indirizzo dell'app (e quindi la chiave pubblica)
-- può leggere e modificare. Va bene per un gruppo di amici; non condividere
-- il link pubblicamente. Per proteggere le modifiche si può aggiungere il login.
alter table public.players     enable row level security;
alter table public.tournaments enable row level security;
alter table public.settings    enable row level security;

create policy "accesso amici" on public.players
  for all to anon using (true) with check (true);
create policy "accesso amici" on public.tournaments
  for all to anon using (true) with check (true);
create policy "accesso amici" on public.settings
  for all to anon using (true) with check (true);
