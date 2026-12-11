import { test } from "node:test";
import assert from "node:assert/strict";
import {
  isAllowedPixelHost,
  isOfficialPixelId,
  metaContentId,
  OFFICIAL_PIXEL_ID,
  purchaseDedupeKey,
} from "./meta-rules.ts";

test("pixel só carrega nos domínios da loja", () => {
  assert.equal(isAllowedPixelHost("alna.sale"), true);
  assert.equal(isAllowedPixelHost("www.alna.sale"), true);
  assert.equal(isAllowedPixelHost("store.alna.sale"), true);
  assert.equal(isAllowedPixelHost("alna.cc"), false);
  assert.equal(isAllowedPixelHost("alnacommerce.com"), false);
});

test("pixel bloqueia lovable, previews e localhost fora do desenvolvimento", () => {
  assert.equal(isAllowedPixelHost("site-alna.lovable.app"), false);
  assert.equal(isAllowedPixelHost("id-preview--abc.lovable.app"), false);
  assert.equal(isAllowedPixelHost("localhost"), false);
  assert.equal(isAllowedPixelHost("127.0.0.1"), false);
});

test("localhost é liberado só com allowLocalDev (servidor de desenvolvimento)", () => {
  assert.equal(isAllowedPixelHost("localhost", true), true);
  assert.equal(isAllowedPixelHost("127.0.0.1", true), true);
  assert.equal(isAllowedPixelHost("lovable.app", true), false);
});

test("só o ID oficial é aceito", () => {
  assert.equal(OFFICIAL_PIXEL_ID, "1097091249886096");
  assert.equal(isOfficialPixelId("1097091249886096"), true);
  assert.equal(isOfficialPixelId(" 1097091249886096 "), true);
  assert.equal(isOfficialPixelId("1234"), false);
  assert.equal(isOfficialPixelId(""), false);
  assert.equal(isOfficialPixelId(null), false);
});

test("content_id é o SKU da variação; sem SKU, o id da variação", () => {
  assert.equal(metaContentId({ sku: "TOA-500-AZ", variantId: "uuid-1" }), "TOA-500-AZ");
  assert.equal(metaContentId({ sku: "  ", variantId: "uuid-2" }), "uuid-2");
  assert.equal(metaContentId({ sku: null, variantId: "uuid-3" }), "uuid-3");
});

test("deduplicação de Purchase é uma chave por pedido", () => {
  assert.equal(purchaseDedupeKey("abc"), "meta_purchase_abc");
  assert.notEqual(purchaseDedupeKey("abc"), purchaseDedupeKey("abd"));
});
