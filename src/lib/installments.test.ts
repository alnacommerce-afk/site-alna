import { test } from "node:test";
import assert from "node:assert/strict";
import { asaasInstallmentAmounts, installmentDisplayCents } from "./installments.ts";

const TOTALS = [17096, 23769, 10000, 1, 99999, 3497];

test("display value for 170,96 in 12x is R$ 14,25", () => {
  assert.equal(installmentDisplayCents(17096, 12), 1425);
});

test("display value for 237,69 in 12x is R$ 19,81", () => {
  assert.equal(installmentDisplayCents(23769, 12), 1981);
});

test("1x shows the full total", () => {
  assert.equal(installmentDisplayCents(17096, 1), 17096);
});

test("charged installments always sum exactly to the total, 1x to 12x", () => {
  for (const total of TOTALS) {
    for (let n = 1; n <= 12; n++) {
      const parts = asaasInstallmentAmounts(total, n);
      assert.equal(parts.length, n);
      assert.equal(parts.reduce((a, b) => a + b, 0), total, `total ${total} em ${n}x`);
    }
  }
});

test("the last charged installment takes the cents difference (Asaas rule)", () => {
  assert.deepEqual(asaasInstallmentAmounts(17096, 12).slice(0, 11), Array(11).fill(1424));
  assert.equal(asaasInstallmentAmounts(17096, 12)[11], 1432);
});
