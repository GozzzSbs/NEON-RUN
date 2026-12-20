-- ======================================================================
-- NEON RUN — objets offerts par le développeur (capes, traînées, auras, badges)
-- À coller UNE FOIS dans Supabase > SQL Editor > New query, puis "Run".
-- Tu peux le relancer sans risque : il ne casse rien s'il est déjà installé.
-- ======================================================================

-- 1) La table des objets offerts (le type de player_id est copié sur neon_players.id)
do $$
declare pid_type text;
begin
  select format_type(a.atttypid, a.atttypmod) into pid_type
  from pg_attribute a
  where a.attrelid = 'public.neon_players'::regclass
    and a.attname = 'id' and not a.attisdropped;

  execute format($f$
    create table if not exists public.neon_player_items (
      id          bigint generated always as identity primary key,
      player_id   %s not null references public.neon_players(id) on delete cascade,
      item_type   text not null check (item_type in ('cape','trail','aura','badge')),
      item_id     text not null,
      granted_by  uuid references auth.users(id) on delete set null,
      granted_at  timestamptz not null default now(),
      unique (player_id, item_type, item_id)
    )
  $f$, pid_type);
end $$;

-- 2) Sécurité : chaque joueur lit ses objets, seuls les développeurs offrent / retirent
alter table public.neon_player_items enable row level security;

drop policy if exists "joueur lit ses objets" on public.neon_player_items;
create policy "joueur lit ses objets" on public.neon_player_items
  for select using (
    exists (select 1 from public.neon_players p
            where p.id = neon_player_items.player_id and p.auth_user_id = auth.uid())
  );

drop policy if exists "dev lit tous les objets" on public.neon_player_items;
create policy "dev lit tous les objets" on public.neon_player_items
  for select using (
    exists (select 1 from public.developer_access d where d.user_id = auth.uid())
  );

drop policy if exists "dev offre des objets" on public.neon_player_items;
create policy "dev offre des objets" on public.neon_player_items
  for insert with check (
    exists (select 1 from public.developer_access d where d.user_id = auth.uid())
  );

drop policy if exists "dev retire des objets" on public.neon_player_items;
create policy "dev retire des objets" on public.neon_player_items
  for delete using (
    exists (select 1 from public.developer_access d where d.user_id = auth.uid())
  );

-- 3) Reprise des capes déjà offertes avec l'ancien système (neon_player_capes)
do $$
begin
  insert into public.neon_player_items (player_id, item_type, item_id, granted_by)
  select c.player_id, 'cape', c.cape_id, c.granted_by
  from public.neon_player_capes c
  on conflict (player_id, item_type, item_id) do nothing;
exception when undefined_table then
  null;
end $$;

-- 4) Permet au développeur de retirer aussi une cape de l'ancienne table
do $$
begin
  drop policy if exists "dev retire les anciennes capes" on public.neon_player_capes;
  create policy "dev retire les anciennes capes" on public.neon_player_capes
    for delete using (
      exists (select 1 from public.developer_access d where d.user_id = auth.uid())
    );
exception when undefined_table then
  null;
end $$;

-- 5) Dit à Supabase de recharger ses tables (sinon l'API ne voit pas la nouvelle table tout de suite)
notify pgrst, 'reload schema';
