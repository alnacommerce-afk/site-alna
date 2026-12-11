// Cache da sessão (sessionStorage) do frete e da taxa do cartão para o carrinho atual.
// O carrinho calcula o frete; o checkout reaproveita o mesmo resultado ao abrir, sem recalcular nem mostrar
// "—". A chave é CEP + itens (variante e quantidade): qualquer mudança nesses dados invalida o cache.
import type { ShippingQuote } from "@/lib/shipping/quote";
import { supabase } from "@/integrations/supabase/client";

type Item = { variantId: string; quantity: number };

const SHIP_KEY = "alna_shipping_quote";
const COVER_KEY = "alna_card_coverage";

export function cartKey(items: Item[]): string {
  return items.map((i) => `${i.variantId}:${i.quantity}`).join("|");
}

function read<T>(storageKey: string): { key: string; value: T } | null {
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    return raw ? (JSON.parse(raw) as { key: string; value: T }) : null;
  } catch {
    return null;
  }
}

function write<T>(storageKey: string, key: string, value: T) {
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify({ key, value }));
  } catch {
    // Sem armazenamento: o checkout recalcula, como antes.
  }
}

export function readShippingQuote(zip: string, items: Item[]): ShippingQuote | null {
  if (zip.length !== 8 || items.length === 0) return null;
  const hit = read<ShippingQuote>(SHIP_KEY);
  return hit && hit.key === `${zip}#${cartKey(items)}` ? hit.value : null;
}

export function writeShippingQuote(zip: string, items: Item[], quote: ShippingQuote) {
  write(SHIP_KEY, `${zip}#${cartKey(items)}`, quote);
}

export function readCoverage(items: Item[]): Record<string, number> | null {
  const hit = read<Record<string, number>>(COVER_KEY);
  return hit && hit.key === cartKey(items) ? hit.value : null;
}

/** Busca a taxa fixa do cartão de cada variante (uma vez por carrinho) e guarda na sessão. */
export async function loadCoverage(items: Item[]): Promise<Record<string, number> | null> {
  if (items.length === 0) return null;
  const { data, error } = await supabase
    .from("product_variants")
    .select("id, card_fee_fixed_cents")
    .in(
      "id",
      items.map((i) => i.variantId),
    );
  if (error || !data) return null;
  const map = Object.fromEntries(data.map((r) => [r.id, r.card_fee_fixed_cents]));
  write(COVER_KEY, cartKey(items), map);
  return map;
}
