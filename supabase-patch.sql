-- Correção de sincronização: concede explicitamente os privilégios necessários
-- ao papel "authenticated" (projetos novos do Supabase podem não conceder sozinhos).
-- Seguro para rodar mais de uma vez. As políticas RLS continuam valendo:
-- cada usuário só enxerga e altera as próprias linhas.
grant usage on schema public to authenticated;
grant select, insert, update on public.ledger_blocks to authenticated;
grant select on public.ledger_history to authenticated;
revoke all on public.ledger_blocks from anon;
revoke all on public.ledger_history from anon;
