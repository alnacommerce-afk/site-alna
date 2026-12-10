import { test } from "node:test";
import assert from "node:assert/strict";

import { calculatePriceByMargin } from "../../supabase/functions/_shared/price-formula.ts";

// Exemplo obrigatório da planilha do dono: custo 2,12; imposto 0,95%; cartão 1,00 fixo; margem 29,92%;
// cupom 0%; frete 0%; margem promo 10,04%; desconto 0% → preço final 5,28.
const planilha = {
  costCents: 212,
  cardFixedCents: 100,
  taxPct: 0.95,
  marginPct: 29.92,
  couponPct: 0,
  shippingPct: 0,
  promoPct: 10.04,
  discountPct: 0,
};

test("exemplo da planilha: preço 5,28 e componentes 0,05 / 1,58 / 0,53", () => {
  const r = calculatePriceByMargin(planilha);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.priceCents, 528);
  assert.equal(r.components.tax, 5);
  assert.equal(r.components.margin, 158);
  assert.equal(r.components.promo, 53);
  assert.equal(r.components.card, 100);
  // Soma de conferência: 2,12 + 0,05 + 1,00 + 1,58 + 0,53 = 5,28
  assert.equal(212 + r.components.tax + 100 + r.components.margin + r.components.promo, 528);
});

test("idempotência: mesmo custo e parâmetros → mesmo preço em 5 execuções", () => {
  const results = [1, 2, 3, 4, 5].map(() => calculatePriceByMargin(planilha));
  const prices = results.map((r) => (r.ok ? r.priceCents : -1));
  assert.deepEqual(prices, [528, 528, 528, 528, 528]);
});

test("soma dos percentuais ≥ 100% é bloqueada", () => {
  const r = calculatePriceByMargin({ ...planilha, marginPct: 70, promoPct: 30 });
  assert.equal(r.ok, false);
});

test("custo ou cartão inválido é bloqueado", () => {
  assert.equal(calculatePriceByMargin({ ...planilha, costCents: -1 }).ok, false);
  assert.equal(calculatePriceByMargin({ ...planilha, costCents: 1.5 }).ok, false);
  assert.equal(calculatePriceByMargin({ ...planilha, cardFixedCents: -5 }).ok, false);
  assert.equal(calculatePriceByMargin({ ...planilha, costCents: 0, cardFixedCents: 0 }).ok, false);
});

test("desconto no anúncio: preço de vitrine (de) acima do preço final", () => {
  const r = calculatePriceByMargin({ ...planilha, discountPct: 2 });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.ok(r.compareAtCents != null && r.compareAtCents > r.priceCents);
});

test("ESTILETE_1: custo 1,23 + cartão 1,00, imposto 1%, margem 30%, promo 10% → R$ 3,78 (não bloqueia)", () => {
  const r = calculatePriceByMargin({
    costCents: 123,
    cardFixedCents: 100,
    taxPct: 1,
    marginPct: 30,
    couponPct: 0,
    shippingPct: 0,
    promoPct: 10,
    discountPct: 0,
  });
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.priceCents, 378);
});
