// Kits de variação (ex.: "Mesa . 10 unid" = 10 unidades da variação base). Regras de exibição, sem dependências
// para o mesmo código rodar no site e nos testes.

export type KitLike = {
  id: string;
  price_cents: number;
  kit_of_variant_id?: string | null;
  kit_units?: number | null;
};

export type KitView = {
  units: number;
  /** Preço total do kit. */
  totalCents: number;
  /** Preço de cada unidade dentro do kit (arredondado ao centavo). */
  unitCents: number;
  /** Preço de uma unidade avulsa (variação base). */
  baseUnitCents: number;
  /** Economia total versus comprar as unidades avulsas (0 se não houver). */
  savingsCents: number;
  /** Economia em % versus unidades avulsas (inteiro). */
  savingsPct: number;
};

/** Dados de exibição de um kit; null se a variação não é um kit válido ou a base não existe. */
export function kitView(kit: KitLike, variants: KitLike[], baseUnitOverride?: number): KitView | null {
  if (!kit.kit_of_variant_id || !kit.kit_units || kit.kit_units < 2) return null;
  const base = variants.find((v) => v.id === kit.kit_of_variant_id);
  const baseUnitCents = baseUnitOverride ?? base?.price_cents ?? 0;
  if (!(baseUnitCents > 0) || !(kit.price_cents > 0)) return null;
  const units = kit.kit_units;
  const avulsoCents = baseUnitCents * units;
  const savingsCents = Math.max(0, avulsoCents - kit.price_cents);
  return {
    units,
    totalCents: kit.price_cents,
    unitCents: Math.round(kit.price_cents / units),
    baseUnitCents,
    savingsCents,
    savingsPct: avulsoCents > 0 ? Math.round((savingsCents / avulsoCents) * 100) : 0,
  };
}

export type KitDisplay =
  /** R$/un do kit menor que o avulso: mostra R$/un e a economia. */
  | { mode: "per_unit"; units: number; totalCents: number; unitCents: number; baseUnitCents: number; savingsCents: number; savingsPct: number }
  /** R$/un igual ou maior que o avulso, mas o total atinge o frete grátis: mostra total + frete grátis, sem R$/un. */
  | { mode: "free_shipping"; units: number; totalCents: number }
  /** R$/un igual ou maior e total abaixo do frete grátis: só quantidade e total. */
  | { mode: "total_only"; units: number; totalCents: number };

/**
 * Regra de exibição dos kits (pedido do dono, 21/12/2026). Compara o R$/un do kit com o avulso da mesma variação.
 * O frete grátis vem de Admin > Envio/Frete (site_settings.free_shipping_threshold_cents), nunca de número fixo.
 * Nenhum selo pode anunciar kit mais caro por unidade como se fosse vantagem.
 */
export function kitDisplay(kit: KitLike, variants: KitLike[], freeShippingCents: number | null): KitDisplay | null {
  const view = kitView(kit, variants);
  if (!view) return null;
  const { units, totalCents, baseUnitCents } = view;
  if (totalCents / units < baseUnitCents) {
    return {
      mode: "per_unit",
      units,
      totalCents,
      unitCents: view.unitCents,
      baseUnitCents,
      savingsCents: view.savingsCents,
      savingsPct: view.savingsPct,
    };
  }
  if (freeShippingCents != null && freeShippingCents > 0 && totalCents >= freeShippingCents) {
    return { mode: "free_shipping", units, totalCents };
  }
  return { mode: "total_only", units, totalCents };
}
