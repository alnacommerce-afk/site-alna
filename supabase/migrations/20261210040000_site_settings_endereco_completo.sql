-- Endereço completo da loja em Admin > Dados da loja (rua e número, bairro, CEP, cidade, UF).
-- Aplicada no banco em 10/12/2026 pelo Claude (pedido do dono, pedido 9638). Endereço oficial:
-- R. Luiz Rafael Flor, 450, Nova Brasília, Brusque/SC, CEP 88352-553.
alter table public.site_settings
  add column if not exists address_street text,
  add column if not exists address_neighborhood text,
  add column if not exists address_zip text;

update public.site_settings
set address_street = 'R. Luiz Rafael Flor, 450',
    address_neighborhood = 'Nova Brasília',
    address_zip = '88352-553',
    address_city = 'Brusque',
    address_state = 'SC'
where id = 'default';

-- site_settings tem leitura pública por coluna (ver 20261006010000): as colunas novas precisam de grant.
grant select (address_street, address_neighborhood, address_zip) on public.site_settings to anon, authenticated;
