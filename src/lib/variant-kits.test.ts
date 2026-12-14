// Testes dos kits (preço por unidade e economia) e do "a partir de". Rodar: node --test src/lib/variant-kits.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

import { kitView } from "./variant-kits.ts";
import { hasPricierBuyable } from "./search/product-search.ts";

const base = { id: "mesa", price_cents: 2173, kit_of_variant_id: null, kit_units: null };
const kit10 = { id: "mesa-10", price_cents: 21295, kit_of_variant_id: "mesa", kit_units: 10 };

test("kit de 10 da Mesa: total, unidade e economia versus avulso", () => {
  const v = kitView(kit10, [base, kit10]);
  assert.ok(v);
  assert.equal(v.units, 10);
  assert.equal(v.totalCents, 21295);
  assert.equal(v.unitCents, 2130); // R$ 21,30 cada
  assert.equal(v.baseUnitCents, 2173);
  assert.equal(v.savingsCents, 435); // 10 x R$ 21,73 = R$ 217,30 avulso; R$ 212,95 no kit: economia R$ 4,35
  assert.equal(v.savingsPct, 2);
});

test("kit com preço acima do avulso não mostra economia", () => {
  const caro = { id: "x-5", price_cents: 12000, kit_of_variant_id: "mesa", kit_units: 5 };
  const v = kitView(caro, [base, caro]);
  assert.ok(v);
  assert.equal(v.savingsCents, 0);
  assert.equal(v.savingsPct, 0);
});

test("variação que não é kit, ou sem base, não gera visão de kit", () => {
  assert.equal(kitView(base, [base]), null);
  assert.equal(kitView({ ...kit10, kit_of_variant_id: "nao-existe" }, [base, kit10]), null);
});

test("'a partir de': só quando há variação comprável mais cara que a mais barata", () => {
  const mk = (id: string, price: number, parent: string | null = null) => ({
    id,
    name: id,
    sku: null,
    parent_variant_id: parent,
    price_cents: price,
    cost_cents: 100,
    stock_quantity: 5,
    kit_of_variant_id: null,
  });
  // Mesa: unidade R$ 21,73 e kit R$ 212,95 → "a partir de".
  assert.equal(hasPricierBuyable([mk("u", 2173), mk("k", 21295)]), true);
  // Uma única opção de preço → sem "a partir de".
  assert.equal(hasPricierBuyable([mk("u", 2173)]), false);
  // Variação mais cara sem estoque não conta (não é comprável).
  const semEstoque = { ...mk("k", 21295), stock_quantity: 0 };
  assert.equal(hasPricierBuyable([mk("u", 2173), semEstoque]), false);
});
