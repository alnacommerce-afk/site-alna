-- Kit: preço = (valor da unidade × unidades + frete do estado) × (1 − desconto).
-- O frete entra no preço de propósito: o kit fica acima do frete grátis (R$ 150) e a loja paga o frete.
-- Nome automático do anúncio: "<nome da base> X <unidades> UNID" (ex.: TABUA CANELADA X 15 UNID).
-- Kits já existentes ficam com kit_freight_cents nulo (tratado como 0), então o preço deles não muda agora.

alter table public.product_variants
  add column if not exists kit_state_uf text,
  add column if not exists kit_freight_cents integer,
  add column if not exists kit_freight_checked_at timestamptz;

-- Um kit por (base, quantidade): não aceita o mesmo SKU com a mesma quantidade duas vezes.
create unique index if not exists product_variants_kit_base_units_key
  on public.product_variants (kit_of_variant_id, kit_units)
  where kit_of_variant_id is not null;

-- Fórmula única do preço do kit (usada pelos gatilhos abaixo).
create or replace function public.kit_price_cents(
  p_base_price integer,
  p_units integer,
  p_freight integer,
  p_discount numeric
) returns integer
language sql
immutable
as $$
  select round((p_base_price::numeric * p_units + coalesce(p_freight, 0)) * (100 - p_discount) / 100)::int
$$;

-- Insert do kit: estoque, preço (com frete), custos e nome automático.
create or replace function public.kit_initial_stock()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  if new.kit_of_variant_id is not null then
    select coalesce(floor(b.stock_quantity::numeric / new.kit_units)::int, 0),
           public.kit_price_cents(b.price_cents, new.kit_units, new.kit_freight_cents, new.kit_discount_pct),
           case when b.cost_cents is null then null else b.cost_cents * new.kit_units end,
           case when b.extra_cost_cents is null then null else b.extra_cost_cents * new.kit_units end,
           case when b.freight_cost_cents is null then null else b.freight_cost_cents * new.kit_units end,
           b.name || ' X ' || new.kit_units::text || ' UNID'
      into new.stock_quantity, new.price_cents, new.cost_cents, new.extra_cost_cents,
           new.freight_cost_cents, new.name
      from public.product_variants b
     where b.id = new.kit_of_variant_id;
  end if;
  return new;
end;
$function$;

-- Desconto, unidades ou frete do kit mudam: recalcula o preço.
create or replace function public.kit_recalc_price_on_change()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare base_price int;
begin
  if new.kit_of_variant_id is not null
     and (new.kit_discount_pct is distinct from old.kit_discount_pct
          or new.kit_units is distinct from old.kit_units
          or new.kit_freight_cents is distinct from old.kit_freight_cents) then
    select b.price_cents into base_price from public.product_variants b where b.id = new.kit_of_variant_id;
    if base_price is not null then
      new.price_cents := public.kit_price_cents(base_price, new.kit_units, new.kit_freight_cents, new.kit_discount_pct);
    end if;
  end if;
  return new;
end;
$function$;

drop trigger if exists product_variants_kit_recalc_price on public.product_variants;
create trigger product_variants_kit_recalc_price
  before update of kit_discount_pct, kit_units, kit_freight_cents on public.product_variants
  for each row when (new.kit_of_variant_id is not null)
  execute function public.kit_recalc_price_on_change();

-- Unidades mudam: estoque, custos, peso e nome do kit (regra de pedidos pendentes mantida).
create or replace function public.kit_recalc_on_units_change()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  base_row public.product_variants%rowtype;
begin
  if new.kit_of_variant_id is not null and new.kit_units is distinct from old.kit_units then
    if exists (
      select 1
        from public.order_items oi
        join public.orders o on o.id = oi.order_id
       where oi.product_variant_id = new.id
         and o.status = 'pending'
    ) then
      raise exception 'Este kit tem pedidos aguardando pagamento. Altere as unidades depois que eles forem pagos ou cancelados.';
    end if;

    select * into base_row from public.product_variants where id = new.kit_of_variant_id;
    if found then
      new.stock_quantity := greatest(floor(base_row.stock_quantity::numeric / new.kit_units)::int, 0);
      new.cost_cents := case when base_row.cost_cents is null then null else base_row.cost_cents * new.kit_units end;
      new.extra_cost_cents := case when base_row.extra_cost_cents is null then null else base_row.extra_cost_cents * new.kit_units end;
      new.freight_cost_cents := case when base_row.freight_cost_cents is null then null else base_row.freight_cost_cents * new.kit_units end;
      new.package_weight_kg := case when base_row.package_weight_kg is null then null else base_row.package_weight_kg * new.kit_units end;
      new.name := base_row.name || ' X ' || new.kit_units::text || ' UNID';
    end if;
  end if;
  return new;
end;
$function$;

-- Preço da base mudou (sincronização): recalcula os kits com o frete guardado.
create or replace function public.sync_kit_prices()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  update public.product_variants k
     set price_cents = public.kit_price_cents(new.price_cents, k.kit_units, k.kit_freight_cents, k.kit_discount_pct),
         cost_cents = case when new.cost_cents is null then null else new.cost_cents * k.kit_units end,
         extra_cost_cents = case when new.extra_cost_cents is null then null else new.extra_cost_cents * k.kit_units end,
         freight_cost_cents = case when new.freight_cost_cents is null then null else new.freight_cost_cents * k.kit_units end
   where k.kit_of_variant_id = new.id;
  return new;
end;
$function$;

-- Nome da base mudou (ex.: tirar "X 1 UND" no catálogo): o nome do kit acompanha.
create or replace function public.sync_kit_names()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $function$
begin
  update public.product_variants k
     set name = new.name || ' X ' || k.kit_units::text || ' UNID'
   where k.kit_of_variant_id = new.id;
  return new;
end;
$function$;

drop trigger if exists product_variants_sync_kit_names on public.product_variants;
create trigger product_variants_sync_kit_names
  after update of name on public.product_variants
  for each row when (new.kit_of_variant_id is null and old.name is distinct from new.name)
  execute function public.sync_kit_names();
