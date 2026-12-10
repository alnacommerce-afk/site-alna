-- Precificação por margem sobre o preço final (fórmula única da loja).
-- 1) histórico de preço (custo, parâmetros, antes/depois, origem e horário);
-- 2) fila de propostas de preço (variação acima de 5% precisa de aprovação do dono);
-- 3) alertas (preço zero com estoque, validação de componentes, soma ≥ 100%, custo inválido);
-- 4) trava de sincronização (nunca duas ao mesmo tempo);
-- 5) interruptor de gravação automática: começa DESLIGADO. Enquanto estiver desligado, a sincronização
--    só calcula e registra propostas; nenhum preço da loja muda até o dono aprovar a simulação.

create table if not exists public.price_history (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  sku text,
  origin text not null,
  cost_cents integer,
  extra_cost_cents integer,
  freight_cost_cents integer,
  params jsonb not null default '{}'::jsonb,
  price_before_cents integer,
  price_after_cents integer,
  compare_before_cents integer,
  compare_after_cents integer,
  applied boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists price_history_variant_idx on public.price_history (variant_id, created_at desc);

create table if not exists public.price_proposals (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected', 'applied', 'superseded')),
  current_price_cents integer,
  proposed_price_cents integer not null,
  proposed_compare_cents integer,
  delta_pct numeric,
  reason text,
  params jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  decided_at timestamptz
);
create unique index if not exists price_proposals_one_pending_per_variant
  on public.price_proposals (variant_id) where status = 'pending';

create table if not exists public.price_alerts (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  variant_id uuid references public.product_variants(id) on delete cascade,
  message text not null,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.price_sync_lock (
  id text primary key,
  locked_at timestamptz
);
insert into public.price_sync_lock (id, locked_at) values ('skus', null) on conflict (id) do nothing;

create table if not exists public.price_settings (
  id text primary key default 'default',
  auto_apply_prices boolean not null default false,
  updated_at timestamptz not null default now()
);
insert into public.price_settings (id) values ('default') on conflict (id) do nothing;
alter table public.price_settings enable row level security;
create policy price_settings_admin_all on public.price_settings for all to authenticated
  using (public.has_role(auth.uid(), 'admin'::public.app_role)) with check (public.has_role(auth.uid(), 'admin'::public.app_role));

alter table public.price_history enable row level security;
alter table public.price_proposals enable row level security;
alter table public.price_alerts enable row level security;
alter table public.price_sync_lock enable row level security;

create policy price_history_admin_read on public.price_history
  for select to authenticated using (public.has_role(auth.uid(), 'admin'::public.app_role));
create policy price_proposals_admin_all on public.price_proposals
  for all to authenticated
  using (public.has_role(auth.uid(), 'admin'::public.app_role))
  with check (public.has_role(auth.uid(), 'admin'::public.app_role));
create policy price_alerts_admin_all on public.price_alerts
  for all to authenticated
  using (public.has_role(auth.uid(), 'admin'::public.app_role))
  with check (public.has_role(auth.uid(), 'admin'::public.app_role));

-- Trava: só uma sincronização por vez (uma execução presa por mais de 10 minutos é liberada).
create or replace function public.try_acquire_price_sync_lock()
returns boolean
language sql
security definer
set search_path = public
as $$
  update public.price_sync_lock
     set locked_at = now()
   where id = 'skus'
     and (locked_at is null or locked_at < now() - interval '10 minutes')
  returning true;
$$;

create or replace function public.release_price_sync_lock()
returns void
language sql
security definer
set search_path = public
as $$
  update public.price_sync_lock set locked_at = null where id = 'skus';
$$;

revoke all on function public.try_acquire_price_sync_lock() from public, anon, authenticated;
revoke all on function public.release_price_sync_lock() from public, anon, authenticated;
grant execute on function public.try_acquire_price_sync_lock() to service_role;
grant execute on function public.release_price_sync_lock() to service_role;
