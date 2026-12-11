import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, Tag, Trash2, Truck } from "lucide-react";
import { toast } from "sonner";

import { useSiteSettings } from "@/lib/site-data";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCentsToBRL } from "@/lib/money";
import { AUTO_COUPON_CODE, MAX_COUPONS, useCart } from "@/lib/cart/cart-context";
import { getSavedCheckoutInfo, saveCheckoutInfo } from "@/lib/checkout/saved-info";
import { fetchShippingQuote, onlyDigits, type ShippingQuote } from "@/lib/shipping/quote";
import { loadCoverage, readShippingQuote, writeShippingQuote } from "@/lib/checkout/quote-cache";
import { validateCoupon } from "@/lib/checkout/validate-coupon";
import {
  capturePendingCouponFromUrl,
  clearPendingCoupon,
  getPendingCoupon,
} from "@/lib/marketing/pending-coupon";
import { fetchSavedCart, setSavedCartState, type SavedCartState } from "@/lib/cart/saved-cart";
import { SaveCartBox } from "@/components/site/save-cart-box";
import { SiteHeader } from "@/components/site/site-header";
import { FreeShippingProgress } from "@/components/site/free-shipping-progress";
import { PromotedCouponBox } from "@/components/site/promoted-coupon-box";
import { QUANTITY_COUPON_CODE, QUANTITY_COUPON_MIN_CENTS } from "@/lib/quantity-options";
import { CompleteOrderSuggestions } from "@/components/site/complete-order-suggestions";
import { SiteFooter } from "@/components/site/site-footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/carrinho")({
  head: () => ({
    meta: [{ title: "Carrinho - ALNA" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: CarrinhoPage,
});

function CarrinhoPage() {
  const { data: siteSettings } = useSiteSettings();
  const freeShippingThresholdCents = siteSettings?.free_shipping_threshold_cents ?? null;
  const {
    items,
    subtotalCents,
    coupons,
    eligibleCoupons,
    discountPercent,
    discountCents,
    setQuantity,
    remove,
    addCoupon,
    removeCoupon,
    add,
  } = useCart();

  // "Voltar ao meu carrinho" in the reminder e-mails opens /carrinho?c=<token>: the saved items come back with
  // today's prices and stock. Items already in this browser's cart keep their quantity (never doubled).
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const [restoredState, setRestoredState] = useState<SavedCartState | null>(null);
  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get("c");
    if (!token || !/^[0-9a-f]{32}$/i.test(token)) return;
    let cancelled = false;
    fetchSavedCart(token).then((saved) => {
      if (cancelled) return;
      const url = new URL(window.location.href);
      url.searchParams.delete("c");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
      if (!saved) {
        toast.error("Não encontramos esse carrinho. Escolha seus produtos de novo.");
        return;
      }
      let restored = 0;
      for (const { quantity, ...item } of saved.items) {
        if (itemsRef.current.some((i) => i.variantId === item.variantId)) continue;
        add(item, quantity);
        restored++;
      }
      const state = { token, emailMasked: saved.emailMasked };
      setSavedCartState(state);
      setRestoredState(state);
      if (saved.items.length === 0) {
        toast.error("Os produtos desse carrinho não estão mais disponíveis.");
      } else {
        toast.success(restored > 0 ? "Seu carrinho foi recuperado!" : "Seu carrinho está aqui.");
        if (saved.unavailable > 0)
          toast.error("Alguns itens não estão mais disponíveis e ficaram de fora.");
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [cep, setCep] = useState(() => getSavedCheckoutInfo().zip ?? "");
  const [quote, setQuote] = useState<ShippingQuote | null>(null);
  const [shippingError, setShippingError] = useState<string | null>(null);
  const [calculatingShipping, setCalculatingShipping] = useState(false);

  const [couponInput, setCouponInput] = useState("");
  // Coupon coming from the marketing e-mail button: arrives typed in the field, the customer just applies it.
  // (Read after mount so the server-rendered page and the first client render match.)
  useEffect(() => {
    // Also reads the URL itself: landing straight on /carrinho?cupom=... runs this before the root capture.
    const pending = capturePendingCouponFromUrl() ?? getPendingCoupon();
    if (pending) setCouponInput(pending);
  }, []);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const itemsKey = items.map((i) => `${i.variantId}:${i.quantity}`).join("|");

  useEffect(() => {
    const digits = onlyDigits(cep);
    if (digits.length !== 8 || items.length === 0) return;
    // Mesmo CEP e mesmo carrinho já calculados nesta sessão: usa o resultado (sem recalcular).
    const cached = readShippingQuote(digits, items);
    if (cached) {
      setShippingError(null);
      setQuote(cached);
      return;
    }

    let cancelled = false;
    setCalculatingShipping(true);
    setShippingError(null);
    fetchShippingQuote(
      digits,
      items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
    ).then((result) => {
      if (cancelled) return;
      setCalculatingShipping(false);
      if ("error" in result) {
        setQuote(null);
        setShippingError(result.error);
      } else {
        setQuote(result);
        writeShippingQuote(digits, items, result);
        void loadCoverage(items);
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itemsKey]);

  function handleCepBlur() {
    const digits = onlyDigits(cep);
    if (digits.length !== 8) return;
    saveCheckoutInfo({ zip: digits });
    setCalculatingShipping(true);
    setShippingError(null);
    fetchShippingQuote(
      digits,
      items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
    ).then((result) => {
      setCalculatingShipping(false);
      if ("error" in result) {
        setQuote(null);
        setShippingError(result.error);
      } else {
        setQuote(result);
        writeShippingQuote(digits, items, result);
        void loadCoverage(items);
      }
    });
  }

  async function handleApplyCoupon() {
    if (!couponInput.trim()) return;
    setCouponError(null);
    if (couponInput.trim().toUpperCase() === AUTO_COUPON_CODE) {
      setCouponError(`O 5% OFF é automático a partir de ${formatCentsToBRL(QUANTITY_COUPON_MIN_CENTS)}: não precisa digitar.`);
      return;
    }
    if (coupons.length >= MAX_COUPONS) {
      setCouponError(`Você pode usar até ${MAX_COUPONS} cupons por pedido.`);
      return;
    }
    if (coupons.some((c) => c.code === couponInput.trim().toUpperCase())) {
      setCouponError("Esse cupom já está neste pedido.");
      return;
    }
    setApplyingCoupon(true);
    const result = await validateCoupon(couponInput);
    setApplyingCoupon(false);
    if (!result.valid) {
      setCouponError(result.error);
      return;
    }
    if (subtotalCents < result.minOrderCents) {
      setCouponError(
        `Esse cupom vale para compras a partir de ${formatCentsToBRL(result.minOrderCents)}. Faltam ${formatCentsToBRL(result.minOrderCents - subtotalCents)}.`,
      );
      return;
    }
    addCoupon({
      code: result.code,
      discountPercent: result.discountPercent,
      minOrderCents: result.minOrderCents,
    });
    setCouponInput("");
    clearPendingCoupon();
  }

  const shippingCents = quote?.priceCents ?? null;
  const totalCents = shippingCents != null ? subtotalCents - discountCents + shippingCents : null;

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />

      <div className="mx-auto max-w-4xl px-4 py-10">
        <h1 className="text-2xl font-bold text-[#12294f]">Seu carrinho</h1>

        {items.length === 0 ? (
          <div className="mt-8 rounded-lg border border-dashed p-10 text-center">
            <p className="text-sm text-muted-foreground">Seu carrinho está vazio.</p>
            <Link
              to="/loja"
              search={{ categoria: undefined }}
              className="mt-4 inline-flex items-center justify-center rounded-md bg-[#12294f] px-5 py-3 text-sm font-bold text-white hover:bg-[#12294f]/90"
            >
              Ver produtos
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-6">
              {freeShippingThresholdCents === null ? (
                <Skeleton className="h-[88px] w-full rounded-lg" />
              ) : (
                <div className="reveal">
                  <FreeShippingProgress
                    subtotalCents={subtotalCents}
                    thresholdCents={freeShippingThresholdCents}
                  />
                  {/* 5% OFF automático a partir de R$ 250,00 (sem código): o cliente só vê a regra e o valor. */}
                  <div className="mt-3 rounded-lg border border-[#12294f]/20 bg-white p-3 text-sm text-[#12294f]">
                    {subtotalCents >= QUANTITY_COUPON_MIN_CENTS ? (
                      <>
                        <strong>5% OFF aplicado automaticamente</strong> neste pedido (compras a partir de{" "}
                        {formatCentsToBRL(QUANTITY_COUPON_MIN_CENTS)}). Se o total ficar abaixo desse valor,
                        o desconto sai sozinho.
                      </>
                    ) : (
                      <>
                        <strong>5% OFF automático</strong> a partir de{" "}
                        {formatCentsToBRL(QUANTITY_COUPON_MIN_CENTS)}, sem código. Faltam{" "}
                        <strong>{formatCentsToBRL(QUANTITY_COUPON_MIN_CENTS - subtotalCents)}</strong>.
                      </>
                    )}
                  </div>
                  <div className="mt-3">
                    <PromotedCouponBox canApply />
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_320px]">
              <div className="space-y-4">
                {items.map((item) => (
                  <div
                    key={item.variantId}
                    className="flex gap-4 rounded-lg border border-[#12294f]/10 p-4"
                  >
                    <div className="h-20 w-20 shrink-0 overflow-hidden rounded-md bg-[#fcfbf8]">
                      {item.thumbnailUrl ? (
                        <img
                          src={item.thumbnailUrl}
                          alt={item.productTitle}
                          className="h-full w-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="flex flex-1 flex-col justify-between">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <Link
                            to="/produto/$slug"
                            params={{ slug: item.productSlug }}
                            className="text-sm font-semibold text-[#12294f] hover:underline"
                          >
                            {item.productTitle}
                          </Link>
                          <p className="text-xs text-muted-foreground">{item.variantName}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => remove(item.variantId)}
                          className="text-muted-foreground hover:text-destructive"
                          aria-label="Remover item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center rounded-md border border-[#12294f]/15">
                          <button
                            type="button"
                            onClick={() => setQuantity(item.variantId, item.quantity - 1)}
                            className="flex h-8 w-8 items-center justify-center text-[#12294f] hover:bg-muted"
                            aria-label="Diminuir quantidade"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-8 text-center text-sm font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => setQuantity(item.variantId, item.quantity + 1)}
                            className="flex h-8 w-8 items-center justify-center text-[#12294f] hover:bg-muted"
                            aria-label="Aumentar quantidade"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-bold text-[#12294f]">
                            {formatCentsToBRL(item.priceCents * item.quantity)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {item.quantity} un. × {formatCentsToBRL(item.priceCents)}
                          </p>
                          <div className="mt-1 flex flex-wrap justify-end gap-1">
                            {freeShippingThresholdCents !== null &&
                            item.priceCents * item.quantity >= freeShippingThresholdCents ? (
                              <span className="rounded-full border border-[#15803d] px-2 py-0.5 text-[10px] font-bold text-[#15803d]">
                                Frete grátis
                              </span>
                            ) : null}
                            {item.priceCents * item.quantity >= QUANTITY_COUPON_MIN_CENTS ? (
                              <span className="rounded-full border border-[#12294f] px-2 py-0.5 text-[10px] font-bold text-[#12294f]">
                                5% OFF automático
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {freeShippingThresholdCents !== null &&
                subtotalCents < freeShippingThresholdCents ? (
                  <CompleteOrderSuggestions />
                ) : null}
              </div>

              <div className="h-fit space-y-4 rounded-lg border border-[#12294f]/10 p-5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-bold text-[#12294f]">
                    {formatCentsToBRL(subtotalCents)}
                  </span>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="cart-coupon" className="flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5" /> Cupom de desconto
                  </Label>
                  {coupons.map((coupon) => {
                    const eligible = subtotalCents >= (coupon.minOrderCents ?? 0);
                    return (
                      <div key={coupon.code} className="space-y-1">
                        <div className="flex items-center justify-between rounded-md border border-[#15803d]/30 bg-[#15803d]/5 px-3 py-2 text-sm">
                          <span className="font-semibold text-[#15803d]">
                            {eligible
                              ? `${coupon.code} aplicado (-${coupon.discountPercent}%)`
                              : `${coupon.code} adicionado, ainda não aplicado`}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeCoupon(coupon.code)}
                            className="text-xs text-muted-foreground hover:text-destructive"
                          >
                            Remover
                          </button>
                        </div>
                        {!eligible ? (
                          <p className="text-xs text-amber-700">
                            Esse cupom vale para compras a partir de{" "}
                            {formatCentsToBRL(coupon.minOrderCents ?? 0)}. Faltam{" "}
                            {formatCentsToBRL((coupon.minOrderCents ?? 0) - subtotalCents)}.
                          </p>
                        ) : null}
                      </div>
                    );
                  })}
                  {coupons.length < MAX_COUPONS ? (
                    <div className="flex gap-2">
                      <Input
                        id="cart-coupon"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        onKeyDown={(e) => {
                          // Enter does the same as the "Aplicar" button (blocked while one is already running).
                          if (e.key === "Enter") {
                            e.preventDefault();
                            if (!applyingCoupon) void handleApplyCoupon();
                          }
                        }}
                        placeholder="Código do cupom"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleApplyCoupon}
                        disabled={applyingCoupon}
                      >
                        {applyingCoupon ? "..." : "Aplicar"}
                      </Button>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Limite de {MAX_COUPONS} cupons por pedido atingido.
                    </p>
                  )}
                  {coupons.length > 0 && coupons.length < MAX_COUPONS ? (
                    <p className="text-xs text-muted-foreground">
                      Você pode adicionar mais {MAX_COUPONS - coupons.length}{" "}
                      {MAX_COUPONS - coupons.length === 1 ? "cupom" : "cupons"}: os descontos se
                      somam.
                    </p>
                  ) : null}
                  {couponError ? <p className="text-xs text-destructive">{couponError}</p> : null}
                </div>

                {discountCents > 0 ? (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">
                      Desconto ({eligibleCoupons.map((c) => (c.code === AUTO_COUPON_CODE ? "5% automático" : c.code)).join(" + ")}
                      {eligibleCoupons.length > 1 ? ` = -${discountPercent}%` : ""})
                    </span>
                    <span className="font-semibold text-[#15803d]">
                      -{formatCentsToBRL(discountCents)}
                    </span>
                  </div>
                ) : null}

                <div className="space-y-1">
                  <Label htmlFor="cart-cep">CEP de entrega</Label>
                  <Input
                    id="cart-cep"
                    value={cep}
                    onChange={(e) => setCep(e.target.value)}
                    onBlur={handleCepBlur}
                    placeholder="00000-000"
                  />
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Frete (J&amp;T Express)</span>
                  {calculatingShipping ? (
                    <span className="text-xs text-muted-foreground">Calculando...</span>
                  ) : shippingCents != null ? (
                    <span className="font-semibold text-[#12294f]">
                      {shippingCents === 0 ? "Grátis" : formatCentsToBRL(shippingCents)}
                    </span>
                  ) : (
                    <span className="text-xs text-muted-foreground">Informe o CEP</span>
                  )}
                </div>
                {shippingError ? <p className="text-xs text-destructive">{shippingError}</p> : null}

                <div className="flex items-center justify-between border-t pt-3 text-base font-bold text-[#12294f]">
                  <span>Total</span>
                  <span>{totalCents != null ? formatCentsToBRL(totalCents) : "—"}</span>
                </div>
                {totalCents == null ? (
                  <p className="text-xs text-muted-foreground">
                    Informe o CEP para ver o valor total antes de finalizar a compra.
                  </p>
                ) : null}

                <Button asChild className="w-full bg-[#15803d] font-bold hover:bg-[#15803d]/90">
                  <Link to="/checkout">Finalizar compra</Link>
                </Button>
                <p className="text-center text-xs text-muted-foreground">
                  Você vai receber e-mails sobre o status do seu pedido.
                </p>
                <p className="text-center text-xs text-muted-foreground">
                  Emitimos nota fiscal para CPF e CNPJ.
                </p>

                <SaveCartBox restoredState={restoredState} />
              </div>
            </div>
          </>
        )}
      </div>

      <SiteFooter />
    </div>
  );
}
