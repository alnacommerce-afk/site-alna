-- Kit: a margem vale só sobre o custo do produto (custo + frete do SKU base × unidades).
-- Frete do estado e cartão entram sem margem. Imposto: divide por (1 − imposto%), como na unidade.
-- Fórmula: ((produto × (1 + margem%)) + frete do estado + cartão) ÷ (1 − imposto%).
drop function if exists public.kit_price_v2(integer, numeric, numeric, integer);

create or replace function public.kit_price_v2(p_product integer, p_freight integer, p_margin numeric, p_tax numeric, p_card integer)
returns integer language sql immutable as $$
  select round(((p_product::numeric * (1 + coalesce(p_margin, 0) / 100)) + coalesce(p_freight, 0) + coalesce(p_card, 0)) / (1 - coalesce(p_tax, 0) / 100))::int
$$;

create or replace function public.kit_price_from_base(p_base_id uuid, p_units integer, p_freight integer, p_margin numeric, p_tax numeric, p_card integer)
returns integer language sql stable as $$
  select case when b.cost_cents is null then null
              else public.kit_price_v2(((b.cost_cents + coalesce(b.freight_cost_cents, 0)) * p_units)::int, p_freight, p_margin, p_tax, p_card)
         end
    from public.product_variants b
   where b.id = p_base_id
$$;

-- Recalcula todos os kits existentes com a nova regra.
update public.product_variants k
   set price_cents = coalesce(public.kit_price_from_base(k.kit_of_variant_id, k.kit_units, k.kit_freight_cents, k.kit_margin_pct, k.kit_tax_pct, k.kit_card_cents), k.price_cents)
 where k.kit_of_variant_id is not null;
