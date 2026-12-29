-- À lancer une fois dans Supabase (SQL Editor)
create table if not exists public.neon_skin_gifts (
  id bigint generated always as identity primary key,
  pseudo text not null,
  skin text not null,
  amount integer not null check (amount between -10000 and 10000),
  claimed_at timestamptz
);
alter table public.neon_skin_gifts enable row level security;
grant insert on public.neon_skin_gifts to authenticated;

drop policy if exists "dev donne au perso" on public.neon_skin_gifts;
create policy "dev donne au perso" on public.neon_skin_gifts
for insert to authenticated
with check (exists (select 1 from public.developer_access d where d.user_id = auth.uid()));

-- le joueur récupère uniquement ses propres cadeaux, une seule fois
create or replace function public.claim_skin_gifts(p_pseudo text)
returns table (skin text, amount integer)
language sql security definer set search_path = public as $$
  update neon_skin_gifts g set claimed_at = now()
  where g.claimed_at is null and g.pseudo = p_pseudo
    and exists (select 1 from neon_players p where p.pseudo = p_pseudo and p.auth_user_id = auth.uid())
  returning g.skin, g.amount;
$$;
revoke all on function public.claim_skin_gifts(text) from public, anon;
grant execute on function public.claim_skin_gifts(text) to authenticated;
