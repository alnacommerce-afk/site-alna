// Kits (Admin > Catálogo > "Variação com kit") são uma linha a mais no carrinho, mas na prática são
// N unidades da variação base. Para o frete, a etiqueta e a cobrança baterem com o carrinho comum,
// cada linha de kit é expandida em base × unidades antes de entrar no packOrder: 1 kit de 80 socadores
// vira 80 socadores lado a lado, com as medidas e o peso da base (não as cópias da linha do kit).
//
// Usado por calculate-shipping, checkout-create, generate-shipping-label e get-order-shipment-info.
import type { SupabaseClient } from "jsr:@supabase/supabase-js@2";

import { packOrder, type PackItem, type Parcel } from "./package-dimensions.ts";

export type PackableVariant = {
  kit_of_variant_id?: string | null;
  kit_units?: number | null;
  package_height_cm: number | null;
  package_width_cm: number | null;
  package_length_cm: number | null;
  package_weight_kg: number | null;
};

export type PackLine = { variant: PackableVariant | null; quantity: number };

const BASE_COLUMNS =
  "id, package_height_cm, package_width_cm, package_length_cm, package_weight_kg";

// Monta a caixa única do pedido a partir das linhas (variante + quantidade), expandindo kits.
export async function packKitAwareOrder(
  admin: SupabaseClient,
  lines: PackLine[],
): Promise<Parcel> {
  const baseIds = [
    ...new Set(
      lines
        .map((line) => line.variant?.kit_of_variant_id)
        .filter((id): id is string => Boolean(id)),
    ),
  ];

  const bases = new Map<string, PackableVariant>();
  if (baseIds.length > 0) {
    const { data, error } = await admin
      .from("product_variants")
      .select(BASE_COLUMNS)
      .in("id", baseIds);
    if (error) throw error;
    for (const base of (data ?? []) as (PackableVariant & { id: string })[]) {
      bases.set(base.id, base);
    }
  }

  const items: PackItem[] = lines.map(({ variant, quantity }) => {
    if (!variant) {
      return { quantity, height_cm: null, width_cm: null, length_cm: null, weight_kg: null };
    }
    if (!variant.kit_of_variant_id) {
      return {
        quantity,
        height_cm: variant.package_height_cm,
        width_cm: variant.package_width_cm,
        length_cm: variant.package_length_cm,
        weight_kg: variant.package_weight_kg,
      };
    }
    const base = bases.get(variant.kit_of_variant_id);
    if (!base) throw new Error("Kit sem variação base cadastrada.");
    const units = variant.kit_units && variant.kit_units > 0 ? variant.kit_units : 1;
    return {
      quantity: quantity * units,
      height_cm: base.package_height_cm,
      width_cm: base.package_width_cm,
      length_cm: base.package_length_cm,
      weight_kg: base.package_weight_kg,
    };
  });

  return packOrder(items);
}
