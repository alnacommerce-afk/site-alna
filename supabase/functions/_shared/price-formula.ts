// Fórmula única de precificação da loja (planilha do dono). Usada pela sincronização (edge function
// sync-skus) e pela tela Admin > Precificação. Nenhuma outra parte do sistema pode calcular ou gravar
// preço de venda. Arquivo puro (sem imports): vale tanto para Deno quanto para o build do site.
//
// Preço final = (Custo API + Cartão fixo por unidade) ÷ (1 − (Imposto% + Margem% + Cupom% + Frete% +
//               Margem promo% + Desconto%))
// Cada componente percentual, em reais = percentual × preço final (arredondado em centavos).
// Preço "de" (vitrine, riscado) = preço final ÷ (1 − desconto%), só quando há desconto.

export const PRICE_TOLERANCE_PP = 0.1; // tolerância (em pontos percentuais) do conferido componente ÷ preço
export const SYNC_APPROVAL_THRESHOLD_PCT = 5; // variação acima disso vai para fila de aprovação

export type PriceParams = {
  taxPct: number; // Imposto (%)
  marginPct: number; // Margem (%)
  couponPct: number; // Média em cupom (%)
  shippingPct: number; // Custo do frete (%)
  promoPct: number; // Margem p/ promo (%)
  discountPct: number; // Desconto no anúncio (%)
};

export type PriceInputs = PriceParams & {
  costCents: number; // Custo (API), em centavos
  cardFixedCents: number; // Cartão: valor fixo em centavos por unidade
};

export type PriceComponents = {
  tax: number;
  margin: number;
  coupon: number;
  shipping: number;
  promo: number;
  discount: number;
  card: number;
};

export type PriceResult =
  | {
      ok: true;
      priceCents: number;
      compareAtCents: number | null;
      components: PriceComponents;
      sumPct: number;
    }
  | { ok: false; reason: string };

const isNonNegInt = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0;
const isNonNegPct = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= 0;

export function calculatePriceByMargin(input: PriceInputs): PriceResult {
  if (!isNonNegInt(input.costCents)) return { ok: false, reason: "custo inválido" };
  if (!isNonNegInt(input.cardFixedCents)) return { ok: false, reason: "cartão (R$) inválido" };
  const pcts = [
    input.taxPct,
    input.marginPct,
    input.couponPct,
    input.shippingPct,
    input.promoPct,
    input.discountPct,
  ];
  if (!pcts.every(isNonNegPct)) return { ok: false, reason: "percentual inválido" };

  const sumPct = pcts.reduce((a, b) => a + b, 0);
  if (sumPct >= 100)
    return { ok: false, reason: `soma dos percentuais ${sumPct.toFixed(2)}% ≥ 100%` };

  const base = input.costCents + input.cardFixedCents;
  if (base <= 0) return { ok: false, reason: "custo zero" };

  const priceCents = Math.round(base / (1 - sumPct / 100));
  if (priceCents <= 0) return { ok: false, reason: "preço calculado zero" };

  const pctOf = (pct: number) => Math.round((priceCents * pct) / 100);
  const components: PriceComponents = {
    tax: pctOf(input.taxPct),
    margin: pctOf(input.marginPct),
    coupon: pctOf(input.couponPct),
    shipping: pctOf(input.shippingPct),
    promo: pctOf(input.promoPct),
    discount: pctOf(input.discountPct),
    card: input.cardFixedCents,
  };

  // Conferência: cada componente percentual, dividido pelo preço final, precisa reproduzir o percentual
  // configurado (tolerância de 0,1 ponto percentual, só por arredondamento de centavos).
  const checks: [number, number][] = [
    [components.tax, input.taxPct],
    [components.margin, input.marginPct],
    [components.coupon, input.couponPct],
    [components.shipping, input.shippingPct],
    [components.promo, input.promoPct],
    [components.discount, input.discountPct],
  ];
  // Em preços baixos, arredondar para centavos já muda o % em mais de 0,1 p.p. (ex.: R$ 3,78 com margem
  // de 30% dá 113,4 centavos → 113 = 29,89%). A tolerância é a maior entre 0,1 p.p. e meio centavo.
  const roundingPp = (0.5 / priceCents) * 100;
  const tolerancePp = Math.max(PRICE_TOLERANCE_PP, roundingPp);
  for (const [cents, pct] of checks) {
    const realPct = (cents / priceCents) * 100;
    if (Math.abs(realPct - pct) > tolerancePp) {
      return {
        ok: false,
        reason: `componente fora da tolerância (${realPct.toFixed(2)}% × ${pct.toFixed(2)}%)`,
      };
    }
  }

  const compareAtCents =
    input.discountPct > 0 && input.discountPct < 100
      ? Math.round(priceCents / (1 - input.discountPct / 100))
      : null;

  return { ok: true, priceCents, compareAtCents, components, sumPct };
}
