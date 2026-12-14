import { test } from "node:test";
import assert from "node:assert/strict";

import {
  buildSearchIndex,
  cheapestBuyable,
  searchProducts,
  wordMatches,
  type SearchProductRow,
} from "./product-search.ts";

const buyable = { price_cents: 3497, cost_cents: 1890, stock_quantity: 100 };
const rows: SearchProductRow[] = [
  {
    id: "collore",
    title: "Toalha de Banho Banhão 500g 100% Algodão 80x150",
    slug: "toalha-colore-500g-80x150",
    seo_keywords: ["toalha collore"],
    product_images: [{ storage_path: "a.png", position: 0 }],
    product_variants: [
      {
        id: "pai",
        name: "Toalha Collore ",
        sku: "toa",
        parent_variant_id: null,
        price_cents: 3476,
        cost_cents: 1890,
        stock_quantity: 100,
      },
      { id: "azul", name: "Azul", sku: "TOA_COLLORE_1_AZUL", parent_variant_id: "pai", ...buyable },
      {
        id: "salmao",
        name: "Salmão",
        sku: "TOA_COLLORE_1_SALMAO",
        parent_variant_id: "pai",
        ...buyable,
      },
      {
        id: "rosa-zero",
        name: "Rosa",
        sku: "TOA_COLLORE_1_ROSA",
        parent_variant_id: "pai",
        price_cents: 3497,
        cost_cents: 1890,
        stock_quantity: 0,
      },
    ],
  },
  {
    id: "camiseta",
    title: "Camiseta Proteção UV 50+ Manga Longa Unissex",
    slug: "camiseta-uv",
    product_variants: [
      {
        id: "uv-pai",
        name: "Camisa UV",
        sku: null,
        parent_variant_id: null,
        price_cents: 2480,
        cost_cents: 1200,
        stock_quantity: 100,
      },
      { id: "uv-m", name: "Camisa UV M", sku: "UV_M_1", parent_variant_id: "uv-pai", ...buyable },
      { id: "uv-g", name: "Camisa UV G", sku: "UV_G_1", parent_variant_id: "uv-pai", ...buyable },
    ],
  },
  {
    id: "toalha-floral",
    title: "Toalha de Banho Floral Jacquard 100% Algodão 450g",
    slug: "toalha-floral",
    product_variants: [
      {
        id: "flor-pai",
        name: "Toalha Flower",
        sku: "0",
        parent_variant_id: null,
        price_cents: 3056,
        cost_cents: 1890,
        stock_quantity: 100,
      },
      {
        id: "flor-azul",
        name: "Azul",
        sku: "TOA_FLOWER_1_AZUL",
        parent_variant_id: "flor-pai",
        ...buyable,
      },
    ],
  },
  {
    id: "esgotado",
    title: "Produto Esgotado de Teste",
    slug: "produto-esgotado",
    product_variants: [
      {
        id: "e1",
        name: "Verde",
        sku: "ESG_1",
        parent_variant_id: null,
        price_cents: 1000,
        cost_cents: 500,
        stock_quantity: 0,
      },
    ],
  },
  {
    id: "sem-custo",
    title: "Produto Sem Custo de Teste",
    slug: "produto-sem-custo",
    product_variants: [
      {
        id: "s1",
        name: "Preto",
        sku: "SC_1",
        parent_variant_id: null,
        price_cents: 1000,
        cost_cents: null,
        stock_quantity: 5,
      },
    ],
  },
];

const index = buildSearchIndex(rows);
const ids = (q: string) => searchProducts(index, q).map((h) => h.id);

test("Collore, Colore e parcial 'collor' acham a Toalha Banhão", () => {
  assert.deepEqual(ids("Collore"), ["collore"]);
  assert.deepEqual(ids("Colore"), ["collore"]);
  assert.deepEqual(ids("collor"), ["collore"]);
});

test("busca sem acento encontra termo com acento e vice-versa", () => {
  assert.deepEqual(ids("salmao"), ["collore"]);
  assert.deepEqual(ids("Salmão"), ["collore"]);
  assert.equal(ids("banhao")[0], "collore");
});

test("cor combinada com produto acha o produto certo e indica a variação", () => {
  const hits = searchProducts(index, "toalha azul");
  assert.ok(hits.length >= 2);
  assert.equal(hits[0]!.id === "collore" || hits[0]!.id === "toalha-floral", true);
  const collore = searchProducts(index, "toalha salmao").find((h) => h.id === "collore");
  assert.equal(collore?.matchedVariant, "Salmão");
});

test("tamanho com produto acha a variação comprável (camiseta G)", () => {
  const hit = searchProducts(index, "camiseta G")[0]!;
  assert.equal(hit.id, "camiseta");
  assert.equal(hit.matchedVariant, "Camisa UV G");
});

test("SKU real acha o produto", () => {
  assert.equal(ids("UV_M_1")[0], "camiseta");
  assert.equal(ids("TOA_FLOWER_1_AZUL")[0], "toalha-floral");
});

test("termo inexistente não acha nada", () => {
  assert.deepEqual(ids("xyzqwe"), []);
});

test("produto sem variação comprável nunca aparece", () => {
  assert.deepEqual(ids("Esgotado"), []);
  assert.deepEqual(ids("Verde"), []);
  assert.deepEqual(ids("Sem Custo"), []);
  assert.deepEqual(ids("Preto"), []);
});

test("variação esgotada não conta para encontrar o produto", () => {
  // "Rosa" só existe como variação esgotada da Collore.
  assert.deepEqual(ids("Rosa"), []);
});

test("cada produto aparece uma única vez, mesmo com várias variações casando", () => {
  const hits = ids("toalha azul salmao");
  assert.equal(new Set(hits).size, hits.length);
});

test("título tem prioridade na ordenação", () => {
  const hits = searchProducts(index, "banhao");
  assert.equal(hits[0]!.id, "collore");
});

test("banhao só traz produtos com banhão (não o banho genérico)", () => {
  const hits = searchProducts(index, "banhao");
  for (const hit of hits) {
    const entry = index.find((e) => e.id === hit.id)!;
    assert.ok(entry.titleNorm.includes("banhao"), entry.title);
  }
});

test("nome de linha indica a primária (Toalha Collore)", () => {
  const hit = searchProducts(index, "collore")[0]!;
  assert.equal(hit.id, "collore");
  assert.equal(hit.matchedVariant, "Toalha Collore");
  assert.equal(hit.matchedKind, "line");
});

test("SKU indica a variação que casou", () => {
  const hit = searchProducts(index, "TOA_COLLORE_1_AZUL")[0]!;
  assert.equal(hit.id, "collore");
  assert.equal(hit.matchedVariant, "Azul");
  assert.equal(hit.matchedKind, "variant");
});

test("preço da busca é a variação comprável mais barata (mesma regra da grade)", () => {
  const entry = index.find((e) => e.id === "collore")!;
  assert.equal(entry.priceCents, cheapestBuyable(rows[0]!.product_variants!)!.price_cents);
  assert.equal(entry.priceCents, 3497);
});

test("termo curto só casa a palavra inteira", () => {
  assert.equal(wordMatches("g", "gg"), false);
  assert.equal(wordMatches("g", "g"), true);
  assert.equal(wordMatches("colore", "collore"), true);
  assert.equal(wordMatches("colore", "colar"), false);
});

test("consulta vazia não devolve nada", () => {
  assert.deepEqual(ids("   "), []);
});

const photoIndex = buildSearchIndex([
  {
    id: "floral",
    title: "Toalha de Banho Floral Jacquard 100% Algodão 450g",
    slug: "toalha-floral",
    product_images: [{ storage_path: "principal.jpg", position: 0 }],
    product_variants: [
      {
        id: "f-pai",
        name: "Toalha Flower",
        sku: null,
        parent_variant_id: null,
        price_cents: 3036,
        cost_cents: 1,
        stock_quantity: 1,
      },
      {
        id: "f-branca",
        name: "Branca",
        sku: "TOA_FLOWER_1_BRANCA",
        parent_variant_id: "f-pai",
        price_cents: 3100,
        cost_cents: 1,
        stock_quantity: 5,
        cover_image_path: "branca.jpg",
      },
      {
        id: "f-azul",
        name: "Azul",
        sku: "TOA_FLOWER_1_AZUL",
        parent_variant_id: "f-pai",
        price_cents: 3036,
        cost_cents: 1,
        stock_quantity: 5,
        cover_image_path: null,
      },
    ],
  },
]);

test("variação com foto: a busca devolve a foto e o preço dela e a variação para abrir", () => {
  const hit = searchProducts(photoIndex, "branc")[0]!;
  assert.equal(hit.matchedVariantId, "f-branca");
  assert.equal(hit.matchedImagePath, "branca.jpg");
  assert.equal(hit.matchedPriceCents, 3100);
});

test("branco e branca encontram a mesma variação (gênero e número)", () => {
  assert.equal(wordMatches("branco", "branca"), true);
  assert.equal(searchProducts(photoIndex, "branco")[0]!.matchedVariantId, "f-branca");
  assert.equal(searchProducts(photoIndex, "brancas")[0]!.matchedVariantId, "f-branca");
});

test("variação sem foto própria: sem imagem, para a foto principal do produto", () => {
  const hit = searchProducts(photoIndex, "azul")[0]!;
  assert.equal(hit.matchedVariantId, "f-azul");
  assert.equal(hit.matchedImagePath, null);
});

test("busca só pelo título não traz variação nem foto de variação", () => {
  const hit = searchProducts(photoIndex, "floral")[0]!;
  assert.equal(hit.matchedVariantId, null);
  assert.equal(hit.matchedImagePath, null);
});

test("busca por cor mostra a unidade (foto e preço), nunca o kit daquela cor", () => {
  const index = buildSearchIndex([
    {
      id: "toalha",
      title: "Toalha de Banho Banhão 500g 100% Algodão Gigante 80x150",
      slug: "toalha-colore-500g-80x150",
      product_images: [{ storage_path: "principal.jpg", position: 0 }],
      product_variants: [
        { id: "pai", name: "Toalha Collore", sku: null, parent_variant_id: null, price_cents: 3476, cost_cents: 1890, stock_quantity: 100 },
        { id: "rosa", name: "Rosa", sku: "TOA_COLLORE_1_ROSA", parent_variant_id: "pai", price_cents: 3497, cost_cents: 1890, stock_quantity: 100, cover_image_path: "rosa.jpg" },
        { id: "rosa-kit", name: "Rosa · 5 unid", sku: null, parent_variant_id: "pai", price_cents: 17135, cost_cents: 9450, stock_quantity: 20, kit_of_variant_id: "rosa" },
      ],
    },
  ]);
  const [hit] = searchProducts(index, "rosa");
  assert.ok(hit);
  assert.equal(hit.matchedVariantId, "rosa");
  assert.equal(hit.matchedPriceCents, 3497);
  assert.equal(hit.matchedImagePath, "rosa.jpg");
});
