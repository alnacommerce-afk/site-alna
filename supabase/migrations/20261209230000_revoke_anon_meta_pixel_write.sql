-- Fecha a gravação pública da tabela site_settings. A chave anon tinha INSERT/UPDATE/DELETE/TRUNCATE
-- (privilégio de tabela, padrão do Supabase). A RLS já limitava a escrita ao admin, mas o privilégio
-- extra não deveria existir. Leitura (SELECT) continua: o site e as funções precisam dela.
-- Admin escreve pela sessão autenticada; funções usam a chave de serviço; nenhuma escrita pública existe no código.
revoke insert, update, delete, truncate on public.site_settings from anon;
