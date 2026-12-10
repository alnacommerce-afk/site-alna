-- Kit: preço e custo acompanham a variação base × unidades do kit.
-- O preço vem da sincronização de SKUs (Precificação): quando a base muda, o kit muda junto.
-- Ex.: base R$ 1,00 → kit de 15 = R$ 15,00; base R$ 1,01 → kit de 15 = R$ 15,15.

-- Ao criar o kit, preço e custo já nascem × N (o valor digitado no admin não manda).
create or replace function public.kit_initial_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.kit_of_variant_id is not null then
    select coalesce(floor(b.stock_quantity::numeric / new.kit_units)::int, 0),
           b.price_cents * new.kit_units,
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

-- Quando a sincronização muda o preço/custo da base, os kits acompanham.
create or replace function public.sync_kit_prices()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.product_variants k
     set price_cents = new.price_cents * k.kit_units,
         cost_cents = case when new.cost_cents is null then null else new.cost_cents * k.kit_units end,
         extra_cost_cents = case when new.extra_cost_cents is null then null else new.extra_cost_cents * k.kit_units end,
         freight_cost_cents = case when new.freight_cost_cents is null then null else new.freight_cost_cents * k.kit_units end
   where k.kit_of_variant_id = new.id;
  return new;
end;
$$;

drop trigger if exists product_variants_sync_kit_prices on public.product_variants;
create trigger product_variants_sync_kit_prices
  after update of price_cents, cost_cents, extra_cost_cents, freight_cost_cents on public.product_variants
  for each row
  when (new.kit_of_variant_id is null and (
    old.price_cents is distinct from new.price_cents or
    old.cost_cents is distinct from new.cost_cents or
    old.extra_cost_cents is distinct from new.extra_cost_cents or
    old.freight_cost_cents is distinct from new.freight_cost_cents))
  execute function public.sync_kit_prices();
