-- Kit com desconto próprio: preço = base × unidades × (1 − desconto%), em centavos.
-- Ex.: base R$ 1,00 × 10 unid com 10% → R$ 9,00. Só afeta kits (sem SKU, fora da Precificação).
alter table public.product_variants
  add column if not exists kit_discount_pct numeric(5,2) not null default 0;

alter table public.product_variants
  drop constraint if exists product_variants_kit_discount_check;
alter table public.product_variants
  add constraint product_variants_kit_discount_check
  check (kit_discount_pct >= 0 and kit_discount_pct < 100);

create or replace function public.kit_initial_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.kit_of_variant_id is not null then
    select coalesce(floor(b.stock_quantity::numeric / new.kit_units)::int, 0),
           round(b.price_cents::numeric * new.kit_units * (100 - new.kit_discount_pct) / 100)::int,
           case when b.cost_cents is null then null else b.cost_cents * new.kit_units end,
           case when b.extra_cost_cents is null then null else b.extra_cost_cents * new.kit_units end,
           case when b.freight_cost_cents is null then null else b.freight_cost_cents * new.kit_units end
      into new.stock_quantity, new.price_cents, new.cost_cents, new.extra_cost_cents, new.freight_cost_cents
      from public.product_variants b
     where b.id = new.kit_of_variant_id;
  end if;
  return new;
end;
$$;

create or replace function public.sync_kit_prices()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.product_variants k
     set price_cents = round(new.price_cents::numeric * k.kit_units * (100 - k.kit_discount_pct) / 100)::int,
         cost_cents = case when new.cost_cents is null then null else new.cost_cents * k.kit_units end,
         extra_cost_cents = case when new.extra_cost_cents is null then null else new.extra_cost_cents * k.kit_units end,
         freight_cost_cents = case when new.freight_cost_cents is null then null else new.freight_cost_cents * k.kit_units end
   where k.kit_of_variant_id = new.id;
  return new;
end;
$$;

-- Atualiza o preço dos kits já existentes com a regra nova (sem desconto = mesmo valor de hoje).
update public.product_variants k
   set price_cents = round(b.price_cents::numeric * k.kit_units * (100 - k.kit_discount_pct) / 100)::int
  from public.product_variants b
 where b.id = k.kit_of_variant_id;

-- Recalcula o preço do kit quando muda o desconto ou as unidades (aplicado no banco como kit_desconto_recalc).
create or replace function public.kit_recalc_price_on_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare base_price int;
begin
  if new.kit_of_variant_id is not null
     and (new.kit_discount_pct is distinct from old.kit_discount_pct or new.kit_units is distinct from old.kit_units) then
    select b.price_cents into base_price from public.product_variants b where b.id = new.kit_of_variant_id;
    if base_price is not null then
      new.price_cents := round(base_price::numeric * new.kit_units * (100 - new.kit_discount_pct) / 100)::int;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists product_variants_kit_recalc_price on public.product_variants;
create trigger product_variants_kit_recalc_price
  before update of kit_discount_pct, kit_units on public.product_variants
  for each row
  when (new.kit_of_variant_id is not null)
  execute function public.kit_recalc_price_on_change();
