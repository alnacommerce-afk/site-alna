-- Kit: margem (multiplica), imposto (mesma lógica da unidade: divide por 1 − imposto%) e cartão (R$ uma vez por venda).
-- Base do kit = (custo + frete da API do SKU base) × unidades + frete do estado. Desconto do kit deixa de ser usado.
alter table public.product_variants
  add column if not exists kit_margin_pct numeric not null default 10,
  add column if not exists kit_tax_pct numeric,
  add column if not exists kit_card_cents integer not null default 100;

update public.product_variants k
   set kit_tax_pct = b.tax_rate_pct
  from public.product_variants b
 where b.id = k.kit_of_variant_id and k.kit_tax_pct is null;

create or replace function public.kit_price_v2(p_subtotal integer, p_margin numeric, p_tax numeric, p_card integer)
returns integer language sql immutable as $$
  select round(((p_subtotal::numeric * (1 + coalesce(p_margin, 0) / 100)) + coalesce(p_card, 0)) / (1 - coalesce(p_tax, 0) / 100))::int
$$;

create or replace function public.kit_price_from_base(p_base_id uuid, p_units integer, p_freight integer, p_margin numeric, p_tax numeric, p_card integer)
returns integer language sql stable as $$
  select case when b.cost_cents is null then null
              else public.kit_price_v2(((b.cost_cents + coalesce(b.freight_cost_cents, 0)) * p_units + coalesce(p_freight, 0))::int, p_margin, p_tax, p_card)
         end
    from public.product_variants b
   where b.id = p_base_id
$$;

create or replace function public.kit_initial_stock()
returns trigger language plpgsql security definer set search_path to 'public' as $function$
declare b public.product_variants%rowtype;
begin
  if new.kit_of_variant_id is not null then
    select * into b from public.product_variants where id = new.kit_of_variant_id;
    if found then
      new.stock_quantity := coalesce(floor(b.stock_quantity::numeric / new.kit_units)::int, 0);
      new.cost_cents := case when b.cost_cents is null then null else b.cost_cents * new.kit_units end;
      new.extra_cost_cents := case when b.extra_cost_cents is null then null else b.extra_cost_cents * new.kit_units end;
      new.freight_cost_cents := case when b.freight_cost_cents is null then null else b.freight_cost_cents * new.kit_units end;
      new.name := b.name || ' X ' || new.kit_units::text || ' UNID';
      new.kit_tax_pct := coalesce(new.kit_tax_pct, b.tax_rate_pct);
      new.price_cents := coalesce(public.kit_price_from_base(b.id, new.kit_units, new.kit_freight_cents, new.kit_margin_pct, new.kit_tax_pct, new.kit_card_cents), new.price_cents);
    end if;
  end if;
  return new;
end;
$function$;

create or replace function public.kit_recalc_price_on_change()
returns trigger language plpgsql security definer set search_path to 'public' as $function$
begin
  if new.kit_of_variant_id is not null
     and (new.kit_margin_pct is distinct from old.kit_margin_pct
          or new.kit_tax_pct is distinct from old.kit_tax_pct
          or new.kit_card_cents is distinct from old.kit_card_cents
          or new.kit_units is distinct from old.kit_units
          or new.kit_freight_cents is distinct from old.kit_freight_cents) then
    new.price_cents := coalesce(public.kit_price_from_base(new.kit_of_variant_id, new.kit_units, new.kit_freight_cents, new.kit_margin_pct, new.kit_tax_pct, new.kit_card_cents), new.price_cents);
  end if;
  return new;
end;
$function$;

drop trigger if exists product_variants_kit_recalc_price on public.product_variants;
create trigger product_variants_kit_recalc_price
  before update of kit_margin_pct, kit_tax_pct, kit_card_cents, kit_units, kit_freight_cents on public.product_variants
  for each row when (new.kit_of_variant_id is not null)
  execute function public.kit_recalc_price_on_change();

create or replace function public.sync_kit_prices()
returns trigger language plpgsql security definer set search_path to 'public' as $function$
begin
  update public.product_variants k
     set price_cents = coalesce(public.kit_price_from_base(new.id, k.kit_units, k.kit_freight_cents, k.kit_margin_pct, k.kit_tax_pct, k.kit_card_cents), k.price_cents),
         cost_cents = case when new.cost_cents is null then null else new.cost_cents * k.kit_units end,
         extra_cost_cents = case when new.extra_cost_cents is null then null else new.extra_cost_cents * k.kit_units end,
         freight_cost_cents = case when new.freight_cost_cents is null then null else new.freight_cost_cents * k.kit_units end
   where k.kit_of_variant_id = new.id;
  return new;
end;
$function$;

-- Recalcula todos os kits existentes com a nova regra (margem 10%, cartão R$ 1,00, imposto do SKU base).
update public.product_variants k
   set price_cents = coalesce(public.kit_price_from_base(k.kit_of_variant_id, k.kit_units, k.kit_freight_cents, k.kit_margin_pct, k.kit_tax_pct, k.kit_card_cents), k.price_cents)
 where k.kit_of_variant_id is not null;
