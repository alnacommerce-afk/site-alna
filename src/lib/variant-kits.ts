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
