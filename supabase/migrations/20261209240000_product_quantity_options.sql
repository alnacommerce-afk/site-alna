-- Opções de quantidade por produto (ex.: 10, 25, 50 unidades). Cadastradas manualmente pelo admin.
-- O preço NÃO é guardado aqui: é calculado no momento pela quantidade × preço unitário da variação escolhida.
-- Nada é criado automaticamente: produtos começam com a função desligada e sem opções.

alter table public.products
  add column if not exists quantity_options_enabled boolean not null default false;

create table if not exists public.product_quantity_options (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  units integer not null check (units > 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (product_id, units)
);

alter table public.product_quantity_options enable row level security;

create policy "quantity options: leitura pública das ativas"
  on public.product_quantity_options for select
  to anon, authenticated
  using (active);

create policy "quantity options: admin gerencia"
  on public.product_quantity_options for all
  to authenticated
  using (has_role(auth.uid(), 'admin'::app_role))
  with check (has_role(auth.uid(), 'admin'::app_role));
