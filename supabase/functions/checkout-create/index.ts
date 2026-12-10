// Public (guest checkout, no login yet). This is the single source of truth for order pricing —
// the browser only ever sends variantId+quantity; price, shipping and installment fee are always
// recomputed here from the database and from Melhor Envio/Asaas, never trusted from the client.
//
// Card data (number/ccv) passes through this function in memory only, over HTTPS, and is never
// logged or persisted — it's relayed straight to Asaas in the same request.
//
// Asaas API key: Supabase Vault, Admin > Conexões de API, integration id "payment_gateway".
import { createClient } from "jsr:@supabase/supabase-js@2";
import { randomPassword } from "../_shared/random-password.ts";
import { sendEmail } from "../_shared/send-email.ts";
import { renderEmailTemplate } from "../_shared/render-template.ts";
import { notifyPaymentConfirmed } from "../_shared/notify-payment-confirmed.ts";
import { packOrder } from "../_shared/package-dimensions.ts";
import { reportPaymentProblem } from "../_shared/payment-alert.ts";
import { qualifiesForFreeShipping, readFreeShippingThresholdCents } from "../_shared/free-shipping.ts";
import { getAccountRates, type AccountRates } from "../_shared/asaas-fees.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const SITE_URL = "https://store.alna.sale";
const JT_EXPRESS_SERVICE_ID = "33";
const ASAAS_API = "https://api.asaas.com/v3";

// Taxas da Asaas (cartão e Pix) são lidas da API a cada checkout (cache de 1h), para acompanhar a
// promoção e a tabela padrão sem mexer no código. Ver supabase/functions/_shared/asaas-fees.ts.

type CheckoutItem = { variantId: string; quantity: number };
type CheckoutBody = {
  customer: { name: string; cpfCnpj: string; email: string; phone: string };
  shippingAddress: {
    zip: string;
    street: string;
    number: string;
    complement?: string;
    neighborhood: string;
    city: string;
    state: string;
  };
  items: CheckoutItem[];
  paymentMethod: "pix" | "credit_card";
  installmentCount?: number;
  /** Legacy single coupon (older cached pages). */
  couponCode?: string;
  /** Up to MAX_COUPONS coupons; their percentages add up. */
  couponCodes?: string[];
  referredByCode?: string;
  utmCampaign?: string;
  creditCard?: {
    holderName: string;
    number: string;
    expiryMonth: string;
    expiryYear: string;
    ccv: string;
  };
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function onlyDigits(value: string) {
  return (value ?? "").replace(/\D/g, "");
}

function todayISODate() {
  return new Date().toISOString().slice(0, 10);
}

function formatBRL(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Copies, at the moment of the sale, the numbers the price was built with (cost, tax, margin...) and the payment rule used.
// Lives in order_item_pricing / order_payment_snapshot (admin-only: no policies, no grants for customers).
// deno-lint-ignore no-explicit-any
async function savePricingSnapshot(admin: any, input: {
  orderId: string;
  items: { id: string; product_variant_id: string | null }[];
  variants: Record<string, unknown>[];
  paymentMethod: string;
  installmentCount: number;
  rates: AccountRates;
  /** Cobertura da taxa embutida no preço (R$ por unidade × quantidade), em centavos. */
  coverageCents: number;
  /** Desconto da loja dado ao cliente neste pedido (cobertura − taxa real), em centavos. */
  storeDiscountCents: number;
}) {
  const n = (value: unknown) => (value == null ? null : Number(value));
  const rows = input.items.map((item) => {
    const v = input.variants.find((x) => x.id === item.product_variant_id) ?? {};
    const cost = n(v.cost_cents);
    return {
      order_item_id: item.id,
      order_id: input.orderId,
      cost_total_cents: cost == null ? null : cost + (n(v.extra_cost_cents) ?? 0) + (n(v.freight_cost_cents) ?? 0),
      tax_rate_pct: n(v.tax_rate_pct),
      card_fee_pct: n(v.card_fee_pct),
      margin_pct: n(v.margin_pct),
      coupon_avg_pct: n(v.coupon_avg_pct),
      shipping_cost_pct: n(v.shipping_cost_pct),
      discount_pct: n(v.discount_pct),
      compare_at_price_cents: n(v.compare_at_price_cents),
      pricing_estimated: false,
    };
  });
  if (rows.length) {
    const { error } = await admin.from("order_item_pricing").upsert(rows, { onConflict: "order_item_id" });
    if (error) console.error("[checkout-create] snapshot dos itens", error);
  }
  const isPix = input.paymentMethod === "pix";
  const { error: payError } = await admin.from("order_payment_snapshot").upsert({
    order_id: input.orderId,
    pix_discount_pct: null,
    card_fee_pct: isPix ? null : Math.round(cardFeePercentFor(input.installmentCount, input.rates) * 10000) / 100,
    card_fee_fixed_cents: isPix ? input.rates.pix.fixedCents : input.rates.card.fixedCents,
    coverage_cents: input.coverageCents,
    store_discount_cents: input.storeDiscountCents,
  }, { onConflict: "order_id" });
  if (payError) console.error("[checkout-create] snapshot do pagamento", payError);
}

function cardFeePercentFor(installmentCount: number, rates: AccountRates) {
  const tiers = rates.card.tiers;
  const tier = tiers.find((t) => installmentCount <= t.max);
  return (tier ?? tiers[tiers.length - 1]).pct;
}

/** Grosses up the amount so Alna nets exactly `baseCents` after Asaas's cut (% + taxa fixa). */
function grossUpForCardFee(baseCents: number, installmentCount: number, rates: AccountRates) {
  const pct = cardFeePercentFor(installmentCount, rates);
  const totalCents = Math.round((baseCents + rates.card.fixedCents) / (1 - pct));
  return totalCents;
}

// Most coupons that can be combined in one order (keep in sync with MAX_COUPONS in src/lib/cart/cart-context.tsx).
const MAX_COUPONS = 3;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const admin = createClient(supabaseUrl, serviceRoleKey);

  let orderId: string | null = null;

  try {
    const body = (await req.json()) as CheckoutBody;

    if (!body.items?.length) return jsonResponse({ error: "Carrinho vazio." }, 400);
    if (!body.customer?.cpfCnpj || !body.customer?.name || !body.customer?.email) {
      return jsonResponse({ error: "Dados do comprador incompletos." }, 400);
    }
    if (!body.shippingAddress?.zip) {
      return jsonResponse({ error: "Endereço de entrega incompleto." }, 400);
    }

    const installmentCount =
      body.paymentMethod === "credit_card" ? Math.min(12, Math.max(1, body.installmentCount ?? 1)) : 1;

    // 1. Recompute subtotal from the database — never trust prices from the client.
    const { data: variants, error: variantsError } = await admin
      .from("product_variants")
      .select(
        "id, name, sku, parent_variant_id, price_cents, stock_quantity, product_id, products(title), package_height_cm, package_length_cm, package_weight_kg, package_width_cm, cost_cents, extra_cost_cents, freight_cost_cents, tax_rate_pct, card_fee_pct, card_fee_fixed_cents, margin_pct, coupon_avg_pct, shipping_cost_pct, discount_pct, compare_at_price_cents",
      )
      .in("id", body.items.map((i) => i.variantId));
    if (variantsError) throw variantsError;
    if (!variants || variants.length !== body.items.length) {
      return jsonResponse({ error: "Um ou mais produtos não foram encontrados." }, 400);
    }

    // Uma primária que tem secundárias não se vende sozinha: o cliente precisa escolher a secundária.
    const { data: childRows } = await admin
      .from("product_variants")
      .select("parent_variant_id")
      .in("parent_variant_id", body.items.map((i) => i.variantId));
    if (childRows && childRows.length > 0) {
      return jsonResponse({ error: "Escolha a variação (tamanho ou cor) antes de comprar." }, 400);
    }

    // 1a0. Variação sem preço válido (zero) ou sem custo sincronizado não se vende: a loja não pode cobrar
    // um valor que não foi calculado pela fórmula da Precificação. Checado antes de qualquer gravação.
    const withoutValidPrice = variants.filter(
      (v) => !(Number(v.price_cents) > 0) || v.cost_cents == null,
    );
    if (withoutValidPrice.length > 0) {
      const skus = withoutValidPrice.map((v) => v.sku ?? v.name).join(", ");
      return jsonResponse(
        { error: `Produto sem preço válido para venda: ${skus}. Retire do carrinho e tente novamente.` },
        409,
      );
    }

    // 1a. Block the purchase outright if any item now exceeds what's in stock — this is the only
    // server-side check in the whole flow (the product page's "sem estoque" gating is client-side
    // only), and it runs before anything is charged or an order row is even created.
    const insufficientStock = body.items
      .map((item) => {
        const variant = variants.find((v) => v.id === item.variantId)!;
        return { sku: variant.sku, available: variant.stock_quantity, requested: item.quantity };
      })
      .filter((item) => item.requested > item.available);
    if (insufficientStock.length > 0) {
      const details = insufficientStock
        .map((item) =>
          item.available > 0 ? `${item.sku} (restam ${item.available})` : `${item.sku} (sem estoque)`,
        )
        .join(", ");
      return jsonResponse(
        {
          error: `Estoque insuficiente para: ${details}. Atualize as quantidades no carrinho e tente novamente.`,
        },
        409,
      );
    }

    // Secundária leva o nome da primária na frente (ex.: "G - Cinza"), igual ao carrinho.
    const parentIds = [
      ...new Set(variants.map((v) => v.parent_variant_id as string | null).filter((x): x is string => Boolean(x))),
    ];
    const parentNames = new Map<string, string>();
    if (parentIds.length > 0) {
      const { data: parents } = await admin.from("product_variants").select("id, name").in("id", parentIds);
      for (const p of parents ?? []) parentNames.set(p.id as string, p.name as string);
    }
    const displayName = (variant: { name: string; parent_variant_id?: string | null }) => {
      const parent = variant.parent_variant_id ? parentNames.get(variant.parent_variant_id) : undefined;
      return parent ? `${parent} - ${variant.name}` : variant.name;
    };

    const orderItemsPayload = body.items.map((item) => {
      const variant = variants.find((v) => v.id === item.variantId)!;
      return {
        product_variant_id: variant.id,
        product_title: (variant.products as { title: string } | null)?.title ?? "Produto",
        variant_name: displayName(variant),
        sku: variant.sku,
        unit_price_cents: variant.price_cents,
        quantity: item.quantity,
      };
    });
    const subtotalCents = orderItemsPayload.reduce(
      (sum, i) => sum + i.unit_price_cents * i.quantity,
      0,
    );

    // 1b. Validate the coupons server-side — never trust a discount value from the client. Up to
    // MAX_COUPONS coupons can be combined and their percentages add up (never above 100%).
    let discountCents = 0;
    let appliedCouponCode: string | null = null;
    const requestedCodes = [
      ...new Set(
        [...(body.couponCodes ?? []), ...(body.couponCode ? [body.couponCode] : [])]
          .map((c) => String(c).trim().toUpperCase())
          .filter(Boolean),
      ),
    ].slice(0, MAX_COUPONS);
    if (requestedCodes.length) {
      const { data: coupons } = await admin
        .from("coupons")
        .select(
          "code, discount_percent, valid_from, valid_until, active, min_order_cents, personal_for_email, max_uses, uses_count, is_model",
        )
        .in("code", requestedCodes);
      const now = new Date();
      const appliedCodes: string[] = [];
      let totalPercent = 0;
      for (const code of requestedCodes) {
        const coupon = (coupons ?? []).find((c) => c.code === code);
        // Personal (abandoned-cart) coupons never fail silently: the customer sees the discount in the cart,
        // so a refusal here must be explained instead of quietly charging the full price.
        if (coupon?.personal_for_email) {
          if (coupon.personal_for_email !== body.customer.email.trim().toLowerCase()) {
            return jsonResponse({ error: "Esse cupom é pessoal e só vale para o e-mail que o recebeu." }, 400);
          }
          if (coupon.uses_count >= (coupon.max_uses ?? 1)) {
            return jsonResponse({ error: "Esse cupom pessoal já foi utilizado." }, 400);
          }
          if (!coupon.active || (coupon.valid_until && new Date(coupon.valid_until) < now)) {
            return jsonResponse({ error: "Esse cupom pessoal venceu." }, 400);
          }
        }
        const withinWindow =
          coupon?.active &&
          !coupon.is_model &&
          (!coupon.valid_from || new Date(coupon.valid_from) <= now) &&
          (!coupon.valid_until || new Date(coupon.valid_until) >= now) &&
          subtotalCents >= (coupon.min_order_cents ?? 0);
        if (coupon && withinWindow) {
          totalPercent += Number(coupon.discount_percent);
          appliedCodes.push(coupon.code);
        }
      }
      if (appliedCodes.length) {
        discountCents = Math.round(subtotalCents * (Math.min(100, totalPercent) / 100));
        // Stored as a comma-separated list; count_coupon_use_on_paid counts each code once the order is paid.
        appliedCouponCode = appliedCodes.join(",");
      }
    }

    // 2. Real shipping quote (J&T Express only), same logic as calculate-shipping.
    const { data: settings } = await admin
      .from("site_settings")
      .select("shipping_origin_zip, free_shipping_threshold_cents, checkout_mode")
      .eq("id", "default")
      .maybeSingle();
    // Modo escolhido no admin (Configuração). Só o cartão vai para a página da Asaas; o Pix segue no nosso site.
    const asaasCheckout = settings?.checkout_mode === "asaas" && body.paymentMethod === "credit_card";
    if (body.paymentMethod === "credit_card" && !asaasCheckout && !body.creditCard) {
      return jsonResponse({ error: "Dados do cartão ausentes." }, 400);
    }
    // The threshold comes ONLY from Admin > Configurações (no built-in default; see _shared/free-shipping.ts).
    const freeShippingThresholdCents = readFreeShippingThresholdCents(settings, "checkout-create");
    const freeShipping = qualifiesForFreeShipping(subtotalCents, freeShippingThresholdCents);
    const { data: meToken } = await admin.rpc("get_integration_secret", {
      p_integration_id: "melhor_envio",
    });
    const originZip = onlyDigits(settings?.shipping_origin_zip ?? "");
    const destinationZip = onlyDigits(body.shippingAddress.zip);

    let carrierShippingCents = 0;
    if (originZip.length === 8 && destinationZip.length === 8 && meToken) {
      // Same single-parcel packing as calculate-shipping, so the charged freight matches the quote.
      const parcel = packOrder(
        body.items.map((item) => {
          const variant = variants.find((v) => v.id === item.variantId)!;
          return {
            quantity: item.quantity,
            height_cm: variant.package_height_cm,
            width_cm: variant.package_width_cm,
            length_cm: variant.package_length_cm,
            weight_kg: variant.package_weight_kg,
          };
        }),
      );
      const meProducts = [
        {
          id: "pedido",
          width: parcel.width,
          height: parcel.height,
          length: parcel.length,
          weight: parcel.weight,
          insurance_value: subtotalCents / 100,
          quantity: 1,
        },
      ];
      const meResp = await fetch("https://melhorenvio.com.br/api/v2/me/shipment/calculate", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${meToken}`,
          "Content-Type": "application/json",
          Accept: "application/json",
          "User-Agent": "ALNA (noreply@alna.sale)",
        },
        body: JSON.stringify({
          from: { postal_code: originZip },
          to: { postal_code: destinationZip },
          products: meProducts,
          services: JT_EXPRESS_SERVICE_ID,
        }),
      });
      if (meResp.ok) {
        const parsed = await meResp.json();
        const options = Array.isArray(parsed) ? parsed : [parsed];
        const jt = (options as Array<Record<string, unknown>>).find(
          (o) => !o.error && String(o.id) === JT_EXPRESS_SERVICE_ID,
        );
        if (jt) carrierShippingCents = Math.round(Number(jt.price) * 100);
      }
    }
    if (carrierShippingCents === 0) {
      return jsonResponse(
        { error: "Não foi possível calcular o frete para esse CEP. Fale com a gente pelo WhatsApp." },
        422,
      );
    }
    // The customer never pays for shipping above the free-shipping threshold — only the actually
    // charged amount (0 when eligible) goes into the order and the Asaas charge.
    const shippingCostCents = freeShipping ? 0 : carrierShippingCents;

    // Taxas vigentes da conta (API Asaas). A chave fica no servidor (Vault), nunca vai ao navegador.
    const asaasKey = await admin
      .rpc("get_integration_secret", { p_integration_id: "payment_gateway" })
      .then((r) => r.data as string | null);
    if (!asaasKey) {
      return jsonResponse(
        { error: "Pagamento indisponível no momento (gateway não configurado)." },
        503,
      );
    }
    const rates = await getAccountRates(asaasKey);

    // Regra do dono (desconto da loja): o preço já traz R$ por unidade para cobrir a taxa (cobertura).
    // A loja devolve ao cliente a cobertura menos a taxa real da Asaas. Ou seja, o cliente paga o produto
    // + a taxa real, e a loja recebe só o produto. Sem juros no cartão; nunca cobra mais que a lista.
    const coverageCents = body.items.reduce((sum, item) => {
      const v = variants.find((x: { id: string }) => x.id === item.variantId);
      return sum + item.quantity * Number(v?.card_fee_fixed_cents ?? 100);
    }, 0);
    const listCents = subtotalCents - discountCents + shippingCostCents;
    const baseCents = listCents - coverageCents;
    const wantedCents =
      body.paymentMethod === "pix"
        ? baseCents + rates.pix.fixedCents
        : grossUpForCardFee(baseCents, installmentCount, rates);
    const totalCents = Math.max(0, Math.min(listCents, wantedCents));
    const storeDiscountCents = listCents - totalCents;

    // 3. Find or create a Supabase Auth account for this customer (by e-mail), so they can log in
    // at /conta to track orders. Never touches the password of an existing account.
    let customerUserId = await admin
      .rpc("get_customer_user_id", { p_email: body.customer.email })
      .then((r) => r.data as string | null);
    let newAccount: { email: string; password: string } | null = null;
    if (!customerUserId) {
      const tempPassword = randomPassword(12);
      const { data: created, error: createUserError } = await admin.auth.admin.createUser({
        email: body.customer.email,
        password: tempPassword,
        email_confirm: true,
        user_metadata: { name: body.customer.name },
      });
      if (createUserError || !created?.user) throw createUserError ?? new Error("Falha ao criar conta do cliente.");
      customerUserId = created.user.id;
      await admin.from("user_roles").insert({ user_id: customerUserId, role: "customer" });
      newAccount = { email: body.customer.email, password: tempPassword };
    }
    // A new purchase means renewed interest — re-subscribe them to cart-recovery/marketing e-mails
    // if they'd previously opted out (transactional e-mails about their own order never check this).
    await admin.from("email_suppressions").delete().eq("email", body.customer.email);

    // 3b. Resolve a referral code to its owner, if one was carried through from the cart. Ignored
    // for self-referrals — the reward is only ever generated when confirming the OTHER customer's
    // payment, in notify-payment-confirmed.
    let referrerUserId: string | null = null;
    if (body.referredByCode) {
      const { data: referral } = await admin
        .from("referral_codes")
        .select("user_id")
        .eq("code", body.referredByCode.trim().toUpperCase())
        .maybeSingle();
      if (referral && referral.user_id !== customerUserId) {
        referrerUserId = referral.user_id;
      }
    }

    // 4. Find or create the Asaas customer.
    const cpfCnpj = onlyDigits(body.customer.cpfCnpj);

    const asaasHeaders = {
      access_token: asaasKey,
      "Content-Type": "application/json",
      "User-Agent": "ALNA (noreply@alna.sale)",
    };

    const findResp = await fetch(`${ASAAS_API}/customers?cpfCnpj=${cpfCnpj}`, {
      headers: asaasHeaders,
    });
    if (!findResp.ok) {
      // 401/403 = our credential is the problem, not the customer's data. Tell the admin right away
      // (with Asaas's own error code, which says WHY) and show the customer a plain message instead
      // of "Asaas customers lookup 401".
      const asaasBody = await findResp.json().catch(() => null);
      const asaasCode = asaasBody?.errors?.[0]?.code ?? "sem código";
      if (findResp.status === 401 || findResp.status === 403) {
        await reportPaymentProblem(
          admin,
          "checkout_asaas",
          `Um cliente tentou pagar e a Asaas recusou nossa credencial (${findResp.status}, ${asaasCode}).`,
        );
        return jsonResponse(
          {
            error:
              "Pagamento indisponível no momento. Tente novamente em alguns minutos ou fale com a gente pelo WhatsApp.",
          },
          503,
        );
      }
      throw new Error(`Asaas customers lookup ${findResp.status} (${asaasCode})`);
    }
    const findJson = await findResp.json();
    let asaasCustomerId: string | undefined = findJson?.data?.[0]?.id;

    if (!asaasCustomerId) {
      // notificationDisabled: Asaas's own billing e-mails/SMS/WhatsApp to the customer are turned
      // off — we send our own branded transactional e-mails instead, so the customer never gets two.
      const createCustomerResp = await fetch(`${ASAAS_API}/customers`, {
        method: "POST",
        headers: asaasHeaders,
        body: JSON.stringify({
          name: body.customer.name,
          cpfCnpj,
          email: body.customer.email,
          mobilePhone: onlyDigits(body.customer.phone),
          postalCode: destinationZip,
          address: body.shippingAddress.street,
          addressNumber: body.shippingAddress.number,
          province: body.shippingAddress.neighborhood,
          notificationDisabled: true,
        }),
      });
      if (!createCustomerResp.ok) {
        const errText = await createCustomerResp.text();
        throw new Error(`Asaas create customer ${createCustomerResp.status}: ${errText.slice(0, 300)}`);
      }
      const created = await createCustomerResp.json();
      asaasCustomerId = created.id;
    } else {
      // Customer already existed in Asaas (possibly from before this flag existed) — make sure
      // their notifications are off too. Fire-and-forget: never blocks checkout on Asaas's response.
      fetch(`${ASAAS_API}/customers/${asaasCustomerId}`, {
        method: "PUT",
        headers: asaasHeaders,
        body: JSON.stringify({ notificationDisabled: true }),
      }).catch((error) => console.error("[checkout-create] falha ao desativar notificações Asaas", error));
    }

    // 5. Create the order (pending) before calling Asaas, so we always have a record even if the
    // charge fails.
    const { data: order, error: orderError } = await admin
      .from("orders")
      .insert({
        user_id: customerUserId,
        customer_name: body.customer.name,
        customer_email: body.customer.email,
        customer_phone: body.customer.phone,
        customer_document: cpfCnpj,
        subtotal_cents: subtotalCents,
        shipping_cost_cents: shippingCostCents,
        total_cents: totalCents,
        coupon_code: appliedCouponCode,
        discount_cents: discountCents,
        is_new_account: !!newAccount,
        referrer_user_id: referrerUserId,
        utm_campaign: body.utmCampaign?.trim() || null,
        payment_provider: "asaas",
        payment_method: body.paymentMethod,
        installment_count: installmentCount,
        asaas_customer_id: asaasCustomerId,
        shipping_address: body.shippingAddress,
        status: "pending",
      })
      .select("id")
      .single();
    if (orderError || !order) throw orderError ?? new Error("Falha ao criar o pedido.");
    orderId = order.id;

    // The shopper who saved this cart for reminders is now buying: from here the order flow (pending-order
    // reminders, payment e-mails) takes over, so no abandoned-cart reminder should go out for this e-mail.
    const { error: cartError } = await admin
      .from("abandoned_carts")
      .update({ recovered_at: new Date().toISOString(), recovered_order_id: order.id })
      .eq("email", String(body.customer.email).trim().toLowerCase())
      .is("recovered_at", null);
    if (cartError) console.error("[checkout-create] falha ao encerrar carrinho salvo", cartError);

    const { data: insertedItems, error: itemsError } = await admin
      .from("order_items")
      .insert(orderItemsPayload.map((item) => ({ ...item, order_id: orderId })))
      .select("id, product_variant_id");
    if (itemsError) throw itemsError;

    // Pricing snapshot for the finance report (sales-report / FinMarket HUB). Saved in admin-only tables, and
    // NEVER allowed to delay or break the order: it runs in the background and any error is only logged.
    const snapshotJob = savePricingSnapshot(admin, {
      orderId,
      items: insertedItems ?? [],
      variants,
      paymentMethod: body.paymentMethod,
      installmentCount,
      rates,
      coverageCents,
      storeDiscountCents,
    }).catch((error) => console.error("[checkout-create] falha ao salvar snapshot de preços", error));
    const edgeRuntime = (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } }).EdgeRuntime;
    edgeRuntime?.waitUntil?.(snapshotJob);

    const remoteIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("cf-connecting-ip") ||
      "0.0.0.0";

    // 6. Create the charge on Asaas.
    const basePaymentPayload = {
      customer: asaasCustomerId,
      value: totalCents / 100,
      dueDate: todayISODate(),
      description: `Pedido ALNA #${orderId.slice(0, 8)}`,
      externalReference: orderId,
    };

    let paymentResult: Record<string, unknown>;
    let pixQrCode: { encodedImage: string; payload: string; expirationDate: string } | null = null;
    let invoiceUrl: string | null = null;

    if (body.paymentMethod === "pix") {
      const payResp = await fetch(`${ASAAS_API}/payments`, {
        method: "POST",
        headers: asaasHeaders,
        body: JSON.stringify({ ...basePaymentPayload, billingType: "PIX" }),
      });
      if (!payResp.ok) {
        const errText = await payResp.text();
        throw new Error(`Asaas create Pix payment ${payResp.status}: ${errText.slice(0, 300)}`);
      }
      paymentResult = await payResp.json();

      const qrResp = await fetch(`${ASAAS_API}/payments/${paymentResult.id}/pixQrCode`, {
        headers: asaasHeaders,
      });
      if (qrResp.ok) pixQrCode = await qrResp.json();
    } else if (asaasCheckout) {
      // Checkout da Asaas: a cobrança é criada sem dados de cartão e o cliente digita o cartão na página
      // da Asaas (invoiceUrl). Parcelas = as que o cliente escolheu nas nossas telas, com o total calculado
      // pela taxa da faixa de parcelas (vinda da API). A confirmação vem do webhook, não da volta do cliente.
      const installmentValueCents = Math.round(totalCents / installmentCount);
      const payResp = await fetch(`${ASAAS_API}/payments`, {
        method: "POST",
        headers: asaasHeaders,
        body: JSON.stringify({
          ...basePaymentPayload,
          billingType: "CREDIT_CARD",
          installmentCount: installmentCount > 1 ? installmentCount : undefined,
          installmentValue: installmentCount > 1 ? installmentValueCents / 100 : undefined,
        }),
      });
      const payJson = await payResp.json();
      if (!payResp.ok) {
        await admin.from("orders").update({ status: "cancelled", payment_status: "DECLINED" }).eq("id", orderId);
        const message = payJson?.errors?.[0]?.description ?? "Não foi possível abrir o pagamento com cartão.";
        return jsonResponse({ error: message }, 400);
      }
      paymentResult = payJson;
      invoiceUrl = (payJson.invoiceUrl as string | undefined) ?? null;
      if (!invoiceUrl) throw new Error("Asaas não devolveu o link de pagamento do cartão.");
    } else {
      const installmentValueCents = Math.round(totalCents / installmentCount);
      const cc = body.creditCard!;
      const payResp = await fetch(`${ASAAS_API}/payments`, {
        method: "POST",
        headers: asaasHeaders,
        body: JSON.stringify({
          ...basePaymentPayload,
          billingType: "CREDIT_CARD",
          installmentCount: installmentCount > 1 ? installmentCount : undefined,
          installmentValue: installmentCount > 1 ? installmentValueCents / 100 : undefined,
          remoteIp,
          creditCard: {
            holderName: cc.holderName,
            number: onlyDigits(cc.number),
            expiryMonth: cc.expiryMonth,
            expiryYear: cc.expiryYear,
            ccv: cc.ccv,
          },
          creditCardHolderInfo: {
            name: body.customer.name,
            email: body.customer.email,
            cpfCnpj,
            postalCode: destinationZip,
            addressNumber: body.shippingAddress.number,
            phone: onlyDigits(body.customer.phone),
          },
        }),
      });

      const payJson = await payResp.json();
      if (!payResp.ok) {
        await admin
          .from("orders")
          .update({ status: "cancelled", payment_status: "DECLINED" })
          .eq("id", orderId);
        const message =
          payJson?.errors?.[0]?.description ?? "Pagamento recusado. Verifique os dados do cartão.";
        return jsonResponse({ error: message }, 400);
      }
      paymentResult = payJson;
    }

    // 7. Record the payment result on the order.
    const isPaidNow = paymentResult.status === "CONFIRMED" || paymentResult.status === "RECEIVED";
    await admin
      .from("orders")
      .update({
        payment_id: paymentResult.id as string,
        payment_status: paymentResult.status as string,
        status: isPaidNow ? "paid" : "pending",
        // Checkout da Asaas: link da fatura, para o cliente tentar outro cartão pela página do pedido.
        invoice_url: invoiceUrl ?? undefined,
      })
      .eq("id", orderId);

    // 8. E-mail the customer their order. This is informational only — login credentials (for new
    // accounts) and the payment-confirmed message are sent by notifyPaymentConfirmed instead, only
    // once the payment has actually gone through, so an abandoned Pix never leaks account access.
    // Never blocks or fails the checkout — sendEmail swallows its own errors, and a missing/broken
    // template just skips the send.
    const resendKey = await admin
      .rpc("get_integration_secret", { p_integration_id: "resend" })
      .then((r) => r.data as string | null);
    const pixAviso =
      body.paymentMethod === "pix"
        ? "<p>Finalize o pagamento escaneando o QR Code ou usando o código copia-e-cola que apareceu na tela.</p>"
        : "";
    const rendered = await renderEmailTemplate(admin, "order_received", {
      nome: body.customer.name,
      pedido_curto: orderId.slice(0, 8),
      total: formatBRL(totalCents),
      link_pedido: `${SITE_URL}/pedido/${orderId}`,
      pix_aviso: pixAviso,
    });
    if (rendered) {
      await sendEmail(resendKey, { to: body.customer.email, subject: rendered.subject, html: rendered.html, template: rendered.templateId });
    }

    // Cards are approved synchronously, right here — by the time Asaas's own webhook arrives the
    // order is already "paid", so its own guard (only e-mail when the PREVIOUS status wasn't paid)
    // would otherwise skip the confirmation e-mail entirely for every card order. Sending it from
    // here instead covers that case; Pix confirmations (immediate or recovered later) are still
    // handled by asaas-webhook, which is the only place that ever observes those.
    if (isPaidNow) {
      await notifyPaymentConfirmed(admin, {
        id: orderId,
        user_id: customerUserId,
        customer_name: body.customer.name,
        customer_email: body.customer.email,
        total_cents: totalCents,
        is_new_account: !!newAccount,
        referrer_user_id: referrerUserId,
      });
    }

    return jsonResponse({
      orderId,
      paymentMethod: body.paymentMethod,
      status: paymentResult.status,
      pix: pixQrCode,
      invoiceUrl,
    });
  } catch (error) {
    console.error("[checkout-create]", error);
    if (orderId) {
      await admin.from("orders").update({ status: "cancelled" }).eq("id", orderId);
    }
    const message = error instanceof Error ? error.message : "Erro ao processar o pedido.";
    return jsonResponse({ error: message }, 500);
  }
});
