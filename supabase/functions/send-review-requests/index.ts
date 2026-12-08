// Public, only ever called by pg_cron (hourly, once the owner turns it on). Sends the "how was your purchase"
// e-mail to customers whose order was DELIVERED (confirmed by Melhor Envio via sync-delivery-status) and who
// have not received it yet. `?dryRun=1` only counts, sends nothing.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { sendEmail } from "../_shared/send-email.ts";
import { renderEmailTemplate } from "../_shared/render-template.ts";

const SITE_URL = "https://store.alna.sale";
const BATCH = 100;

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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  // Só o agendador (que envia a chave de serviço) pode disparar. Sem isso, qualquer pessoa com a URL enviaria e-mails.
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!serviceKey || req.headers.get("authorization") !== `Bearer ${serviceKey}`) {
    return jsonResponse({ error: "Não autorizado." }, 401);
  }

  const admin = createClient(Deno.env.get("SUPABASE_URL") ?? "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "");
  const dryRun = new URL(req.url).searchParams.get("dryRun") === "1";

  try {
    const { data: due, error } = await admin
      .from("orders")
      .select("id, customer_name, customer_email")
      .not("delivered_at", "is", null)
      .is("review_request_sent_at", null)
      .not("customer_email", "is", null)
      .order("delivered_at", { ascending: true })
      .limit(BATCH);
    if (error) throw error;

    const emails = (due ?? []).map((o) => String(o.customer_email).trim().toLowerCase());
    // Quem pediu para não receber e-mails da loja fica de fora.
    const { data: suppressed } = emails.length
      ? await admin.from("email_suppressions").select("email").in("email", emails)
      : { data: [] as { email: string }[] };
    const blocked = new Set((suppressed ?? []).map((s) => String(s.email).toLowerCase()));
    const targets = (due ?? []).filter((o) => !blocked.has(String(o.customer_email).trim().toLowerCase()));

    if (dryRun) return jsonResponse({ ok: true, dryRun: true, wouldSend: targets.length });

    const resendKey = await admin
      .rpc("get_integration_secret", { p_integration_id: "resend" })
      .then((r) => r.data as string | null);

    let sent = 0;
    for (const order of targets) {
      const firstName = String(order.customer_name ?? "").trim().split(/\s+/)[0] || "cliente";
      const rendered = await renderEmailTemplate(admin, "review_request", {
        nome: firstName,
        pedido_curto: order.id.slice(0, 8),
        link_avaliar: `${SITE_URL}/conta/avaliacoes`,
      });
      if (!rendered) continue; // modelo ausente: não marca, tenta de novo depois
      const result = await sendEmail(resendKey, {
        to: order.customer_email as string,
        subject: rendered.subject,
        html: rendered.html,
        template: rendered.templateId,
      });
      if (result.status !== "sent") continue; // tenta de novo na próxima rodada
      await admin.from("orders").update({ review_request_sent_at: new Date().toISOString() }).eq("id", order.id);
      sent++;
    }

    return jsonResponse({ ok: true, sent });
  } catch (error) {
    console.error("[send-review-requests]", error);
    return jsonResponse({ error: "Erro ao enviar pedidos de avaliação." }, 500);
  }
});
