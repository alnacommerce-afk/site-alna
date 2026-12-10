-- Variação com kit: um SKU "15 unid" que vende 15 unidades da variação base (sempre base de 1 unidade).
-- O estoque do kit NÃO é guardado à mão: é floor(estoque da base ÷ unidades do kit), mantido por gatilho.
-- Cada venda do kit debita N unidades da base. Nada é criado automaticamente.

alter table public.product_variants
  add column if not exists kit_of_variant_id uuid references public.product_variants(id) on delete cascade,
  add column if not exists kit_units integer;

alter table public.product_variants
  add constraint product_variants_kit_units_check
  check (kit_units is null or kit_units >= 2);

alter table public.product_variants
  add constraint product_variants_kit_consistency_check
  check ((kit_of_variant_id is null and kit_units is null) or (kit_of_variant_id is not null and kit_units is not null));

-- Estoque inicial do kit ao criar: já nasce com o valor correto.
create or replace function public.kit_initial_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.kit_of_variant_id is not null then
    select coalesce(floor(b.stock_quantity::numeric / new.kit_units)::int, 0)
      into new.stock_quantity
      from public.product_variants b
     where b.id = new.kit_of_variant_id;
  end if;
  return new;
end;
$$;

drop trigger if exists product_variants_kit_initial_stock on public.product_variants;
create trigger product_variants_kit_initial_stock
  before insert on public.product_variants
  for each row execute function public.kit_initial_stock();

-- Quando o estoque da base muda (venda, ajuste no admin), recalcula todos os kits dela.
create or replace function public.sync_kit_stock()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.product_variants k
     set stock_quantity = greatest(floor(new.stock_quantity::numeric / k.kit_units)::int, 0)
   where k.kit_of_variant_id = new.id;
  return new;
end;
$$;

drop trigger if exists product_variants_sync_kit_stock on public.product_variants;
create trigger product_variants_sync_kit_stock
  after update of stock_quantity on public.product_variants
  for each row
  when (new.kit_of_variant_id is null and old.stock_quantity is distinct from new.stock_quantity)
  execute function public.sync_kit_stock();

-- Débito por pedido: item de kit debita N unidades da base (o kit em si não é debitado).
create or replace function public.debit_stock_on_paid()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.stock_debited_at is null and new.status::text in ('paid', 'shipped', 'completed') then
    with items as (
      select coalesce(pv.kit_of_variant_id, pv.id) as base_id,
             oi.quantity * coalesce(pv.kit_units, 1) as units
        from public.order_items oi
        join public.product_variants pv on pv.id = oi.product_variant_id
       where oi.order_id = new.id
    ),
    agg as (
      select base_id, sum(units)::int as qty from items group by base_id
    )
    update public.product_variants v
       set stock_quantity = greatest(v.stock_quantity - agg.qty, 0)
      from agg
     where v.id = agg.base_id;
    new.stock_debited_at := now();
  end if;
  return new;
end;
$$;
