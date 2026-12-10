import { test } from "node:test";
import assert from "node:assert/strict";
import { kitPriceCents } from "./kit-price.ts";

test("sem desconto: base × unidades", () => {
  assert.equal(kitPriceCents(100, 10, 0), 1000);
});

test("exemplo do dono: base R$1 × 10 com 10% = R$9", () => {
  assert.equal(kitPriceCents(100, 10, 10), 900);
});

test("35 unid do Bate Bife com 2% de desconto", () => {
  assert.equal(kitPriceCents(458, 35, 2), 15709);
});

test("arredonda para centavo", () => {
  assert.equal(kitPriceCents(458, 35, 0), 16030);
});
