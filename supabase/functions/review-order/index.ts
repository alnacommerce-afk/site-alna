// Public: the customer's review page (/avaliar/:orderId). GET lists the products of a DELIVERED order and which
// ones were already reviewed; POST saves the reviews. Reviews are saved as NOT approved (approved = false) and
// only show on the product page after the owner approves them.
import { createClient } from "jsr:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_COMMENT = 500;
const MAX_NAME = 40;

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

type Reviewable = { productId: string; title: string };

// Products of the order, one entry per product (a product with two sizes is still one review).
// deno-lint-ignore no-explicit-any
async function loadOrderProducts(admin: any, orderId: string): Promise<Reviewable[]> {
  const { data: items } = await admin
    .from("order_items")
    .select("product_variant_id, product_title")
    .eq("order_id", orderId);
  const variantIds = (items ?? []).map((i: { product_variant_id: string | null }) => i.product_variant_id).filter(Boolean);
  if (variantIds.length === 0) return [];
  const { data: variants } = await admin.from("product_variants").select("id, product_id").in("id", variantIds);
  const productByVariant = new Map<string, string>();
  for (const v of variants ?? []) productByVariant.set(v.id as string, v.product_id as string);
  const seen = new Map<string, Reviewable>();
  for (const item of items ?? []) {
    const productId = productByVariant.get(item.product_variant_id as string);
    if (productId && !seen.has(productId)) {
      seen.set(productId, { productId, title: (item.product_title as string) ?? "Produto" });
    }
  }
  return [...seen.values()];
}

// deno-lint-ignore no-explicit-any
async function loadDeliveredOrder(admin: any, orderId: string) {
  const { data: order } = await admin
    .from("orders")
    .select("id, customer_name, delivered_at, status")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) return { error: jsonResponse({ error: "Pedido não encontrado." }, 404) };
  if (!order.delivered_at) {
    return { error: jsonResponse({ error: "Este pedido ainda não foi entregue. Avalie depois que ele chegar." }, 409) };
  }
  return { order };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");

  try {
    if (req.method === "GET") {
      const orderId = new URL(req.url).searchParams.get("orderId") ?? "";
      if (!UUID.test(orderId)) return jsonResponse({ error: "Pedido inválido." }, 400);
      const loaded = await loadDeliveredOrder(admin, orderId);
      if ("error" in loaded) return loaded.error;

      const products = await loadOrderProducts(admin, orderId);
      const { data: existing } = await admin
        .from("product_reviews")
        .select("product_id")
        .eq("order_id", orderId);
      const reviewed = new Set((existing ?? []).map((r: { product_id: string }) => r.product_id));
      const firstName = String(loaded.order.customer_name ?? "").trim().split(/\s+/)[0] ?? "";
      return jsonResponse({
        customerName: firstName || null,
        products,
        reviewedProductIds: [...reviewed],
      });
    }

    if (req.method === "POST") {
      const body = (await req.json()) as {
        orderId?: string;
        reviews?: { productId?: string; rating?: number; comment?: string; authorName?: string }[];
      };
      const orderId = body.orderId ?? "";
      if (!UUID.test(orderId)) return jsonResponse({ error: "Pedido inválido." }, 400);
      const loaded = await loadDeliveredOrder(admin, orderId);
      if ("error" in loaded) return loaded.error;

      const allowed = new Set((await loadOrderProducts(admin, orderId)).map((p) => p.productId));
      const { data: existing } = await admin.from("product_reviews").select("product_id").eq("order_id", orderId);
      const alreadyReviewed = new Set((existing ?? []).map((r: { product_id: string }) => r.product_id));
      const firstName = String(loaded.order.customer_name ?? "").trim().split(/\s+/)[0] ?? "Cliente";

      const rows: Record<string, unknown>[] = [];
      for (const review of body.reviews ?? []) {
        const productId = review.productId ?? "";
        const rating = Number(review.rating);
        if (!allowed.has(productId)) return jsonResponse({ error: "Um dos produtos não faz parte deste pedido." }, 400);
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
          return jsonResponse({ error: "A nota vai de 1 a 5 estrelas." }, 400);
        }
        if (alreadyReviewed.has(productId)) continue; // one review per product per order
        const comment = (review.comment ?? "").trim().slice(0, MAX_COMMENT);
        const author = (review.authorName ?? "").trim().slice(0, MAX_NAME) || firstName || "Cliente";
        rows.push({
          product_id: productId,
          order_id: orderId,
          author_name: author,
          rating,
          comment: comment || null,
          approved: false,
        });
        alreadyReviewed.add(productId);
      }

      if (rows.length) {
        const { error } = await admin.from("product_reviews").insert(rows);
        if (error) throw error;
      }
      return jsonResponse({ ok: true, saved: rows.length });
    }

    return jsonResponse({ error: "Método não suportado." }, 405);
  } catch (error) {
    console.error("[review-order]", error);
    return jsonResponse({ error: "Não foi possível registrar sua avaliação agora." }, 500);
  }
});
