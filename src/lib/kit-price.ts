// Preço do kit = preço da variação base × unidades × (1 − desconto do kit).
// Espelha a função do banco (kit_initial_stock / sync_kit_prices): arredonda para centavos.
export function kitPriceCents(baseCents: number, units: number, discountPct: number): number {
  const gross = baseCents * units;
  return Math.round((gross * (100 - discountPct)) / 100);
}
