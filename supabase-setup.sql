-- ===========================================================
--  Meu dinheiro - estrutura do banco (Supabase / Postgres)
--  Cole tudo isto em: Supabase > SQL Editor > New query > Run
-- ===========================================================

-- 1) Um registro por "bloco" de dados (tx, fixed, bills, invest, debts, goals)
create table if not exists public.ledger_blocks (
  user_id    uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  name       text        not null check (name in ('tx','fixed','bills','invest','debts','goals','settings')),
  data       jsonb       not null default '[]'::jsonb,
  rev        integer     not null default 1,
  updated_at timestamptz not null default now(),
  primary key (user_id, name)
);

-- 2) Histórico de versões (backup automático de cada alteração)
create table if not exists public.ledger_history (
  id       bigserial   primary key,
  user_id  uuid        not null,
  name     text        not null,
  rev      integer     not null,
  data     jsonb       not null,
  saved_at timestamptz not null default now()
);
create index if not exists ledger_history_idx on public.ledger_history (user_id, name, id desc);

-- 3) Segurança: cada usuário só enxerga e altera as próprias linhas (RLS)
alter table public.ledger_blocks  enable row level security;
alter table public.ledger_history enable row level security;

drop policy if exists "blocks_select_own" on public.ledger_blocks;
drop policy if exists "blocks_insert_own" on public.ledger_blocks;
drop policy if exists "blocks_update_own" on public.ledger_blocks;
drop policy if exists "history_select_own" on public.ledger_history;

create policy "blocks_select_own" on public.ledger_blocks  for select to authenticated using (user_id = auth.uid());
create policy "blocks_insert_own" on public.ledger_blocks  for insert to authenticated with check (user_id = auth.uid());
create policy "blocks_update_own" on public.ledger_blocks  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
-- Sem política de DELETE: o app não consegue apagar blocos.
-- O histórico só pode ser LIDO pelo app; quem grava é o gatilho abaixo.
create policy "history_select_own" on public.ledger_history for select to authenticated using (user_id = auth.uid());

revoke all on public.ledger_blocks  from anon;
revoke all on public.ledger_history from anon;

-- 4) Gatilho: a cada gravação, guarda uma cópia no histórico
--    Mantém as 30 versões mais recentes de cada bloco + a última de cada dia por 180 dias.
create or replace function public.ledger_snapshot() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.ledger_history (user_id, name, rev, data) values (new.user_id, new.name, new.rev, new.data);

  delete from public.ledger_history h
   where h.user_id = new.user_id and h.name = new.name
     and (
       h.saved_at < now() - interval '180 days'
       or (
         h.id not in (select id from public.ledger_history where user_id = new.user_id and name = new.name order by id desc limit 30)
         and h.id not in (select max(id) from public.ledger_history where user_id = new.user_id and name = new.name
                          group by (saved_at at time zone 'America/Sao_Paulo')::date)
       )
     );
  return new;
end $$;

drop trigger if exists ledger_blocks_snapshot on public.ledger_blocks;
create trigger ledger_blocks_snapshot after insert or update on public.ledger_blocks
  for each row execute function public.ledger_snapshot();

-- Pronto. Depois de rodar, vá em Authentication e crie o seu usuário (veja o passo a passo).
