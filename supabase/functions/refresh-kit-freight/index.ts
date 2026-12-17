// Atualização diária do frete dos kits (cron 06:15 de Brasília). Para cada kit com estado escolhido na
// Admin > Precificação kit, cota no Melhor Envio o pacote do kit inteiro (unidades lado a lado, com as
// medidas da base — mesma regra do carrinho) até o CEP de referência do estado. O frete grava em
// kit_freight_cents e o banco recalcula o preço: (valor da unidade × unidades + frete) × (1 − desconto).
// Origem do frete: Admin > Configurações > Envio/Frete. Token do Melhor Envio no Supabase Vault.
import { createClient } from "jsr:@supabase/supabase-js@2";

import { packKitAwareOrder, type PackableVariant } from "../_shared/kit-pack.ts";
import { UF_REFERENCIA } from "../_shared/uf-referencia.ts";

const JT_EXPRESS_SERVICE_ID = "33";
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function onlyDigits(value: string | null | undefined) {
  return (value ?? "").replace(/\D/g, "");
}

type KitRow = PackableVariant & {
  id: string;
  sku: string | null;
  kit_state_uf: string;
  kit_freight_cents: number | null;
  price_cents: number;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");
  const summary = { kits: 0, updated: 0, unchanged: 0, failed: 0, errors: [] as string[], alerts: 0 };
  // Variações acima do range (%) entram no aviso do Discord. Só avisa: o preço é ajustado do mesmo jeito.
  const alertas: string[] = [];

  try {
    const { data: settings } = await admin
      .from("site_settings")
      .select("shipping_origin_zip, shipping_alert_range_pct")
      .eq("id", "default")
      .maybeSingle();
    const originZip = onlyDigits(settings?.shipping_origin_zip);
    const rangePct = Number(settings?.shipping_alert_range_pct ?? 10);
    if (originZip.length !== 8) {
      return jsonResponse({ error: "Endereço de origem do frete não configurado." }, 503);
    }
    const token = await admin
      .rpc("get_integration_secret", { p_integration_id: "melhor_envio" })
      .then((r) => r.data as string | null);
    if (!token) return jsonResponse({ error: "Melhor Envio não configurado." }, 503);

    const { data: kits, error } = await admin
      .from("product_variants")
      .select(
        "id, sku, kit_of_variant_id, kit_units, kit_state_uf, kit_freight_cents, price_cents, package_height_cm, package_width_cm, package_length_cm, package_weight_kg",
      )
      .not("kit_of_variant_id", "is", null)
      .not("kit_state_uf", "is", null);
    if (error) throw error;

    for (const kit of (kits ?? []) as KitRow[]) {
      summary.kits++;
      const destino = UF_REFERENCIA.find((u) => u.uf === kit.kit_state_uf);
      if (!destino) {
        summary.failed++;
        summary.errors.push(`${kit.sku ?? kit.id}: estado ${kit.kit_state_uf} inválido`);
        continue;
      }
      try {
        const parcel = await packKitAwareOrder(admin, [{ variant: kit, quantity: 1 }]);
        const resp = await fetch("https://melhorenvio.com.br/api/v2/me/shipment/calculate", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            Accept: "application/json",
            "User-Agent": "ALNA (noreply@alna.sale)",
          },
          body: JSON.stringify({
            from: { postal_code: originZip },
            to: { postal_code: destino.cep },
            products: [
              {
                id: "kit",
                width: parcel.width,
                height: parcel.height,
                length: parcel.length,
                weight: parcel.weight,
                insurance_value: kit.price_cents / 100,
                quantity: 1,
              },
            ],
            services: JT_EXPRESS_SERVICE_ID,
          }),
        });
        if (!resp.ok) throw new Error(`Melhor Envio ${resp.status}`);
        const parsed = await resp.json();
        const options = Array.isArray(parsed) ? parsed : [parsed];
        const jt = (options as Array<Record<string, unknown>>).find(
          (o) => !o.error && String(o.id) === JT_EXPRESS_SERVICE_ID,
        );
        if (!jt) throw new Error("sem cotação J&T para esse estado");
        const freightCents = Math.round(Number(jt.price) * 100);

        const now = new Date().toISOString();
        if (freightCents === kit.kit_freight_cents) {
          await admin.from("product_variants").update({ kit_freight_checked_at: now }).eq("id", kit.id);
          summary.unchanged++;
          continue;
        }

        // Variação em relação à cotação anterior (só compara se já havia cotação guardada).
        if (kit.kit_freight_cents && kit.kit_freight_cents > 0) {
          const variacao = ((freightCents - kit.kit_freight_cents) / kit.kit_freight_cents) * 100;
          if (Math.abs(variacao) >= rangePct) {
            alertas.push(
              `• ${kit.sku ?? "kit"} (${kit.kit_units} un., ${kit.kit_state_uf}): frete ${(kit.kit_freight_cents / 100).toFixed(2).replace(".", ",")} → ${(freightCents / 100).toFixed(2).replace(".", ",")} (${variacao > 0 ? "+" : ""}${variacao.toFixed(1).replace(".", ",")}%)`,
            );
          }
        }

        const priceBefore = kit.price_cents;
        const { error: updError } = await admin
          .from("product_variants")
          .update({ kit_freight_cents: freightCents, kit_freight_checked_at: now })
          .eq("id", kit.id);
        if (updError) throw updError;

        const { data: after } = await admin
          .from("product_variants")
          .select("price_cents")
          .eq("id", kit.id)
          .maybeSingle();
        await admin.from("price_history").insert({
          variant_id: kit.id,
          sku: kit.sku,
          origin: "frete_kit_diario",
          params: {
            uf: kit.kit_state_uf,
            freight_before_cents: kit.kit_freight_cents,
            freight_after_cents: freightCents,
          },
          price_before_cents: priceBefore,
          price_after_cents: after?.price_cents ?? null,
          applied: true,
        });
        summary.updated++;
      } catch (err) {
        summary.failed++;
        summary.errors.push(`${kit.sku ?? kit.id}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    summary.alerts = alertas.length;
    if (alertas.length > 0) {
      await avisarDiscord(admin, rangePct, alertas);
    }

    console.log("[refresh-kit-freight]", JSON.stringify(summary));
    return jsonResponse(summary);
  } catch (err) {
    console.error("[refresh-kit-freight]", err);
    return jsonResponse({ error: err instanceof Error ? err.message : "Erro ao atualizar o frete dos kits." }, 500);
  }
});

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

// Aviso no Discord (webhook guardado no Supabase Vault, id "discord_kit_frete"). Sem webhook, só registra no log.
// deno-lint-ignore no-explicit-any
async function avisarDiscord(admin: any, rangePct: number, linhas: string[]) {
  const { data: webhook } = await admin.rpc("get_integration_secret", { p_integration_id: "discord_kit_frete" });
  if (!webhook) {
    console.warn("[refresh-kit-freight] Discord não configurado; alertas:", linhas.length);
    return;
  }
  const cabecalho = `Frete dos kits variou mais de ${rangePct.toString().replace(".", ",")}% (preço ajustado automaticamente):`;
  let texto = cabecalho;
  const exibidas = linhas.slice(0, 25);
  for (const l of exibidas) texto += "\n" + l;
  if (linhas.length > exibidas.length) texto += `\n… e mais ${linhas.length - exibidas.length}`;
  const resp = await fetch(webhook as string, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content: texto.slice(0, 1900) }),
  });
  if (!resp.ok) console.error("[refresh-kit-freight] Discord respondeu", resp.status);
}
