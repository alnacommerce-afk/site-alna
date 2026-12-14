// Pública (verify_jwt: false): recebe o pedido de orçamento da página /orcamento.
// Ordem: valida tudo no servidor → grava em `orcamentos` (status "novo") → envia o e-mail para o
// e-mail da loja com Reply-To do cliente → registra o resultado do e-mail. Se o e-mail falhar, o
// pedido continua salvo e o erro fica em email_status/email_error (nunca perder o lead).
// Proteções: campo "website" escondido (honeypot), limite de 5 envios por IP por hora e de 3 por
// e-mail por dia. O IP é guardado só como hash SHA-256.
import { createClient } from "jsr:@supabase/supabase-js@2";
import { sendEmail } from "../_shared/send-email.ts";
import { wrapBranded } from "../_shared/render-template.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const UFS = new Set([
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA", "PB",
  "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
]);
const MAX_ITENS = 50;
const MAX_QTD = 9999;
const LIMITE_IP_HORA = 5;
const LIMITE_EMAIL_DIA = 3;

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

// Exibição para leitura (o banco guarda o valor como veio, só dígitos).
// CEP: XXXXX-XXX. Telefone: (XX) 9XXXX-XXXX (11 dígitos) ou (XX) XXXX-XXXX (10 dígitos).
function formatarCep(value: string): string {
  const d = value.replace(/\D/g, "");
  return d.length === 8 ? `${d.slice(0, 5)}-${d.slice(5)}` : value;
}

function formatarTelefone(value: string): string {
  const d = value.replace(/\D/g, "");
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return value;
}

function onlyDigits(value: unknown): string {
  return typeof value === "string" ? value.replace(/\D/g, "") : "";
}

async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

type Body = Record<string, unknown>;

type Validado = {
  nome: string;
  telefone: string;
  email: string;
  cidade: string;
  uf: string;
  cep: string;
  observacoes: string | null;
  itens: { product_id: string; quantidade: number }[];
};

function validar(body: Body): { ok: true; data: Validado } | { ok: false; erro: string } {
  const str = (k: string) => (typeof body[k] === "string" ? (body[k] as string).trim() : "");

  const nome = str("nome");
  if (nome.length < 3 || nome.length > 120) return { ok: false, erro: "Informe o nome completo." };

  const telefone = onlyDigits(body.telefone);
  if (!/^[1-9][1-9]\d{8,9}$/.test(telefone)) return { ok: false, erro: "Telefone com DDD inválido." };

  const email = str("email").toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { ok: false, erro: "E-mail inválido." };
  }

  const cidade = str("cidade");
  if (cidade.length < 2 || cidade.length > 80) return { ok: false, erro: "Informe a cidade." };

  const uf = str("uf").toUpperCase();
  if (!UFS.has(uf)) return { ok: false, erro: "Escolha a UF." };

  const cep = onlyDigits(body.cep);
  if (cep.length !== 8) return { ok: false, erro: "CEP inválido." };

  const obs = str("observacoes");
  if (obs.length > 1000) return { ok: false, erro: "Observações muito longas (máximo 1000 caracteres)." };

  const brutos = Array.isArray(body.itens) ? body.itens : [];
  if (brutos.length === 0) return { ok: false, erro: "Selecione pelo menos 1 produto." };
  if (brutos.length > MAX_ITENS) return { ok: false, erro: "Lista de produtos muito grande." };

  const itens: Validado["itens"] = [];
  for (const raw of brutos) {
    const item = (raw ?? {}) as Record<string, unknown>;
    const product_id = typeof item.product_id === "string" ? item.product_id : "";
    if (!/^[0-9a-f-]{36}$/i.test(product_id)) return { ok: false, erro: "Produto inválido." };
    const q = typeof item.quantidade === "number" ? item.quantidade : Number(item.quantidade ?? 1);
    const quantidade = Number.isFinite(q) && q >= 1 ? Math.min(Math.floor(q), MAX_QTD) : 1;
    itens.push({ product_id, quantidade });
  }

  return {
    ok: true,
    data: { nome, telefone, email, cidade, uf, cep, observacoes: obs || null, itens },
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ ok: false, erro: "Método não permitido." }, 405);

  const admin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
  );

  let body: Body;
  try {
    body = (await req.json()) as Body;
  } catch {
    return json({ ok: false, erro: "Pedido inválido." }, 400);
  }

  // Honeypot: robôs preenchem o campo escondido. Respondemos "ok" sem gravar nada.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return json({ ok: true });
  }

  const v = validar(body);
  if (!v.ok) return json({ ok: false, erro: v.erro }, 400);
  const d = v.data;

  // Produtos: os nomes vêm do banco (nunca do navegador) e só os publicados entram.
  const ids = [...new Set(d.itens.map((i) => i.product_id))];
  const { data: produtos, error: prodErr } = await admin
    .from("products")
    .select("id, title")
    .in("id", ids)
    .eq("status", "published");
  if (prodErr) return json({ ok: false, erro: "Não foi possível validar os produtos. Tente de novo." }, 500);
  const titulos = new Map((produtos ?? []).map((p) => [p.id as string, p.title as string]));
  if (titulos.size !== ids.length) {
    return json({ ok: false, erro: "Um dos produtos não está mais disponível. Atualize a página e confira a lista." }, 400);
  }
  const itens = d.itens.map((i) => ({ product_id: i.product_id, titulo: titulos.get(i.product_id), quantidade: i.quantidade }));

  // Limites anti-spam.
  const ip = (req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
  const ipHash = ip ? await sha256Hex(ip) : null;
  const agora = Date.now();
  if (ipHash) {
    const { count } = await admin
      .from("orcamentos")
      .select("id", { count: "exact", head: true })
      .eq("ip_hash", ipHash)
      .gte("created_at", new Date(agora - 60 * 60 * 1000).toISOString());
    if ((count ?? 0) >= LIMITE_IP_HORA) {
      return json({ ok: false, erro: "Muitos envios seguidos. Tente de novo mais tarde ou fale pelo WhatsApp." }, 429);
    }
  }
  const { count: countEmail } = await admin
    .from("orcamentos")
    .select("id", { count: "exact", head: true })
    .eq("email", d.email)
    .gte("created_at", new Date(agora - 24 * 60 * 60 * 1000).toISOString());
  if ((countEmail ?? 0) >= LIMITE_EMAIL_DIA) {
    return json({ ok: false, erro: "Já recebemos pedidos deste e-mail hoje. Nosso time vai responder em breve." }, 429);
  }

  // 1) Grava o pedido. Se falhar aqui, o cliente vê erro e pode tentar de novo.
  const { data: lead, error: insErr } = await admin
    .from("orcamentos")
    .insert({
      nome: d.nome,
      telefone: d.telefone,
      email: d.email,
      cidade: d.cidade,
      uf: d.uf,
      cep: d.cep,
      observacoes: d.observacoes,
      itens,
      ip_hash: ipHash,
      email_status: "pendente",
    })
    .select("id")
    .single();
  if (insErr || !lead) {
    console.error("[submit-quote] falha ao gravar", insErr);
    return json({ ok: false, erro: "Não foi possível enviar agora. Seus dados continuam preenchidos; tente de novo." }, 500);
  }

  // 2) Envia o e-mail para a loja. Falha aqui não desfaz o pedido.
  let emailStatus: "enviado" | "falhou" = "falhou";
  let emailError: string | null = null;
  try {
    const { data: settings } = await admin.from("site_settings").select("email").eq("id", "default").maybeSingle();
    const destino = settings?.email?.trim() || "";
    const resendKey = await admin
      .rpc("get_integration_secret", { p_integration_id: "resend" })
      .then((r) => r.data as string | null);

    if (!destino) {
      emailError = "E-mail da loja não configurado (Admin > Dados da loja).";
    } else {
      const linhasProdutos = itens
        .map((i) => `<li>${esc(String(i.titulo))} — quantidade: ${i.quantidade}</li>`)
        .join("");
      const inner = `
        <p>Segue o orçamento do cliente ${esc(d.nome)}</p>
        <ul>
          <li>Nome do cliente = ${esc(d.nome)}</li>
          <li>Endereço = ${esc(d.cidade)}/${esc(d.uf)} · CEP ${esc(formatarCep(d.cep))}</li>
          <li>Telefone = ${esc(formatarTelefone(d.telefone))}</li>
          <li>E-mail = ${esc(d.email)}</li>
          <li>Produtos de interesse =<ul>${linhasProdutos}</ul></li>
          ${d.observacoes ? `<li>Observações = ${esc(d.observacoes)}</li>` : ""}
        </ul>
        <p style="font-size:12px;color:#6b7280;">Pedido nº ${lead.id} · registrado no Admin > Orçamentos</p>`;

      const result = await sendEmail(resendKey, {
        to: destino,
        subject: `ORÇAMENTO DO SITE CLIENTE ${d.nome.toUpperCase()}`,
        html: wrapBranded(inner),
        replyTo: d.email,
      });
      if (result.status === "sent") emailStatus = "enviado";
      else emailError = result.error ?? "Envio não concluído.";
    }
  } catch (error) {
    emailError = error instanceof Error ? error.message : String(error);
    console.error("[submit-quote] falha no e-mail", error);
  }

  await admin
    .from("orcamentos")
    .update({
      email_status: emailStatus,
      email_error: emailError ? emailError.slice(0, 500) : null,
      email_sent_at: emailStatus === "enviado" ? new Date().toISOString() : null,
    })
    .eq("id", lead.id);

  return json({ ok: true, id: lead.id });
});
