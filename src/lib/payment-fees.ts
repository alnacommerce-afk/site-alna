// Espelha as taxas do checkout (supabase/functions/checkout-create) para mostrar ao cliente o total certo
// antes de confirmar. As taxas vêm da API da Asaas (função `asaas-fees`); enquanto não chegam, usa os
// valores de contingência abaixo. O servidor é quem cobra de verdade: mantenha os dois alinhados.
import { supabase } from "@/integrations/supabase/client";

export type FeeTier = { max: number; pct: number };
type FeeRates = { tiers: FeeTier[]; cardFixedCents: number; pixFixedCents: number };

// Contingência: promoção vigente conhecida. Só vale se a API não responder.
let rates: FeeRates = {
  tiers: [
    { max: 1, pct: 0.0199 },
    { max: 6, pct: 0.0249 },
    { max: 12, pct: 0.0299 },
  ],
  cardFixedCents: 49,
  pixFixedCents: 99,
};

/** Carrega as taxas vigentes da conta pela API. Se falhar, mantém a contingência. */
export async function loadAccountRates(): Promise<void> {
  try {
    const { data, error } = await supabase.functions.invoke("asaas-fees", { method: "GET" });
    if (error || !data || data.source !== "api") return;
    rates = {
      tiers: data.card.tiers as FeeTier[],
      cardFixedCents: Number(data.card.fixedCents),
      pixFixedCents: Number(data.pix.fixedCents),
    };
  } catch {
    // mantém a contingência
  }
}

export function cardFeePercentFor(installmentCount: number): number {
  const tier = rates.tiers.find((t) => installmentCount <= t.max);
  return (tier ?? rates.tiers[rates.tiers.length - 1])!.pct;
}

/**
 * Parcelas que somam exatamente o total (centavo a centavo): as n-1 primeiras valem o piso da divisão
 * e a última recebe a diferença. O Asaas faz o mesmo quando recebe `totalValue` (ver checkout-create).
 */
export function installmentSplit(
  totalCents: number,
  n: number,
): { perCents: number; lastCents: number } {
  const perCents = Math.floor(totalCents / n);
  return { perCents, lastCents: totalCents - perCents * (n - 1) };
}

/**
 * Preço único (decisão do dono, 10/12/2026): o total é a lista, igual no Pix, no cartão à vista e no
 * parcelado. A taxa da Asaas é custo da loja, coberto pela cobertura já embutida no preço. Não existe
 * desconto nem acréscimo por forma de pagamento; por isso o checkout não mostra "Desconto da loja".
 * Espelha supabase/functions/checkout-create, que cobra exatamente o mesmo valor.
 */
export function checkoutTotals(params: {
  listCents: number;
  paymentMethod: "pix" | "credit_card";
  installmentCount: number;
}): { chargedCents: number } {
  return { chargedCents: Math.max(0, params.listCents) };
}
