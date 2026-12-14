import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { formatCentsToBRL } from "@/lib/money";
import { useStoreInfo } from "@/lib/store-info";
import { useSiteSettings } from "@/lib/site-data";
import { checkoutTotals, loadAccountRates } from "@/lib/payment-fees";
import { installmentDisplayCents } from "@/lib/installments";

/** Texto de uma opção de parcelamento: "de R$ 14,25 · total R$ 171,00" (sem "última de"; o total exato fica ao lado). */
function installmentText(totalCents: number, n: number): string {
  return `de ${formatCentsToBRL(installmentDisplayCents(totalCents, n))} · total ${formatCentsToBRL(totalCents)}`;
}

import { AUTO_COUPON_CODE, useCart } from "@/lib/cart/cart-context";
import { saveOrderItemsForPurchase, trackMeta } from "@/lib/analytics/meta-events";
import { metaContentId } from "@/lib/analytics/meta-rules";
import {
  getSavedCheckoutInfo,
  saveCheckoutInfo,
  saveCompletedOrderInfo,
  type SavedCheckoutInfo,
} from "@/lib/checkout/saved-info";
import { getReferralCode } from "@/lib/referral/referral-code";
import { getCampaignCode } from "@/lib/marketing/campaign-tracking";
import { fetchShippingQuote, onlyDigits, type ShippingQuote } from "@/lib/shipping/quote";
import { readShippingQuote, writeShippingQuote } from "@/lib/checkout/quote-cache";
import { isValidCep, isValidCpf, isValidEmail, isValidPhone } from "@/lib/checkout/validation";
import { getSavedCartState, remindersTurnedOff, saveCartWithEmail } from "@/lib/cart/saved-cart";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { OrderStatusPanel } from "@/components/checkout/order-status-panel";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [{ title: "Finalizar compra - ALNA" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: CheckoutPage,
});

const FUNCTIONS_URL = `${import.meta.env["VITE_SUPABASE_URL"]}/functions/v1`;
const INSTALLMENT_OPTIONS = Array.from({ length: 12 }, (_, i) => i + 1);

function CheckoutPage() {
  const store = useStoreInfo();
  const { data: siteSettings } = useSiteSettings();
  const freeThresholdCents = siteSettings?.free_shipping_threshold_cents ?? null;
  const {
    items,
    subtotalCents,
    eligibleCoupons,
    discountPercent,
    discountCents,
    clear,
    ready: cartReady,
  } = useCart();
  const [resultOpen, setResultOpen] = useState(false);
  const [resultOrderId, setResultOrderId] = useState<string | null>(null);
  const saved = useMemo(() => getSavedCheckoutInfo(), []);

  // Taxas vigentes da Asaas (API). Ao carregar, a tela recalcula os totais com elas.
  const [, setRatesLoaded] = useState(false);
  useEffect(() => {
    loadAccountRates().then(() => setRatesLoaded(true));
  }, []);

  // Modo do checkout escolhido no admin (Configuração). Lido do banco; padrão: transparente.
  const [checkoutMode, setCheckoutMode] = useState<"transparente" | "asaas">("transparente");
  useEffect(() => {
    supabase
      .from("site_settings")
      .select("checkout_mode")
      .eq("id", "default")
      .maybeSingle()
      .then(({ data }) => {
        if (data?.checkout_mode === "asaas") setCheckoutMode("asaas");
      });
  }, []);

  // Início do checkout: uma vez por visita, com o que estava no carrinho (o carrinho carrega depois da primeira tela).
  const checkoutTracked = useRef(false);
  useEffect(() => {
    if (checkoutTracked.current || items.length === 0) return;
    checkoutTracked.current = true;
    trackMeta("InitiateCheckout", {
      content_ids: items.map((i) => metaContentId(i)),
      content_type: "product",
      num_items: items.reduce((sum, i) => sum + i.quantity, 0),
      value: subtotalCents / 100,
      currency: "BRL",
    });
  }, [items, subtotalCents]);

  const [name, setName] = useState(saved.name ?? "");
  const [cpf, setCpf] = useState(saved.cpf ?? "");
  const [email, setEmail] = useState(saved.email ?? "");
  // Never pre-filled: the customer has to type the address a second time so a typo can't send the
  // order e-mails (and the provisional password) to somebody else.
  const [emailConfirm, setEmailConfirm] = useState("");
  const [phone, setPhone] = useState(saved.phone ?? "");

  // The saved street/number/... are only reused when they belong to the saved CEP — the product page
  // and cart save the CEP alone, which would otherwise glue a new CEP onto an old purchase's address.
  const savedAddress: Partial<SavedCheckoutInfo> =
    saved.addressZip && saved.addressZip === onlyDigits(saved.zip ?? "") ? saved : {};
  // CEP the street/number/... currently on screen belong to; a different CEP wipes them.
  const addressZipRef = useRef<string>(savedAddress.addressZip ?? "");

  const [cep, setCep] = useState(saved.zip ?? "");
  const [street, setStreet] = useState(savedAddress.street ?? "");
  const [number, setNumber] = useState(savedAddress.number ?? "");
  const [complement, setComplement] = useState(savedAddress.complement ?? "");
  const [neighborhood, setNeighborhood] = useState(savedAddress.neighborhood ?? "");
  const [city, setCity] = useState(savedAddress.city ?? "");
  const [state, setState] = useState(savedAddress.state ?? "");
  const [lookingUpCep, setLookingUpCep] = useState(false);

  // Frete já calculado no carrinho (mesmo CEP e mesmos itens): aparece logo, sem recalcular nem mostrar "—".
  const [mountQuote] = useState(() => readShippingQuote(onlyDigits(saved.zip ?? ""), items));
  const skipQuoteOnMount = useRef(mountQuote !== null);
  const [shippingCents, setShippingCents] = useState<number | null>(mountQuote?.priceCents ?? null);
  const [shippingError, setShippingError] = useState<string | null>(null);
  const [calculatingShipping, setCalculatingShipping] = useState(false);
  const [deliveryDays, setDeliveryDays] = useState<number | null>(
    mountQuote?.deliveryTimeDays ?? null,
  );
  // Resumo do pedido: aberto no computador; no celular começa recolhido para não ocupar a tela.
  const [summaryOpen, setSummaryOpen] = useState(() =>
    typeof window === "undefined" ? true : window.matchMedia("(min-width: 640px)").matches,
  );

  // Vem da escolha feita na página do produto (ou da última vez aqui); sem isso voltava sempre para o Pix.
  const [paymentMethod, setPaymentMethod] = useState<"pix" | "credit_card">(() =>
    getSavedCheckoutInfo().paymentMethod === "cartao" ? "credit_card" : "pix",
  );
  const [installmentCount, setInstallmentCount] = useState(1);
  const [cardNumber, setCardNumber] = useState("");
  const [cardHolder, setCardHolder] = useState("");
  const [cardMonth, setCardMonth] = useState("");
  const [cardYear, setCardYear] = useState("");
  const [cardCcv, setCardCcv] = useState("");

  const [submitting, setSubmitting] = useState(false);

  // Both e-mails typed and equal: keeps the cart for the "carrinho abandonado" reminders (the notice is right
  // below the field). Skipped if the cart is already saved or the shopper said they don't want reminders.
  function handleEmailConfirmBlur() {
    const typed = email.trim().toLowerCase();
    if (!typed || typed !== emailConfirm.trim().toLowerCase()) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(typed)) return;
    if (items.length === 0 || getSavedCartState() || remindersTurnedOff()) return;
    void saveCartWithEmail(typed, phone, items);
  }

  // Id of the latest CEP lookup; answers from an older one (the shopper kept typing) are discarded.
  const cepRequestRef = useRef(0);

  // Looks up the address (ViaCEP) and the freight at the same time, so a slow address service never
  // holds back the freight — and with it the "Finalizar pedido" button.
  async function resolveCep() {
    const digits = onlyDigits(cep);
    if (digits.length !== 8) return;
    const requestId = ++cepRequestRef.current;
    const isStale = () => requestId !== cepRequestRef.current;

    // A different CEP means a different destination: wipe the whole address (including number and
    // complement, which ViaCEP never returns) so nothing from the previous address rides along — a
    // parcel must never go to the new street with the old house number.
    const cepChanged = digits !== addressZipRef.current;
    if (cepChanged) {
      addressZipRef.current = digits;
      setStreet("");
      setNumber("");
      setComplement("");
      setNeighborhood("");
      setCity("");
      setState("");
      saveCheckoutInfo({
        zip: digits,
        addressZip: "",
        street: "",
        number: "",
        complement: "",
        neighborhood: "",
        city: "",
        state: "",
      });
    } else {
      saveCheckoutInfo({ zip: digits });
    }

    setShippingError(null);
    setCalculatingShipping(true);
    // Mesmo CEP e mesmos itens já calculados no carrinho: reaproveita, sem nova consulta.
    const cached = readShippingQuote(digits, items);
    const quotePromise: Promise<ShippingQuote | { error: string }> = cached
      ? Promise.resolve(cached)
      : fetchShippingQuote(
          digits,
          items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        );

    if (cepChanged || !street) {
      setLookingUpCep(true);
      void (async () => {
        try {
          const viaCepResp = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
          const viaCep = await viaCepResp.json();
          // If ViaCEP doesn't know this CEP the fields stay empty, to be typed by hand.
          if (!isStale() && !viaCep.erro) {
            setStreet(viaCep.logradouro ?? "");
            setNeighborhood(viaCep.bairro ?? "");
            setCity(viaCep.localidade ?? "");
            setState(viaCep.uf ?? "");
          }
        } catch {
          // ViaCEP indisponível — deixa os campos para preenchimento manual.
        } finally {
          if (!isStale()) setLookingUpCep(false);
        }
      })();
    } else {
      setLookingUpCep(false);
    }

    const result = await quotePromise;
    if (isStale()) return;
    setCalculatingShipping(false);
    if ("error" in result) {
      setShippingCents(null);
      setDeliveryDays(null);
      setShippingError(result.error);
    } else {
      setShippingCents(result.priceCents);
      setDeliveryDays(result.deliveryTimeDays);
      writeShippingQuote(digits, items, result);
    }
  }

  // Freight is quoted as soon as the CEP has its 8 digits (with or without the hyphen) and again when
  // the cart changes — the shopper no longer has to leave the field for the button to unlock.
  const cepDigits = onlyDigits(cep);
  const itemsKey = items.map((i) => `${i.variantId}:${i.quantity}`).join("|");
  useEffect(() => {
    if (skipQuoteOnMount.current) {
      skipQuoteOnMount.current = false;
      return;
    }
    if (cepDigits.length !== 8 || items.length === 0) {
      cepRequestRef.current++;
      setShippingCents(null);
      setDeliveryDays(null);
      setShippingError(null);
      setCalculatingShipping(false);
      setLookingUpCep(false);
      // CEP apagado: rua, bairro, cidade e UF vinham desse CEP e saem com ele.
      if (cepDigits.length < 8 && (street || neighborhood || city || state)) {
        addressZipRef.current = "";
        setStreet("");
        setNeighborhood("");
        setCity("");
        setState("");
        saveCheckoutInfo({
          zip: cepDigits,
          addressZip: "",
          street: "",
          neighborhood: "",
          city: "",
          state: "",
        });
      }
      return;
    }
    // Carrinho mudou (ou CEP novo): o total antigo não pode ficar na tela enquanto o frete é recalculado.
    if (!readShippingQuote(cepDigits, items)) {
      setShippingCents(null);
      setDeliveryDays(null);
    }
    void resolveCep();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cepDigits, itemsKey]);

  // Lista = produtos (com cupons) + frete; a cobertura da taxa já está dentro dos produtos.
  const listCents = shippingCents != null ? subtotalCents - discountCents + shippingCents : null;
  const totalsFor = (n: number) =>
    listCents == null
      ? null
      : checkoutTotals({
          listCents,
          paymentMethod: paymentMethod === "pix" ? "pix" : "credit_card",
          installmentCount: n,
        });
  const totals = totalsFor(installmentCount);
  const displayTotalCents = totals?.chargedCents ?? null;
  // Enquanto o frete não existe: explica o motivo em vez de mostrar "—" ou um total vazio.
  const pendingLabel = onlyDigits(cep).length === 8 ? "Calculando…" : "Informe o CEP";

  // Campos que faltam ou estão inválidos, na ordem da tela. Sem isso o pedido não é enviado.
  const missingFields: { id: string; label: string }[] = [];
  if (name.trim().length < 3) missingFields.push({ id: "name", label: "nome completo" });
  if (!isValidCpf(cpf)) missingFields.push({ id: "cpf", label: "CPF válido" });
  if (!isValidEmail(email)) missingFields.push({ id: "email", label: "e-mail válido" });
  else if (email.trim().toLowerCase() !== emailConfirm.trim().toLowerCase())
    missingFields.push({ id: "email-confirm", label: "confirmação do e-mail igual" });
  if (!isValidPhone(phone)) missingFields.push({ id: "phone", label: "telefone com DDD" });
  if (!isValidCep(cep)) missingFields.push({ id: "cep", label: "CEP" });
  else if (shippingCents == null)
    missingFields.push({ id: "cep", label: "frete calculado (confira o CEP)" });
  if (!street.trim()) missingFields.push({ id: "street", label: "rua" });
  if (!number.trim()) missingFields.push({ id: "number", label: "número" });
  if (!neighborhood.trim()) missingFields.push({ id: "neighborhood", label: "bairro" });
  if (!city.trim()) missingFields.push({ id: "city", label: "cidade" });
  if (!/^[A-Za-z]{2}$/.test(state.trim())) missingFields.push({ id: "state", label: "UF" });
  const missingText = missingFields.map((f) => f.label).join(", ");

  async function handleSubmit() {
    if (items.length === 0) {
      toast.error("Seu carrinho está vazio.");
      return;
    }
    if (missingFields.length > 0) {
      toast.error(`Falta preencher: ${missingText}.`);
      document.getElementById(missingFields[0]!.id)?.focus();
      return;
    }
    if (email.trim().toLowerCase() !== emailConfirm.trim().toLowerCase()) {
      toast.error("Os dois e-mails precisam ser iguais. Confira a digitação.");
      return;
    }
    if (
      paymentMethod === "credit_card" &&
      checkoutMode !== "asaas" &&
      (!cardNumber || !cardHolder || !cardMonth || !cardYear || !cardCcv)
    ) {
      toast.error("Preencha os dados do cartão.");
      return;
    }

    setSubmitting(true);
    setResultOrderId(null);
    setResultOpen(true);
    try {
      const resp = await fetch(`${FUNCTIONS_URL}/checkout-create`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: { name, cpfCnpj: cpf, email, phone },
          shippingAddress: { zip: cep, street, number, complement, neighborhood, city, state },
          items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          paymentMethod,
          couponCodes: eligibleCoupons.length ? eligibleCoupons.map((c) => c.code) : undefined,
          referredByCode: getReferralCode() ?? undefined,
          utmCampaign: getCampaignCode() ?? undefined,
          installmentCount: paymentMethod === "credit_card" ? installmentCount : undefined,
          creditCard:
            paymentMethod === "credit_card" && checkoutMode !== "asaas"
              ? {
                  holderName: cardHolder,
                  number: cardNumber,
                  expiryMonth: cardMonth,
                  expiryYear: cardYear,
                  ccv: cardCcv,
                }
              : undefined,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        setResultOpen(false);
        toast.error(json.error ?? "Não foi possível finalizar o pedido.");
        return;
      }
      saveCompletedOrderInfo({
        name,
        cpf,
        email,
        phone,
        zip: onlyDigits(cep),
        addressZip: onlyDigits(cep),
        street,
        number,
        complement,
        neighborhood,
        city,
        state,
      });
      // Guarda os itens do pedido para o Purchase (disparado só quando o pagamento for confirmado).
      if (json.orderId) {
        saveOrderItemsForPurchase(
          json.orderId as string,
          items.map((i) => metaContentId(i)),
          items.reduce((sum, i) => sum + i.quantity, 0),
        );
      }
      clear();
      if (json.invoiceUrl) {
        // Checkout da Asaas: o cliente digita o cartão na página da Asaas. A confirmação vem do webhook.
        window.location.assign(json.invoiceUrl as string);
        return;
      }
      setResultOrderId(json.orderId);
    } catch {
      setResultOpen(false);
      toast.error("Não foi possível finalizar o pedido. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  }

  // Botão "Finalizar pedido" com o total e o aviso do que falta. Aparece no fim do pagamento (celular)
  // e dentro do resumo (computador), para ficar na primeira tela junto do total.
  const finalizarBlock = (visibility: string) => (
    <div className={`space-y-2 ${visibility}`}>
      <Button
        onClick={handleSubmit}
        disabled={submitting || missingFields.length > 0}
        className="mt-2 w-full bg-[#15803d] text-base font-bold hover:bg-[#15803d]/90"
      >
        {submitting
          ? "Processando..."
          : displayTotalCents != null
            ? `Finalizar pedido · ${formatCentsToBRL(displayTotalCents)}`
            : "Finalizar pedido"}
      </Button>
      {!submitting && missingFields.length > 0 ? (
        <p className="text-center text-xs text-destructive">Falta preencher: {missingText}.</p>
      ) : null}
    </div>
  );

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />

      <div className="mx-auto max-w-5xl px-4 py-10">
        <h1 className="text-2xl font-bold text-[#12294f]">Finalizar compra</h1>

        {!cartReady ? (
          <p className="mt-8 text-sm text-muted-foreground">Carregando seu carrinho…</p>
        ) : items.length === 0 ? (
          <p className="mt-8 text-sm text-muted-foreground">Seu carrinho está vazio.</p>
        ) : (
          // No computador: dados, endereço e pagamento à esquerda; resumo com total e botão final fixo à direita,
          // na primeira tela. No celular: uma coluna, na ordem de sempre.
          <div className="mt-8 space-y-8 lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start lg:gap-x-10 lg:space-y-0">
            <section className="space-y-4 lg:col-start-1 lg:row-start-1">
              <h2 className="text-sm font-bold uppercase tracking-wide text-[#12294f]">
                Seus dados
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="name">Nome completo</Label>
                  <Input id="name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="cpf">CPF ou CNPJ</Label>
                  <Input id="cpf" value={cpf} onChange={(e) => setCpf(e.target.value)} />
                  <p className="text-xs text-muted-foreground">
                    Emitimos nota fiscal para CPF e CNPJ.
                  </p>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="phone">WhatsApp</Label>
                  <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="email">E-mail</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="email-confirm">Confirme o e-mail</Label>
                  <Input
                    id="email-confirm"
                    type="email"
                    autoComplete="off"
                    value={emailConfirm}
                    onChange={(e) => setEmailConfirm(e.target.value)}
                    onPaste={(e) => e.preventDefault()}
                    onBlur={handleEmailConfirmBlur}
                    aria-invalid={
                      emailConfirm !== "" &&
                      email.trim().toLowerCase() !== emailConfirm.trim().toLowerCase()
                    }
                  />
                  {emailConfirm !== "" &&
                  email.trim().toLowerCase() !== emailConfirm.trim().toLowerCase() ? (
                    <p className="text-xs text-destructive">Os e-mails não são iguais.</p>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Digite de novo: enviamos a confirmação do pedido e o acesso à sua conta para
                      este e-mail.
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground">
                    Se você não concluir a compra, enviamos até 2 lembretes por e-mail sobre ela. Dá
                    para cancelar em qualquer e-mail.
                  </p>
                </div>
              </div>
            </section>

            <section className="space-y-4 lg:col-start-1 lg:row-start-2">
              <h2 className="text-sm font-bold uppercase tracking-wide text-[#12294f]">
                Endereço de entrega
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="cep">CEP</Label>
                  <Input
                    id="cep"
                    value={cep}
                    onChange={(e) => setCep(e.target.value)}
                    inputMode="numeric"
                    placeholder="00000-000"
                  />
                  {lookingUpCep ? (
                    <p className="text-xs text-muted-foreground">Buscando endereço...</p>
                  ) : null}
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="street">Rua</Label>
                  <Input id="street" value={street} onChange={(e) => setStreet(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="number">Número</Label>
                  <Input id="number" value={number} onChange={(e) => setNumber(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="complement">Complemento</Label>
                  <Input
                    id="complement"
                    value={complement}
                    onChange={(e) => setComplement(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="neighborhood">Bairro</Label>
                  <Input
                    id="neighborhood"
                    value={neighborhood}
                    onChange={(e) => setNeighborhood(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="city">Cidade</Label>
                  <Input id="city" value={city} onChange={(e) => setCity(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="state">UF</Label>
                  <Input
                    id="state"
                    maxLength={2}
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                  />
                </div>
              </div>

              <div className="rounded-md border border-dashed p-3 text-sm">
                {calculatingShipping ? (
                  <span className="text-muted-foreground">
                    Calculando frete (J&amp;T Express)...
                  </span>
                ) : shippingCents != null ? (
                  <span className="font-semibold text-[#12294f]">
                    Frete J&amp;T Express:{" "}
                    {shippingCents === 0 ? "Grátis" : formatCentsToBRL(shippingCents)}
                  </span>
                ) : shippingError ? (
                  <span className="text-destructive">
                    {shippingError}{" "}
                    <button
                      type="button"
                      className="font-semibold underline"
                      onClick={() => void resolveCep()}
                    >
                      Tentar de novo
                    </button>
                  </span>
                ) : (
                  <span className="text-muted-foreground">
                    Informe o CEP para calcular o frete.
                  </span>
                )}
              </div>
            </section>

            <section className="space-y-3 rounded-lg border border-[#12294f]/10 p-4 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:sticky lg:top-4">
              <button
                type="button"
                onClick={() => setSummaryOpen((open) => !open)}
                aria-expanded={summaryOpen}
                className="flex w-full items-center justify-between text-left"
              >
                <span className="text-sm font-bold uppercase tracking-wide text-[#12294f]">
                  Resumo do pedido
                </span>
                <span className="text-sm font-bold text-[#12294f]">
                  {displayTotalCents != null
                    ? formatCentsToBRL(displayTotalCents)
                    : `${items.length} ${items.length === 1 ? "item" : "itens"}`}
                  {summaryOpen ? " ▴" : " ▾"}
                </span>
              </button>
              {summaryOpen ? (
                <ul className="space-y-3">
                  {items.map((item) => (
                    <li key={item.variantId} className="flex items-center gap-3">
                      {item.thumbnailUrl ? (
                        <img
                          src={item.thumbnailUrl}
                          alt=""
                          width={56}
                          height={56}
                          loading="lazy"
                          decoding="async"
                          className="h-14 w-14 flex-none rounded object-cover"
                        />
                      ) : (
                        <span className="h-14 w-14 flex-none rounded bg-[#12294f]/5" />
                      )}
                      <div className="min-w-0 flex-1 text-sm">
                        <p className="font-medium text-[#12294f]">{item.productTitle}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.variantName ? `${item.variantName} · ` : ""}Quantidade:{" "}
                          {item.quantity}
                        </p>
                      </div>
                      <p className="flex-none text-sm font-semibold text-[#12294f]">
                        {formatCentsToBRL(item.priceCents * item.quantity)}
                      </p>
                    </li>
                  ))}
                  <li className="text-xs text-muted-foreground">
                    {deliveryDays != null
                      ? `Prazo estimado de entrega: ${deliveryDays} dias (J&T Express)`
                      : "Prazo de entrega: informe o CEP para ver."}
                  </li>
                </ul>
              ) : null}
              {summaryOpen ? (
                <div className="space-y-2 border-t pt-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal</span>
                    <span>{formatCentsToBRL(subtotalCents)}</span>
                  </div>
                  {discountCents > 0 ? (
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        Desconto (
                        {eligibleCoupons
                          .map((c) => (c.code === AUTO_COUPON_CODE ? "5% automático" : c.code))
                          .join(" + ")}
                        {eligibleCoupons.length > 1 ? ` = -${discountPercent}%` : ""})
                      </span>
                      <span className="text-[#15803d]">-{formatCentsToBRL(discountCents)}</span>
                    </div>
                  ) : null}
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Frete (J&amp;T Express)</span>
                    <span>
                      {shippingCents == null
                        ? freeThresholdCents != null &&
                          subtotalCents - discountCents >= freeThresholdCents
                          ? "Grátis (falta só o CEP para confirmar)"
                          : pendingLabel
                        : shippingCents === 0
                          ? "Grátis"
                          : formatCentsToBRL(shippingCents)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between pt-1 text-base font-bold text-[#12294f]">
                    <span>Total</span>
                    <span>
                      {displayTotalCents != null
                        ? formatCentsToBRL(displayTotalCents)
                        : pendingLabel}
                    </span>
                  </div>
                </div>
              ) : null}
              {finalizarBlock("hidden lg:block")}
            </section>

            <section className="space-y-4 rounded-lg border border-[#12294f]/10 p-5 lg:col-start-1 lg:row-start-3">
              <h2 className="text-sm font-bold uppercase tracking-wide text-[#12294f]">
                Forma de pagamento
              </h2>
              <RadioGroup
                value={paymentMethod}
                onValueChange={(v) => {
                  const method = v === "credit_card" ? "credit_card" : "pix";
                  setPaymentMethod(method);
                  saveCheckoutInfo({ paymentMethod: method === "credit_card" ? "cartao" : "pix" });
                }}
                className="grid grid-cols-2 gap-2"
              >
                <label
                  className={`flex cursor-pointer items-center gap-2 rounded-md border p-3 text-sm ${
                    paymentMethod === "pix"
                      ? "border-[#15803d] bg-[#15803d]/5"
                      : "border-[#12294f]/15"
                  }`}
                >
                  <RadioGroupItem value="pix" /> PIX
                </label>
                <label
                  className={`flex cursor-pointer items-center gap-2 rounded-md border p-3 text-sm ${
                    paymentMethod === "credit_card"
                      ? "border-[#15803d] bg-[#15803d]/5"
                      : "border-[#12294f]/15"
                  }`}
                >
                  <RadioGroupItem value="credit_card" /> Cartão de crédito
                </label>
              </RadioGroup>

              {paymentMethod === "credit_card" ? (
                <div className="space-y-3 rounded-md border border-[#12294f]/15 p-4">
                  {checkoutMode !== "asaas" ? (
                    <>
                      <div className="space-y-1">
                        <Label htmlFor="cardNumber">Número do cartão</Label>
                        <Input
                          id="cardNumber"
                          inputMode="numeric"
                          value={cardNumber}
                          onChange={(e) => setCardNumber(e.target.value)}
                          placeholder="0000 0000 0000 0000"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor="cardHolder">Nome impresso no cartão</Label>
                        <Input
                          id="cardHolder"
                          value={cardHolder}
                          onChange={(e) => setCardHolder(e.target.value)}
                        />
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <Label htmlFor="cardMonth">Mês</Label>
                          <Input
                            id="cardMonth"
                            placeholder="MM"
                            maxLength={2}
                            value={cardMonth}
                            onChange={(e) => setCardMonth(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="cardYear">Ano</Label>
                          <Input
                            id="cardYear"
                            placeholder="AAAA"
                            maxLength={4}
                            value={cardYear}
                            onChange={(e) => setCardYear(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="cardCcv">CVV</Label>
                          <Input
                            id="cardCcv"
                            maxLength={4}
                            value={cardCcv}
                            onChange={(e) => setCardCcv(e.target.value)}
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      Você será levado para a página segura da Asaas para digitar os dados do
                      cartão.
                    </p>
                  )}
                  <div className="space-y-1">
                    <Label>Parcelas</Label>
                    <Select
                      value={String(installmentCount)}
                      onValueChange={(v) => setInstallmentCount(Number(v))}
                    >
                      <SelectTrigger>
                        <SelectValue>
                          {installmentCount}x
                          {totals != null
                            ? ` ${installmentText(totals.chargedCents, installmentCount)}`
                            : ""}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {INSTALLMENT_OPTIONS.map((n) => (
                          <SelectItem key={n} value={String(n)}>
                            {n}x
                            {(() => {
                              const t = totalsFor(n);
                              return t != null ? ` ${installmentText(t.chargedCents, n)}` : "";
                            })()}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              ) : null}

              {finalizarBlock("lg:hidden")}
            </section>
          </div>
        )}
      </div>

      <Dialog open={resultOpen} onOpenChange={setResultOpen}>
        <DialogContent className="max-w-md">
          <DialogTitle className="sr-only">Status do pagamento</DialogTitle>
          {resultOrderId ? (
            <OrderStatusPanel orderId={resultOrderId} />
          ) : paymentMethod === "credit_card" && checkoutMode === "asaas" ? (
            <div className="space-y-4 py-4 text-sm text-[#12294f]">
              <p className="text-center font-semibold">Estamos preparando o seu pagamento</p>
              <p className="text-muted-foreground">
                Em alguns segundos você será levado para a <strong>página segura da Asaas</strong>,
                empresa especializada em pagamentos. Não feche esta janela.
              </p>
              <ol className="list-decimal space-y-2 pl-5 text-muted-foreground">
                <li>Lá você digita os dados do seu cartão e confirma o pagamento.</li>
                <li>
                  Os dados do cartão são enviados direto para a Asaas. A ALNA não vê nem guarda o
                  número do seu cartão.
                </li>
                <li>
                  Depois do pagamento, a própria Asaas mostra a confirmação. A confirmação do pedido
                  também chega no seu e-mail.
                </li>
              </ol>
              <p className="text-xs text-muted-foreground">
                Ficou com alguma dúvida? Fale com a gente pelo WhatsApp {store.phone}.
              </p>
            </div>
          ) : (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Processando pagamento...
            </p>
          )}
        </DialogContent>
      </Dialog>

      <SiteFooter />
    </div>
  );
}
