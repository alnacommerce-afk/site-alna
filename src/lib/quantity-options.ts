// Opções de quantidade (ex.: 10, 25, 50 unidades) cadastradas à mão pelo admin.
// Regras de exibição e preço. Sem dependências: o mesmo código roda no site e nos testes.
//
// Preço: N × preço unitário da cor/tamanho selecionado (soma das variações escolhidas).
// O servidor (checkout-create) já recalcula tudo a partir da quantidade e do preço cadastrado;
// aqui só mostramos o que o servidor vai cobrar.

/** Cupom divulgado no selo e no carrinho. Mínimo confirmado no banco: R$ 250,00, 5%, ativo. */
export const QUANTITY_COUPON_CODE = "ALNA5%OFF";
export const QUANTITY_COUPON_MIN_CENTS = 25000;
/** Quantidade a partir da qual a cotação no WhatsApp aparece (única condição de cotação manual). */
export const QUOTE_MIN_UNITS = 50;

export type QuantityOptionView = {
  units: number;
  unitCents: number;
  totalCents: number;
  /** Há estoque para as N unidades das variações escolhidas. */
  available: boolean;
  /** Total igual ou acima do frete grátis. */
  freeShipping: boolean;
  /** Total a partir de R$ 250,00 (valor exato qualifica, igual ao checkout). */
  couponOff: boolean;
  /** Quantidade igual ou acima de 50: mostra "Cotar no WhatsApp". */
  quoteOnWhatsapp: boolean;
  /** Primeira opção disponível que atinge o frete grátis (destaque visual). */
  highlight: boolean;
};

/**
 * Monta as opções exibidas para um produto.
 * - `enabled` é o interruptor do produto (products.quantity_options_enabled).
 * - Só opções ativas entram. Sem preço unitário válido, não mostra nada.
 */
export function buildQuantityOptionViews(input: {
  enabled: boolean;
  options: { units: number; active: boolean }[];
  unitCents: number;
  stock: number;
  freeShippingThresholdCents: number | null;
}): QuantityOptionView[] {
  const { enabled, options, unitCents, stock, freeShippingThresholdCents } = input;
  if (!enabled || unitCents <= 0) return [];

  const units = [...new Set(options.filter((o) => o.active).map((o) => o.units))]
    .filter((u) => Number.isInteger(u) && u > 0)
    .sort((a, b) => a - b);

  let highlightAssigned = false;
  return units.map((n) => {
    const totalCents = unitCents * n;
    const freeShipping =
      freeShippingThresholdCents !== null && totalCents >= freeShippingThresholdCents;
    const available = stock >= n;
    const highlight = !highlightAssigned && freeShipping && available;
    if (highlight) highlightAssigned = true;
    return {
      units: n,
      unitCents,
      totalCents,
      available,
      freeShipping,
      couponOff: totalCents >= QUANTITY_COUPON_MIN_CENTS, // mesmo critério do checkout: valor exato qualifica
      quoteOnWhatsapp: n >= QUOTE_MIN_UNITS,
      highlight,
    };
  });
}

/**
 * Selo para os cards da listagem: menor quantidade ativa que chega ao frete grátis,
 * usando o preço unitário mais baixo do produto como referência. null se não houver.
 */
export function freeShippingUnitsForCard(input: {
  enabled: boolean;
  options: { units: number; active: boolean }[];
  referenceUnitCents: number;
  freeShippingThresholdCents: number | null;
}): number | null {
  const { enabled, options, referenceUnitCents, freeShippingThresholdCents } = input;
  if (!enabled || referenceUnitCents <= 0 || freeShippingThresholdCents === null) return null;
  const reached = options
    .filter((o) => o.active && Number.isInteger(o.units) && o.units > 0)
    .map((o) => o.units)
    .filter((u) => referenceUnitCents * u >= freeShippingThresholdCents)
    .sort((a, b) => a - b);
  return reached[0] ?? null;
}

/** Mensagem pré-preenchida para a cotação: produto, cor/tamanho, quantidade e valor calculado. */
export function buildQuoteWhatsappUrl(input: {
  whatsappUrl: string;
  productTitle: string;
  variantLabel: string | null;
  units: number;
  totalCents: number;
}): string {
  const variant = input.variantLabel ? ` (${input.variantLabel})` : "";
  const total = (input.totalCents / 100).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
  const text =
    `Olá! Quero cotar ${input.units} unidades de ${input.productTitle}${variant}. ` +
    `Pelo site, o valor calculado é ${total}. Podem me passar a condição para essa quantidade?`;
  return `${input.whatsappUrl}?text=${encodeURIComponent(text)}`;
}
