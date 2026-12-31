-- Schema del database condiviso.
-- Supabase → SQL Editor → New query → incolla tutto → Run.
-- Si può eseguire più volte senza errori (aggiorna anche un database già creato).

-- ── Tabelle ──────────────────────────────────────────────────────────────
create table if not exists public.players (
  id   text primary key,
  name text not null
);
-- Anagrafica: foto e "partecipa ancora"
alter table public.players add column if not exists photo  text;
alter table public.players add column if not exists active boolean not null default true;

create table if not exists public.tournaments (
  id         text primary key,
  data       jsonb not null,
  updated_at timestamptz not null default now()
);

-- Impostazioni generali (quote, fiches, costi, struttura dei blind generica, suono)
create table if not exists public.settings (
  id   text primary key,
  data jsonb not null
);

-- ── Tempo reale (timer, eliminazioni e spostamenti su tutti i telefoni) ───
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

-- ── Accesso: tutti leggono, solo gli organizzatori (utenti con login) modificano ──
grant usage on schema public to anon, authenticated;
revoke insert, update, delete on public.players, public.tournaments, public.settings from anon;
grant select on public.players, public.tournaments, public.settings to anon;
grant select, insert, update, delete on public.players, public.tournaments, public.settings to authenticated;

do $$
declare t text;
begin
  foreach t in array array['players', 'tournaments', 'settings'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists "accesso amici" on public.%I', t);
    execute format('drop policy if exists "lettura per tutti" on public.%I', t);
    execute format('drop policy if exists "modifiche organizzatori" on public.%I', t);
    execute format('create policy "lettura per tutti" on public.%I for select to anon, authenticated using (true)', t);
    execute format('create policy "modifiche organizzatori" on public.%I for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;

-- ── Archivi file: foto dei giocatori e canzone di fine livello ────────────
-- Pubblici in lettura (servono all'app), caricabili solo dagli organizzatori.
insert into storage.buckets (id, name, public)
values ('player-photos', 'player-photos', true), ('sounds', 'sounds', true)
on conflict (id) do update set public = true;

drop policy if exists "organizzatori caricano file" on storage.objects;
drop policy if exists "organizzatori modificano file" on storage.objects;
drop policy if exists "organizzatori eliminano file" on storage.objects;
create policy "organizzatori caricano file" on storage.objects
  for insert to authenticated with check (bucket_id in ('player-photos', 'sounds'));
create policy "organizzatori modificano file" on storage.objects
  for update to authenticated using (bucket_id in ('player-photos', 'sounds'));
create policy "organizzatori eliminano file" on storage.objects
  for delete to authenticated using (bucket_id in ('player-photos', 'sounds'));
