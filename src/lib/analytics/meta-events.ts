// Eventos do Meta Pixel (PageView, ViewContent, AddToCart, InitiateCheckout, Purchase).
// Só envia se: o domínio é da loja, o visitante aceitou "Marketing" no banner e o Pixel já foi carregado.
// Não carrega nada novo e nunca quebra a página. Não envia nome, e-mail, CPF nem endereço.
import { readCookieConsent } from "../cookies/consent";
import { isAllowedPixelHost, orderItemsKey, purchaseDedupeKey } from "./meta-rules";

type MetaEventName = "PageView" | "ViewContent" | "AddToCart" | "InitiateCheckout" | "Purchase";

export type MetaEventParams = {
  content_ids?: string[];
  content_name?: string;
  content_type?: "product";
  num_items?: number | undefined;
  value?: number;
  currency?: "BRL";
  order_id?: string;
};

type Fbq = (command: "track", event: MetaEventName, params?: MetaEventParams) => void;

function canTrack(): boolean {
  if (typeof window === "undefined") return false;
  if (!isAllowedPixelHost(window.location.hostname, import.meta.env.DEV)) return false;
  return readCookieConsent()?.marketing === true;
}

/** Returns true when the event was handed to the Pixel. */
export function trackMeta(event: MetaEventName, params: MetaEventParams = {}): boolean {
  try {
    if (!canTrack()) return false;
    const fbq = (window as unknown as { fbq?: Fbq }).fbq;
    if (!fbq) return false;
    fbq("track", event, params);
    return true;
  } catch {
    return false;
  }
}

// PageView: uma vez por caminho, na ordem em que a navegação acontece (inclusive trocas sem recarregar a página).
let lastPageViewPath: string | null = null;
export function trackMetaPageView(path: string) {
  if (path === lastPageViewPath) return;
  if (trackMeta("PageView")) lastPageViewPath = path;
}

export function saveOrderItemsForPurchase(orderId: string, contentIds: string[], numItems: number) {
  try {
    localStorage.setItem(orderItemsKey(orderId), JSON.stringify({ contentIds, numItems }));
  } catch {
    // Sem armazenamento: o Purchase segue sem content_ids.
  }
}

/** Purchase: um evento por pedido neste navegador, mesmo com a página de status recarregada ou reaberta. */
export function trackMetaPurchaseOnce(orderId: string, totalCents: number) {
  const key = purchaseDedupeKey(orderId);
  try {
    if (localStorage.getItem(key)) return;
  } catch {
    // Sem armazenamento: segue sem o controle.
  }
  let contentIds: string[] = [];
  let numItems: number | undefined;
  try {
    const saved = JSON.parse(localStorage.getItem(orderItemsKey(orderId)) ?? "null") as {
      contentIds?: string[];
      numItems?: number;
    } | null;
    contentIds = saved?.contentIds ?? [];
    numItems = saved?.numItems;
  } catch {
    // Sem os itens guardados, o Purchase vai sem content_ids.
  }
  const sent = trackMeta("Purchase", {
    content_ids: contentIds,
    content_type: "product",
    num_items: numItems,
    value: totalCents / 100,
    currency: "BRL",
    order_id: orderId,
  });
  if (!sent) return;
  try {
    localStorage.setItem(key, "1");
  } catch {
    // Ver acima.
  }
}
