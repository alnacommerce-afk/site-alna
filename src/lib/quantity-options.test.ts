// Testes das regras de opções de quantidade. Rodar: node --test src/lib/quantity-options.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  buildQuantityOptionViews,
  buildQuoteWhatsappUrl,
  freeShippingUnitsForCard,
} from "./quantity-options.ts";

const THRESHOLD = 15000; // R$ 150,00 (site_settings.free_shipping_threshold_cents)
const opts = (...units: number[]) => units.map((u) => ({ units: u, active: true }));

test("abaixo de R$ 150: sem frete grátis, sem cupom, sem cotação", () => {
  const [v] = buildQuantityOptionViews({
    enabled: true,
    options: opts(5),
    unitCents: 2000, // 5 × R$ 20 = R$ 100
    stock: 100,
    freeShippingThresholdCents: THRESHOLD,
  });
  assert.equal(v.totalCents, 10000);
  assert.equal(v.freeShipping, false);
  assert.equal(v.couponOff, false);
  assert.equal(v.quoteOnWhatsapp, false);
  assert.equal(v.highlight, false);
});

test("exatamente R$ 150: frete grátis (igual ou acima)", () => {
  const [v] = buildQuantityOptionViews({
    enabled: true,
    options: opts(3),
    unitCents: 5000,
    stock: 10,
    freeShippingThresholdCents: THRESHOLD,
  });
  assert.equal(v.totalCents, 15000);
  assert.equal(v.freeShipping, true);
  assert.equal(v.couponOff, false);
  assert.equal(v.highlight, true);
});

test("entre R$ 150 e R$ 250: frete grátis, sem cupom", () => {
  const [v] = buildQuantityOptionViews({
    enabled: true,
    options: opts(4),
    unitCents: 5000, // R$ 200
    stock: 10,
    freeShippingThresholdCents: THRESHOLD,
  });
  assert.equal(v.freeShipping, true);
  assert.equal(v.couponOff, false);
});

test("exatamente R$ 250: sem selo de cupom (acima de R$ 250 é estritamente maior)", () => {
  const [v] = buildQuantityOptionViews({
    enabled: true,
    options: opts(5),
    unitCents: 5000,
    stock: 10,
    freeShippingThresholdCents: THRESHOLD,
  });
  assert.equal(v.totalCents, 25000);
  assert.equal(v.couponOff, false);
});

test("acima de R$ 250: frete grátis e selo do cupom ALNA5%OFF", () => {
  const [v] = buildQuantityOptionViews({
    enabled: true,
    options: opts(6),
    unitCents: 5000, // R$ 300
    stock: 10,
    freeShippingThresholdCents: THRESHOLD,
  });
  assert.equal(v.freeShipping, true);
  assert.equal(v.couponOff, true);
});

test("50 ou mais unidades: cotação no WhatsApp; 49 não", () => {
  const views = buildQuantityOptionViews({
    enabled: true,
    options: opts(49, 50, 60),
    unitCents: 100,
    stock: 1000,
    freeShippingThresholdCents: THRESHOLD,
  });
  assert.deepEqual(
    views.map((v) => v.quoteOnWhatsapp),
    [false, true, true],
  );
});

test("estoque insuficiente: opção indisponível e sem destaque", () => {
  const views = buildQuantityOptionViews({
    enabled: true,
    options: opts(10, 20),
    unitCents: 2000,
    stock: 15,
    freeShippingThresholdCents: THRESHOLD,
  });
  assert.equal(views[0].available, true); // 10 un. com 15 em estoque
  assert.equal(views[1].available, false); // 20 un. não cabem
  assert.equal(views[1].highlight, false);
});

test("destaque vai só para a primeira opção que atinge o frete grátis, sem esconder as demais", () => {
  const views = buildQuantityOptionViews({
    enabled: true,
    options: opts(5, 8, 10, 25),
    unitCents: 2000, // 5→100, 8→160, 10→200, 25→500
    stock: 100,
    freeShippingThresholdCents: THRESHOLD,
  });
  assert.deepEqual(
    views.map((v) => v.highlight),
    [false, true, false, false],
  );
  assert.equal(views.length, 4); // todas continuam visíveis
});

test("destaque ignora opção de frete grátis indisponível por estoque", () => {
  const views = buildQuantityOptionViews({
    enabled: true,
    options: opts(8, 10),
    unitCents: 2000,
    stock: 9, // 8 cabe, 10 não
    freeShippingThresholdCents: THRESHOLD,
  });
  // 8 un. = R$ 160 (frete grátis) mas cabe; 10 un. indisponível não recebe destaque.
  assert.equal(views[0].highlight, true);
  assert.equal(views[1].highlight, false);
});

test("produto desligado ou sem opções ativas: nada aparece", () => {
  assert.deepEqual(
    buildQuantityOptionViews({
      enabled: false,
      options: opts(10),
      unitCents: 2000,
      stock: 100,
      freeShippingThresholdCents: THRESHOLD,
    }),
    [],
  );
  assert.deepEqual(
    buildQuantityOptionViews({
      enabled: true,
      options: [{ units: 10, active: false }],
      unitCents: 2000,
      stock: 100,
      freeShippingThresholdCents: THRESHOLD,
    }),
    [],
  );
});

test("preço zero ou ausente: não exibe opção (nunca mostra R$ 0,00)", () => {
  assert.deepEqual(
    buildQuantityOptionViews({
      enabled: true,
      options: opts(10),
      unitCents: 0,
      stock: 100,
      freeShippingThresholdCents: THRESHOLD,
    }),
    [],
  );
});

test("sem limite de frete configurado: nenhum selo de frete grátis", () => {
  const [v] = buildQuantityOptionViews({
    enabled: true,
    options: opts(100),
    unitCents: 5000,
    stock: 1000,
    freeShippingThresholdCents: null,
  });
  assert.equal(v.freeShipping, false);
});

test("card: menor quantidade que chega ao frete grátis, com o preço mais baixo do produto", () => {
  assert.equal(
    freeShippingUnitsForCard({
      enabled: true,
      options: opts(5, 10, 25),
      referenceUnitCents: 2000,
      freeShippingThresholdCents: THRESHOLD,
    }),
    10, // 5 → R$ 100 (não); 10 → R$ 200 (sim)
  );
  assert.equal(
    freeShippingUnitsForCard({
      enabled: true,
      options: opts(5),
      referenceUnitCents: 2000,
      freeShippingThresholdCents: THRESHOLD,
    }),
    null,
  );
  assert.equal(
    freeShippingUnitsForCard({
      enabled: false,
      options: opts(10),
      referenceUnitCents: 2000,
      freeShippingThresholdCents: THRESHOLD,
    }),
    null,
  );
});

test("mensagem de cotação traz produto, cor/tamanho, quantidade e valor", () => {
  const url = buildQuoteWhatsappUrl({
    whatsappUrl: "https://wa.me/5551994911125",
    productTitle: "Toalha de Banho",
    variantLabel: "Branco",
    units: 50,
    totalCents: 123450,
  });
  const text = decodeURIComponent(url.split("?text=")[1]);
  assert.match(text, /50 unidades de Toalha de Banho \(Branco\)/);
  assert.match(text, /R\$\s?1\.234,50/);
  assert.ok(url.startsWith("https://wa.me/5551994911125?text="));
});
