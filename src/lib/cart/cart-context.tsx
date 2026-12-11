import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type ReactNode,
} from "react";

import {
  autoSaveCart,
  canAutoSaveCart,
  cartItemsKey,
  getSavedCartState,
  syncSavedCart,
} from "@/lib/cart/saved-cart";
import { QUANTITY_COUPON_CODE, QUANTITY_COUPON_MIN_CENTS } from "@/lib/quantity-options";

export type CartItem = {
  variantId: string;
  /** SKU da variação (mesmo id que o feed do catálogo usa). Carrinho antigo não tem: usa o id da variação. */
  sku?: string | null | undefined;
  productSlug: string;
  productTitle: string;
  variantName: string;
  thumbnailUrl: string | null;
  priceCents: number;
  quantity: number;
  maxQuantity: number;
};

export type CartCoupon = { code: string; discountPercent: number; minOrderCents?: number };

/** Most coupons that can be combined in one order; their percentages add up. */
export const MAX_COUPONS = 3;

/**
 * Cupom de 5% aplicado AUTOMATICAMENTE a partir de R$ 250,00 (decisão do dono, 10/12/2026).
 * O cliente não digita nem clica em nada. O servidor (checkout-create) valida o mesmo código
 * com as mesmas regras, então o desconto mostrado é o cobrado.
 */
export const AUTO_COUPON_CODE = QUANTITY_COUPON_CODE;
export const AUTO_COUPON_PERCENT = 5;
export const AUTO_COUPON_MIN_CENTS = QUANTITY_COUPON_MIN_CENTS;

type CartState = { items: CartItem[]; coupons: CartCoupon[] };

type CartAction =
  | { type: "hydrate"; items: CartItem[]; coupons: CartCoupon[] }
  | { type: "add"; item: Omit<CartItem, "quantity">; quantity: number }
  | { type: "setQuantity"; variantId: string; quantity: number }
  | { type: "remove"; variantId: string }
  | { type: "addCoupon"; coupon: CartCoupon }
  | { type: "removeCoupon"; code: string }
  | { type: "clear" };

const STORAGE_KEY = "alna_cart";

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "hydrate":
      return { items: action.items, coupons: action.coupons };
    case "add": {
      const existing = state.items.find((i) => i.variantId === action.item.variantId);
      if (existing) {
        const quantity = Math.min(existing.quantity + action.quantity, existing.maxQuantity);
        return {
          ...state,
          items: state.items.map((i) =>
            i.variantId === action.item.variantId
              ? { ...i, quantity, sku: action.item.sku ?? i.sku }
              : i,
          ),
        };
      }
      const quantity = Math.min(action.quantity, action.item.maxQuantity);
      return { ...state, items: [...state.items, { ...action.item, quantity }] };
    }
    case "setQuantity": {
      const quantity = Math.max(1, action.quantity);
      return {
        ...state,
        items: state.items.map((i) =>
          i.variantId === action.variantId
            ? { ...i, quantity: Math.min(quantity, i.maxQuantity) }
            : i,
        ),
      };
    }
    case "remove":
      return { ...state, items: state.items.filter((i) => i.variantId !== action.variantId) };
    case "addCoupon": {
      // O cupom automático nunca entra na lista digitada (ele é calculado pelo subtotal).
      if (action.coupon.code === AUTO_COUPON_CODE) return state;
      if (state.coupons.length >= MAX_COUPONS) return state;
      if (state.coupons.some((c) => c.code === action.coupon.code)) return state;
      return { ...state, coupons: [...state.coupons, action.coupon] };
    }
    case "removeCoupon":
      return { ...state, coupons: state.coupons.filter((c) => c.code !== action.code) };
    case "clear":
      return { items: [], coupons: [] };
    default:
      return state;
  }
}

type CartContextValue = {
  items: CartItem[];
  itemCount: number;
  /** false até o carrinho salvo ser lido do navegador: a contagem não deve mostrar 0 nesse intervalo. */
  ready: boolean;
  subtotalCents: number;
  /** Coupons the customer typed (up to MAX_COUPONS), whether or not its minimum order is met yet. */
  coupons: CartCoupon[];
  /** The automatic 5% coupon, present only while the subtotal is at least R$ 250,00. */
  autoCoupon: CartCoupon | null;
  /** The ones that discount this order (automatic first) and are sent to checkout. */
  eligibleCoupons: CartCoupon[];
  /** Sum of the eligible coupons' percentages. */
  discountPercent: number;
  discountCents: number;
  add: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  setQuantity: (variantId: string, quantity: number) => void;
  remove: (variantId: string) => void;
  addCoupon: (coupon: CartCoupon) => void;
  removeCoupon: (code: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(cartReducer, { items: [], coupons: [] });
  const [ready, setReady] = useState(false);
  // Items last sent (or loaded from storage): lets the saved-cart sync skip the empty first render and page loads.
  const lastSyncedKeyRef = useRef("");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          lastSyncedKeyRef.current = cartItemsKey(parsed);
          dispatch({ type: "hydrate", items: parsed, coupons: [] });
        } else {
          // Older carts stored a single "coupon"; newer ones store the "coupons" list.
          const stored: CartCoupon[] = Array.isArray(parsed.coupons)
            ? parsed.coupons
            : parsed.coupon
              ? [parsed.coupon]
              : [];
          lastSyncedKeyRef.current = cartItemsKey(parsed.items ?? []);
          dispatch({
            type: "hydrate",
            items: parsed.items ?? [],
            coupons: stored.slice(0, MAX_COUPONS),
          });
        }
      }
    } catch {
      // ignore malformed/inaccessible storage
    }
    setReady(true);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ items: state.items, coupons: state.coupons }),
      );
    } catch {
      // ignore write failures (private browsing, quota, etc.)
    }
  }, [state.items, state.coupons]);

  // Shoppers who saved their cart (e-mail left in the cart/checkout) get every change sent to the server, a few
  // seconds after the last one, so the reminder always shows what is really in the cart. Does nothing otherwise.
  useEffect(() => {
    const key = cartItemsKey(state.items);
    if (key === lastSyncedKeyRef.current) return;
    const saved = !!getSavedCartState();
    // Not saved yet: only a shopper who already left an e-mail and agreed to the reminders gets the cart saved by itself.
    if (!saved && (state.items.length === 0 || !canAutoSaveCart())) {
      lastSyncedKeyRef.current = key;
      return;
    }
    const timer = window.setTimeout(() => {
      lastSyncedKeyRef.current = key;
      if (saved) void syncSavedCart(state.items);
      else void autoSaveCart(state.items);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [state.items]);

  const value = useMemo<CartContextValue>(() => {
    const subtotalCents = state.items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0);
    const typedCoupons = state.coupons.filter((c) => c.code !== AUTO_COUPON_CODE);
    const autoCoupon: CartCoupon | null =
      subtotalCents >= AUTO_COUPON_MIN_CENTS
        ? {
            code: AUTO_COUPON_CODE,
            discountPercent: AUTO_COUPON_PERCENT,
            minOrderCents: AUTO_COUPON_MIN_CENTS,
          }
        : null;
    // Automático primeiro: o servidor aceita no máximo MAX_COUPONS códigos, então o que sai daqui é o que ele aplica.
    const eligibleCoupons = [
      ...(autoCoupon ? [autoCoupon] : []),
      ...typedCoupons.filter((c) => subtotalCents >= (c.minOrderCents ?? 0)),
    ].slice(0, MAX_COUPONS);
    // Percentages add up; the discount can never exceed the order value.
    const discountPercent = Math.min(
      100,
      eligibleCoupons.reduce((sum, c) => sum + c.discountPercent, 0),
    );
    return {
      items: state.items,
      itemCount: state.items.reduce((sum, i) => sum + i.quantity, 0),
      ready,
      subtotalCents,
      coupons: typedCoupons,
      autoCoupon,
      eligibleCoupons,
      discountPercent,
      discountCents: Math.round(subtotalCents * (discountPercent / 100)),
      add: (item, quantity = 1) => dispatch({ type: "add", item, quantity }),
      setQuantity: (variantId, quantity) => dispatch({ type: "setQuantity", variantId, quantity }),
      remove: (variantId) => dispatch({ type: "remove", variantId }),
      addCoupon: (coupon) => dispatch({ type: "addCoupon", coupon }),
      removeCoupon: (code) => dispatch({ type: "removeCoupon", code }),
      clear: () => dispatch({ type: "clear" }),
    };
  }, [state.items, state.coupons, ready]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within a CartProvider");
  return ctx;
}
