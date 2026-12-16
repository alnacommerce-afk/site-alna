-- Kit: permitir editar as unidades do kit (ex.: 40 unid → 20 unid).
-- Ao mudar as unidades, o banco recalcula estoque, preço, custo e peso do kit a partir da base.
-- Bloqueia a mudança se o kit tiver pedidos pendentes de pagamento (o débito de estoque usaria a nova quantidade).

create or replace function public.kit_recalc_on_units_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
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
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists product_variants_kit_units_recalc on public.product_variants;
create trigger product_variants_kit_units_recalc
  before update of kit_units on public.product_variants
  for each row
  when (new.kit_of_variant_id is not null)
  execute function public.kit_recalc_on_units_change();
