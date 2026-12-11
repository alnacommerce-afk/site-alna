// Regras puras do Meta Pixel (sem imports, para testar com `node --test`).
// Um só pixel: o oficial da ALNA. Só dispara nos domínios da loja e da home. Os ids dos eventos
// são os mesmos do feed do catálogo (SKU da variação), para o Meta casar evento com produto.

export const OFFICIAL_PIXEL_ID = "1097091249886096";

const STORE_HOSTS = ["alna.sale", "www.alna.sale", "store.alna.sale"];

/** Domínio onde o pixel pode carregar e disparar. localhost só no servidor de desenvolvimento (allowLocalDev). */
export function isAllowedPixelHost(hostname: string, allowLocalDev = false): boolean {
  if (STORE_HOSTS.includes(hostname)) return true;
  return allowLocalDev && (hostname === "localhost" || hostname === "127.0.0.1");
}

/** O pixel só é carregado se o ID cadastrado no admin for exatamente o oficial. */
export function isOfficialPixelId(pixelId: string | null | undefined): boolean {
  return (pixelId ?? "").trim() === OFFICIAL_PIXEL_ID;
}

/** content_id = SKU da variação (igual ao feed do catálogo); sem SKU, o id da variação. */
export function metaContentId(item: { sku?: string | null | undefined; variantId: string }): string {
  return item.sku?.trim() || item.variantId;
}

/** Chave de deduplicação de Purchase: um evento por pedido neste navegador. */
export function purchaseDedupeKey(orderId: string): string {
  return `meta_purchase_${orderId}`;
}

/** Chave onde o checkout guarda os itens do pedido, para o Purchase (página de status) ter content_ids. */
export function orderItemsKey(orderId: string): string {
  return `meta_order_items_${orderId}`;
}
