// Sincronização de custos com a FinMarket HUB. Fórmula única: supabase/functions/_shared/price-formula.ts
// (a mesma usada pela tela Admin > Precificação). Chamada pelo cron diário (06:00 Brasília) e pelo botão
// "Sincronizar custos". Regras:
// - Idempotente: mesmo custo e mesmos parâmetros → mesmo preço; sem mudança, nada é gravado.
// - Uma sincronização por vez (trava no banco).
// - Enquanto price_settings.auto_apply_prices = false, nenhum preço da loja muda: as diferenças viram
//   propostas (fila de aprovação do dono). Com o interruptor ligado, mudanças até 5% são aplicadas e
//   variações maiores viram proposta.
// - Toda gravação de preço gera linha em price_history (custo, parâmetros, antes/depois, origem, horário).
// - Alertas (price_alerts): validação falhou, soma ≥ 100%, custo inválido, preço zero com estoque.
// - Body { "simulate": true } apenas calcula e devolve o impacto por variação; não grava nada.
import { createClient } from "jsr:@supabase/supabase-js@2";
import {
  calculatePriceByMargin,
  SYNC_APPROVAL_THRESHOLD_PCT,
  type PriceParams,
} from "../_shared/price-formula.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

type RemoteSku = {
  sku?: string;
  cost_cents?: number | null;
  extra_cost_cents?: number | null;
  freight_cost_cents?: number | null;
};

type VariantRow = PriceParams & {
  id: string;
  sku: string | null;
  name: string | null;
  price_cents: number;
  compare_at_price_cents: number | null;
  stock_quantity: number;
  card_fee_fixed_cents: number | null;
};

const isCents = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0;
const num = (v: unknown) => (v == null ? 0 : Number(v));

async function raiseAlert(admin: ReturnType<typeof createClient>, kind: string, variantId: string, message: string) {
  // Um alerta aberto por variação e tipo: não repete a cada sincronização.
  const { data: open } = await admin
    .from("price_alerts")
    .select("id")
    .eq("kind", kind)
    .eq("variant_id", variantId)
    .eq("resolved", false)
    .limit(1);
  if (open && open.length > 0) return;
  await admin.from("price_alerts").insert({ kind, variant_id: variantId, message });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const admin = createClient(supabaseUrl, serviceRoleKey);
  const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
  const simulate = body?.simulate === true;

  const { data: acquired, error: lockError } = await admin.rpc("try_acquire_price_sync_lock");
  if (lockError) return jsonResponse({ error: lockError.message }, 500);
  if (!acquired) {
    return jsonResponse({ error: "Já existe uma sincronização em andamento." }, 409);
  }

  try {
    const { data: connection } = await admin
      .from("integration_connections")
      .select("public_config")
      .eq("id", "finmarket_hub_skus")
      .maybeSingle();
    const baseUrl = (connection?.public_config as { base_url?: string } | null)?.base_url
      ?.trim()
      .replace(/\/+$/, "");
    const apiKey = await admin
      .rpc("get_integration_secret", { p_integration_id: "finmarket_hub_skus" })
      .then((r) => r.data as string | null);
    if (!baseUrl || !apiKey) {
      return jsonResponse({ error: "FinMarket HUB não configurado (endereço ou chave ausente)." }, 503);
    }
    if (!baseUrl.startsWith("https://")) {
      return jsonResponse({ error: "O endereço do FinMarket HUB precisa começar com https://." }, 503);
    }

    // Leitura completa e ordenada por SKU (a FinMarket pagina por offset).
    const PAGE_SIZE = 500;
    const remote: RemoteSku[] = [];
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const resp = await fetch(
        `${baseUrl}/api/public/v1/skus?limit=${PAGE_SIZE}&offset=${offset}`,
        { headers: { "x-api-key": apiKey, Accept: "application/json" } },
      );
      if (!resp.ok) {
        const errText = await resp.text();
        throw new Error(`FinMarket HUB skus ${resp.status}: ${errText.slice(0, 300)}`);
      }
      const page = (await resp.json()) as { data?: RemoteSku[] };
      const rows = page.data ?? [];
      remote.push(...rows);
      if (rows.length < PAGE_SIZE) break;
    }

    const { data: settings } = await admin
      .from("price_settings")
      .select("auto_apply_prices")
      .eq("id", "default")
      .maybeSingle();
    const autoApply = settings?.auto_apply_prices === true;

    const { data: variants, error: variantsError } = await admin
      .from("product_variants")
      .select(
        "id, sku, name, price_cents, compare_at_price_cents, stock_quantity, card_fee_fixed_cents, tax_rate_pct, margin_pct, coupon_avg_pct, shipping_cost_pct, margem_promo_pct, discount_pct",
      )
      .not("sku", "is", null);
    if (variantsError) throw variantsError;
    const variantsBySku = new Map<string, VariantRow[]>();
    for (const v of (variants ?? []) as unknown as Array<Record<string, unknown>>) {
      const row: VariantRow = {
        id: String(v.id),
        sku: (v.sku as string) ?? null,
        name: (v.name as string) ?? null,
        price_cents: Number(v.price_cents ?? 0),
        compare_at_price_cents: v.compare_at_price_cents == null ? null : Number(v.compare_at_price_cents),
        stock_quantity: Number(v.stock_quantity ?? 0),
        card_fee_fixed_cents: v.card_fee_fixed_cents == null ? 0 : Number(v.card_fee_fixed_cents),
        taxPct: num(v.tax_rate_pct),
        marginPct: num(v.margin_pct),
        couponPct: num(v.coupon_avg_pct),
        shippingPct: num(v.shipping_cost_pct),
        promoPct: num(v.margem_promo_pct),
        discountPct: num(v.discount_pct),
      };
      if (!row.sku) continue;
      variantsBySku.set(row.sku, [...(variantsBySku.get(row.sku) ?? []), row]);
    }

    const now = new Date().toISOString();
    const report = {
      simulate,
      auto_apply: autoApply,
      remote_total: remote.length,
      unchanged: 0,
      applied: 0,
      proposed: 0,
      blocked: 0,
      skipped_invalid: 0,
      unmatched_skus: 0,
      changes: [] as Array<Record<string, unknown>>,
    };

    for (const item of remote) {
      if (!item.sku || !isCents(item.cost_cents)) {
        report.skipped_invalid++;
        continue;
      }
      const matches = variantsBySku.get(item.sku);
      if (!matches || matches.length === 0) {
        report.unmatched_skus++;
        continue;
      }
      const costCents = item.cost_cents;
      const extraCents = isCents(item.extra_cost_cents) ? item.extra_cost_cents : 0;
      const freightCents = isCents(item.freight_cost_cents) ? item.freight_cost_cents : 0;
      const custoApiCents = costCents + extraCents + freightCents;

      for (const variant of matches) {
        const result = calculatePriceByMargin({
          costCents: custoApiCents,
          cardFixedCents: variant.card_fee_fixed_cents ?? 0,
          taxPct: variant.taxPct,
          marginPct: variant.marginPct,
          couponPct: variant.couponPct,
          shippingPct: variant.shippingPct,
          promoPct: variant.promoPct,
          discountPct: variant.discountPct,
        });
        const params = {
          tax_pct: variant.taxPct,
          margin_pct: variant.marginPct,
          coupon_pct: variant.couponPct,
          shipping_pct: variant.shippingPct,
          promo_pct: variant.promoPct,
          discount_pct: variant.discountPct,
          card_fixed_cents: variant.card_fee_fixed_cents ?? 0,
        };
        const costs = {
          cost_cents: costCents,
          extra_cost_cents: extraCents,
          freight_cost_cents: freightCents,
        };

        if (!result.ok) {
          report.blocked++;
          if (!simulate) {
            await raiseAlert(admin, "calculo_bloqueado", variant.id, `${variant.sku}: ${result.reason}. Preço mantido.`);
          }
          continue;
        }

        const newPrice = result.priceCents;
        const newCompare = result.compareAtCents;
        if (newPrice === variant.price_cents && newCompare === variant.compare_at_price_cents) {
          report.unchanged++;
          if (!simulate) {
            // Preço já é o calculado: propostas pendentes antigas deixam de valer.
            await admin
              .from("price_proposals")
              .update({ status: "superseded", decided_at: now })
              .eq("variant_id", variant.id)
              .eq("status", "pending");
            await admin
              .from("product_variants")
              .update({ ...costs, cost_synced_at: now })
              .eq("id", variant.id);
          }
          continue;
        }

        if (newPrice <= 0 && variant.stock_quantity > 0) {
          report.blocked++;
          if (!simulate) {
            await raiseAlert(admin, "preco_zero_com_estoque", variant.id, `${variant.sku}: preço zero com estoque. Não gravado.`);
          }
          continue;
        }

        const deltaPct =
          variant.price_cents > 0
            ? ((newPrice - variant.price_cents) / variant.price_cents) * 100
            : 100;
        const change = {
          sku: variant.sku,
          name: variant.name,
          price_before: variant.price_cents,
          price_after: newPrice,
          compare_before: variant.compare_at_price_cents,
          compare_after: newCompare,
          delta_pct: Number(deltaPct.toFixed(2)),
        };
        report.changes.push(change);

        const mustPropose = !autoApply || Math.abs(deltaPct) > SYNC_APPROVAL_THRESHOLD_PCT;
        if (simulate) {
          if (mustPropose) report.proposed++;
          else report.applied++;
          continue;
        }

        if (mustPropose) {
          // Uma proposta pendente por variação: a nova substitui a anterior.
          await admin
            .from("price_proposals")
            .update({ status: "superseded", decided_at: now })
            .eq("variant_id", variant.id)
            .eq("status", "pending");
          await admin.from("price_proposals").insert({
            variant_id: variant.id,
            current_price_cents: variant.price_cents,
            proposed_price_cents: newPrice,
            proposed_compare_cents: newCompare,
            delta_pct: Number(deltaPct.toFixed(2)),
            reason: !autoApply ? "aprovação inicial da fórmula" : "variação acima de 5%",
            params: { ...params, ...costs },
          });
          await admin.from("product_variants").update({ ...costs, cost_synced_at: now }).eq("id", variant.id);
          report.proposed++;
          continue;
        }

        const { error } = await admin
          .from("product_variants")
          .update({
            ...costs,
            cost_synced_at: now,
            price_cents: newPrice,
            compare_at_price_cents: newCompare,
          })
          .eq("id", variant.id);
        if (error) throw error;
        await admin.from("price_history").insert({
          variant_id: variant.id,
          sku: variant.sku,
          origin: body?.origin === "manual" ? "sync_manual" : "sync_auto",
          ...costs,
          params,
          price_before_cents: variant.price_cents,
          price_after_cents: newPrice,
          compare_before_cents: variant.compare_at_price_cents,
          compare_after_cents: newCompare,
          applied: true,
        });
        report.applied++;
      }
    }

    console.log("[sync-skus]", JSON.stringify({ ...report, changes: report.changes.length }));
    return jsonResponse(report);
  } catch (error) {
    console.error("[sync-skus]", error);
    const message = error instanceof Error ? error.message : "Erro ao sincronizar SKUs.";
    return jsonResponse({ error: message }, 500);
  } finally {
    await admin.rpc("release_price_sync_lock");
  }
});
