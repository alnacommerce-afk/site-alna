import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/admin/configuracoes/conexoes")({
  head: () => ({
    meta: [{ name: "robots", content: "noindex, nofollow" }],
  }),
  component: ConexoesPage,
});

type Connection = {
  id: string;
  label: string;
  status: "pending" | "connected";
  notes: string | null;
  secret_id: string | null;
  public_config: { base_url?: string } | null;
};

// Integrations that need an endpoint URL (not just a key) before they can be called.
const BASE_URL_INTEGRATIONS = new Set(["finmarket_hub_skus"]);

const SECRET_INTEGRATIONS = new Set([
  "melhor_envio",
  "payment_gateway",
  "resend",
  "ai_seo",
  "google_analytics",
  "finmarket_hub_api",
  "finmarket_hub_skus",
  "asaas_webhook",
  "discord_kit_frete",
]);

// Keys WE issue to another platform (as opposed to keys we paste in from a provider).
const GENERATABLE_KEY_INTEGRATIONS = new Set(["finmarket_hub_api", "asaas_webhook"]);

// google_analytics is a whole service-account JSON file (many real lines), not a one-line token —
// needs a <textarea> so pasted newlines survive instead of being silently stripped by an <input>.
const MULTILINE_SECRET_INTEGRATIONS = new Set(["google_analytics"]);

function generateApiKey(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return `alna_${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

const CONNECTION_HELP: Record<string, string> = {
  ai_seo:
    'Usada pelo botão "IA complementa" no cadastro de produtos, para sugerir título, meta descrição, palavra-chave de foco, termos de busca alternativos e o texto alternativo das fotos. Cole abaixo uma chave gratuita do Google AI Studio (aistudio.google.com/apikey).',
  melhor_envio:
    "Calcula o frete automaticamente e permite gerar etiquetas de envio. Cole abaixo o token de API (Painel Melhor Envio → Gerenciar → Tokens).",
  payment_gateway:
    'Processa Pix e cartão de crédito (até 12x) no checkout. Gere a chave em Asaas → Configurações → Integração → Chave de API. Use a chave de PRODUÇÃO (começa com "$aact_prod_") — não a de sandbox — pois o checkout já está configurado para cobrar de verdade.',
  meta_instagram:
    "Exige um catálogo de produtos publicado, domínio verificado no Meta Business Manager e as páginas de política já publicadas no site (Privacidade, Termos, Trocas e Devoluções). Não usa uma chave simples — a conexão é feita por OAuth no painel do Meta.",
  resend:
    "Envia e-mails transacionais (confirmação de pedido, contato). Cole abaixo a API key gerada em resend.com/api-keys.",
  google_search_console:
    "A verificação por meta tag já está publicada no site. Basta adicionar a propriedade em search.google.com/search-console usando o domínio.",
  finmarket_hub_api:
    'Permite que o FinMarket HUB leia as vendas do site (bruto, cupom, frete, taxa do Asaas e líquido). Clique em "Gerar chave", copie o valor (ele só aparece uma vez) e cole no FinMarket HUB. Endereço lido por ele: /functions/v1/sales-report.',
  asaas_webhook:
    'Token que o Asaas envia no cabeçalho de cada aviso de pagamento (webhook). Clique em "Gerar chave", copie o valor (ele só aparece uma vez) e cole em Asaas → Integrações → Webhooks → editar → Token de autenticação. URL do webhook: https://ogxsdptftgxrujkfscvi.supabase.co/functions/v1/asaas-webhook',
  finmarket_hub_skus:
    'Usada pelo site para buscar SKUs e custos no FinMarket HUB, todo dia de madrugada. Cole a chave gerada por ele e o endereço (ex: https://app.finmarkethub.com — sem "/skus" no final).',
  discord_kit_frete:
    "Canal do Discord onde o sistema avisa quando o frete de um kit muda mais que o range definido em Configurações > Envio / Frete (só avisa; o preço continua sendo ajustado sozinho). Cole abaixo a URL do webhook do canal (Discord → Configurações do servidor → Integrações → Webhooks → Novo webhook, escolha o canal → Copiar URL do webhook).",
  google_analytics:
    "Mostra o número de visitantes em tempo real na Visão Geral. Cole abaixo o conteúdo INTEIRO do arquivo JSON da conta de serviço do Google Cloud (com acesso de leitor na propriedade GA4). Também é preciso preencher o Measurement ID e o Property ID no bloco \"Google Analytics: IDs\" desta página.",
};

function ConexoesPage() {
  const [connections, setConnections] = useState<Connection[]>([]);
  const [loading, setLoading] = useState(true);
  const [notesDraft, setNotesDraft] = useState<Record<string, string>>({});
  const [secretDraft, setSecretDraft] = useState<Record<string, string>>({});
  const [baseUrlDraft, setBaseUrlDraft] = useState<Record<string, string>>({});
  const [savingSecretFor, setSavingSecretFor] = useState<string | null>(null);
  const [savingBaseUrlFor, setSavingBaseUrlFor] = useState<string | null>(null);
  const [connectionToClear, setConnectionToClear] = useState<Connection | null>(null);
  const [connectionToRegenerate, setConnectionToRegenerate] = useState<Connection | null>(null);
  const [generatedKey, setGeneratedKey] = useState<{ id: string; value: string } | null>(null);
  const [gaIds, setGaIds] = useState({ measurementId: "", propertyId: "" });
  const [savingGaIds, setSavingGaIds] = useState(false);
  const [metaPixelId, setMetaPixelId] = useState("");
  const [savingMetaPixel, setSavingMetaPixel] = useState(false);

  async function load() {
    setLoading(true);
    const { data, error } = await supabase
      .from("integration_connections")
      .select("id, label, status, notes, secret_id, public_config")
      .order("label");

    if (error) {
      toast.error("Não foi possível carregar as conexões.");
      setLoading(false);
      return;
    }
    setConnections((data ?? []) as Connection[]);
    setNotesDraft(Object.fromEntries((data ?? []).map((c) => [c.id, c.notes ?? ""])));
    setBaseUrlDraft(
      Object.fromEntries(
        (data ?? []).map((c) => [
          c.id,
          (c.public_config as { base_url?: string } | null)?.base_url ?? "",
        ]),
      ),
    );
    setLoading(false);
  }

  async function saveBaseUrl(id: string) {
    const value = (baseUrlDraft[id] ?? "").trim();
    if (!value) {
      toast.error("Informe o endereço antes de salvar.");
      return;
    }
    if (!value.startsWith("https://")) {
      toast.error("O endereço precisa começar com https://.");
      return;
    }

    setSavingBaseUrlFor(id);
    const { error } = await supabase
      .from("integration_connections")
      .update({ public_config: { base_url: value.replace(/\/+$/, "") } })
      .eq("id", id);
    setSavingBaseUrlFor(null);

    if (error) {
      toast.error("Não foi possível salvar o endereço.");
      return;
    }
    toast.success("Endereço salvo.");
    load();
  }

  useEffect(() => {
    load();
    // Measurement ID e Property ID do Google Analytics ficam no mesmo registro das configurações da loja.
    supabase
      .rpc("get_site_settings_admin")
      .then(({ data }) => {
        if (!data) return;
        setGaIds({
          measurementId: data.ga4_measurement_id ?? "",
          propertyId: data.ga4_property_id ?? "",
        });
        setMetaPixelId(data.meta_pixel_id ?? "");
      });
  }, []);

  async function saveMetaPixel() {
    setSavingMetaPixel(true);
    const { error } = await supabase
      .from("site_settings")
      .update({ meta_pixel_id: metaPixelId.trim() || null })
      .eq("id", "default");
    setSavingMetaPixel(false);

    if (error) {
      toast.error("Não foi possível salvar o Meta Pixel ID.");
      return;
    }
    toast.success("Meta Pixel ID salvo.");
  }

  async function saveGaIds() {
    setSavingGaIds(true);
    const { error } = await supabase
      .from("site_settings")
      .update({
        ga4_measurement_id: gaIds.measurementId.trim() || null,
        ga4_property_id: gaIds.propertyId.trim() || null,
      })
      .eq("id", "default");
    setSavingGaIds(false);

    if (error) {
      toast.error("Não foi possível salvar os IDs do Google Analytics.");
      return;
    }
    toast.success("IDs do Google Analytics salvos.");
  }

  async function toggleStatus(connection: Connection) {
    const nextStatus = connection.status === "connected" ? "pending" : "connected";
    const { error } = await supabase
      .from("integration_connections")
      .update({ status: nextStatus })
      .eq("id", connection.id);

    if (error) {
      toast.error("Não foi possível atualizar o status.");
      return;
    }
    toast.success(
      nextStatus === "connected" ? "Marcado como conectado." : "Marcado como pendente.",
    );
    load();
  }

  async function saveNotes(id: string) {
    const { error } = await supabase
      .from("integration_connections")
      .update({ notes: notesDraft[id] || null })
      .eq("id", id);

    if (error) {
      toast.error("Não foi possível salvar a anotação.");
      return;
    }
    toast.success("Anotação salva.");
  }

  async function saveSecret(id: string) {
    const value = (secretDraft[id] ?? "").trim();
    if (!value) {
      toast.error("Cole a chave antes de salvar.");
      return;
    }

    setSavingSecretFor(id);
    const { error } = await supabase.rpc("set_integration_secret", {
      p_integration_id: id,
      p_secret_value: value,
    });
    setSavingSecretFor(null);

    if (error) {
      toast.error("Não foi possível salvar a chave.");
      return;
    }
    setSecretDraft((prev) => ({ ...prev, [id]: "" }));
    toast.success("Chave salva com segurança. Marcado como conectado.");
    load();
  }

  async function generateKey(connection: Connection) {
    setConnectionToRegenerate(null);
    const value = generateApiKey();

    setSavingSecretFor(connection.id);
    const { error } = await supabase.rpc("set_integration_secret", {
      p_integration_id: connection.id,
      p_secret_value: value,
    });
    setSavingSecretFor(null);

    if (error) {
      toast.error("Não foi possível gerar a chave.");
      return;
    }
    setGeneratedKey({ id: connection.id, value });
    toast.success("Chave gerada. Copie agora — ela não será mostrada de novo.");
    load();
  }

  async function copyGeneratedKey() {
    if (!generatedKey) return;
    try {
      await navigator.clipboard.writeText(generatedKey.value);
      toast.success("Chave copiada.");
    } catch {
      toast.error("Não foi possível copiar. Selecione o texto e copie manualmente.");
    }
  }

  async function confirmClearSecret() {
    if (!connectionToClear) return;
    const id = connectionToClear.id;
    setConnectionToClear(null);

    const { error } = await supabase.rpc("clear_integration_secret", {
      p_integration_id: id,
    });

    if (error) {
      toast.error("Não foi possível remover a chave.");
      return;
    }
    toast.success("Chave removida.");
    load();
  }

  return (
    <AdminShell>
      <div className="mb-6">
        <h1 className="text-xl font-semibold">Conexões de API</h1>
        <p className="text-sm text-muted-foreground">
          Cole aqui as chaves de cada integração. Elas são guardadas criptografadas no Supabase
          Vault — depois de salvas, nem esta tela nem o banco de dados mostram o valor de volta; só
          o servidor consegue usá-las para chamar as APIs externas.
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : (
        <div className="grid max-w-3xl gap-4">
          <Card>
            <CardContent className="space-y-3 p-5">
              <p className="font-medium text-[#12294f]">Meta Pixel</p>
              <p className="text-xs text-muted-foreground">
                Número do pixel criado no Gerenciador de Eventos da Meta (business.facebook.com &gt;
                Gerenciador de Eventos). Vazio = pixel desligado.
              </p>
              <div className="space-y-1">
                <Label htmlFor="meta-pixel-id">Meta Pixel ID</Label>
                <Input
                  id="meta-pixel-id"
                  value={metaPixelId}
                  onChange={(e) => setMetaPixelId(e.target.value)}
                  placeholder="1234567890123456"
                  inputMode="numeric"
                />
              </div>
              <div className="flex justify-end">
                <Button size="sm" onClick={saveMetaPixel} disabled={savingMetaPixel}>
                  {savingMetaPixel ? "Salvando..." : "Salvar Meta Pixel"}
                </Button>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="space-y-3 p-5">
              <p className="font-medium text-[#12294f]">Google Analytics: IDs</p>
              <p className="text-xs text-muted-foreground">
                Measurement ID ativa o rastreamento de visitas no site (Administrar &gt; Fluxos de
                dados). Property ID é usado para consultar visitantes em tempo real e os relatórios
                (Administrar &gt; Detalhes da propriedade). A chave JSON da conta de serviço está
                logo abaixo.
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label htmlFor="ga4-measurement-id">Measurement ID</Label>
                  <Input
                    id="ga4-measurement-id"
                    value={gaIds.measurementId}
                    onChange={(e) => setGaIds((prev) => ({ ...prev, measurementId: e.target.value }))}
                    placeholder="G-XXXXXXXXXX"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="ga4-property-id">Property ID</Label>
                  <Input
                    id="ga4-property-id"
                    value={gaIds.propertyId}
                    onChange={(e) => setGaIds((prev) => ({ ...prev, propertyId: e.target.value }))}
                    placeholder="123456789"
                    inputMode="numeric"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button size="sm" onClick={saveGaIds} disabled={savingGaIds}>
                  {savingGaIds ? "Salvando..." : "Salvar IDs"}
                </Button>
              </div>
            </CardContent>
          </Card>
          {connections.map((connection) => {
            const needsSecret = SECRET_INTEGRATIONS.has(connection.id);
            const hasSecret = !!connection.secret_id;

            return (
              <Card key={connection.id} id={connection.id}>
                <CardContent className="space-y-3 p-5">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <p className="font-medium text-[#12294f]">{connection.label}</p>
                      <div className="mt-1 flex items-center gap-2">
                        <Badge
                          variant={connection.status === "connected" ? "default" : "secondary"}
                        >
                          {connection.status === "connected" ? "Conectado" : "Pendente"}
                        </Badge>
                        {hasSecret ? (
                          <span className="text-xs text-muted-foreground">Chave configurada ✓</span>
                        ) : null}
                      </div>
                    </div>
                    {!needsSecret ? (
                      <Button variant="outline" size="sm" onClick={() => toggleStatus(connection)}>
                        {connection.status === "connected"
                          ? "Marcar como pendente"
                          : "Marcar como conectado"}
                      </Button>
                    ) : null}
                  </div>

                  <p className="text-xs text-muted-foreground">{CONNECTION_HELP[connection.id]}</p>

                  {BASE_URL_INTEGRATIONS.has(connection.id) ? (
                    <div className="space-y-2 rounded-md border border-dashed p-3">
                      <Label htmlFor={`baseurl-${connection.id}`} className="text-xs">
                        Endereço (URL)
                      </Label>
                      <div className="flex gap-2">
                        <Input
                          id={`baseurl-${connection.id}`}
                          placeholder="https://app.finmarkethub.com"
                          value={baseUrlDraft[connection.id] ?? ""}
                          onChange={(e) =>
                            setBaseUrlDraft((prev) => ({
                              ...prev,
                              [connection.id]: e.target.value,
                            }))
                          }
                        />
                        <Button
                          size="sm"
                          onClick={() => saveBaseUrl(connection.id)}
                          disabled={savingBaseUrlFor === connection.id}
                        >
                          {savingBaseUrlFor === connection.id ? "Salvando..." : "Salvar"}
                        </Button>
                      </div>
                    </div>
                  ) : null}

                  {GENERATABLE_KEY_INTEGRATIONS.has(connection.id) ? (
                    <div className="space-y-2 rounded-md border border-dashed p-3">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-xs text-muted-foreground">
                          {hasSecret
                            ? "Uma chave já foi gerada. Gerar outra invalida a anterior."
                            : "Nenhuma chave gerada ainda."}
                        </p>
                        <Button
                          size="sm"
                          disabled={savingSecretFor === connection.id}
                          onClick={() =>
                            hasSecret
                              ? setConnectionToRegenerate(connection)
                              : generateKey(connection)
                          }
                        >
                          {savingSecretFor === connection.id
                            ? "Gerando..."
                            : hasSecret
                              ? "Gerar nova chave"
                              : "Gerar chave"}
                        </Button>
                      </div>
                      {generatedKey?.id === connection.id ? (
                        <div className="space-y-2 rounded-md bg-muted p-3">
                          <p className="text-xs font-medium">
                            Copie e guarde esta chave agora. Depois de sair desta tela ela nunca
                            mais será exibida.
                          </p>
                          <div className="flex gap-2">
                            <Input
                              readOnly
                              value={generatedKey.value}
                              className="font-mono text-xs"
                            />
                            <Button size="sm" variant="outline" onClick={copyGeneratedKey}>
                              Copiar
                            </Button>
                            <Button size="sm" variant="ghost" onClick={() => setGeneratedKey(null)}>
                              Ocultar
                            </Button>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : needsSecret ? (
                    <div className="space-y-2 rounded-md border border-dashed p-3">
                      <Label htmlFor={`secret-${connection.id}`} className="text-xs">
                        {hasSecret ? "Substituir chave" : "Chave / Token de API"}
                      </Label>
                      <div className="flex gap-2">
                        {
                          // google_analytics is a multi-line service-account JSON, not a one-line
                          // token — pasting real newlines into a single-line <input> gets them
                          // silently stripped by the browser, corrupting the JSON before it's even
                          // saved. A <textarea> preserves them; every other integration here is a
                          // one-line key/token, so it keeps the masked single-line input.
                          MULTILINE_SECRET_INTEGRATIONS.has(connection.id) ? (
                            <Textarea
                              id={`secret-${connection.id}`}
                              rows={4}
                              autoComplete="off"
                              placeholder={
                                hasSecret ? "(chave já salva — cole para substituir)" : "Cole o JSON aqui"
                              }
                              value={secretDraft[connection.id] ?? ""}
                              onChange={(e) =>
                                setSecretDraft((prev) => ({ ...prev, [connection.id]: e.target.value }))
                              }
                              className="font-mono text-xs"
                            />
                          ) : (
                            <Input
                              id={`secret-${connection.id}`}
                              type="password"
                              autoComplete="off"
                              placeholder={hasSecret ? "•••••••••••••••• (salva)" : "Cole a chave aqui"}
                              value={secretDraft[connection.id] ?? ""}
                              onChange={(e) =>
                                setSecretDraft((prev) => ({ ...prev, [connection.id]: e.target.value }))
                              }
                            />
                          )
                        }
                        <Button
                          size="sm"
                          onClick={() => saveSecret(connection.id)}
                          disabled={savingSecretFor === connection.id}
                        >
                          {savingSecretFor === connection.id ? "Salvando..." : "Salvar"}
                        </Button>
                      </div>
                      {hasSecret ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive"
                          onClick={() => setConnectionToClear(connection)}
                        >
                          Remover chave
                        </Button>
                      ) : null}
                    </div>
                  ) : null}

                  <div className="space-y-1">
                    <Textarea
                      rows={2}
                      placeholder="Anotações (ex: conta usada, data de ativação)"
                      value={notesDraft[connection.id] ?? ""}
                      onChange={(e) =>
                        setNotesDraft((prev) => ({ ...prev, [connection.id]: e.target.value }))
                      }
                      className="text-sm"
                    />
                    <div className="flex justify-end">
                      <Button variant="ghost" size="sm" onClick={() => saveNotes(connection.id)}>
                        Salvar anotação
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <AlertDialog
        open={!!connectionToRegenerate}
        onOpenChange={(open) => !open && setConnectionToRegenerate(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Gerar nova chave</AlertDialogTitle>
            <AlertDialogDescription>
              A chave atual de "{connectionToRegenerate?.label}" deixa de funcionar na hora. Quem
              usa essa chave (o FinMarket HUB ou o webhook do Asaas, por exemplo) precisará receber
              a nova.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => connectionToRegenerate && generateKey(connectionToRegenerate)}
            >
              Gerar nova chave
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={!!connectionToClear}
        onOpenChange={(open) => !open && setConnectionToClear(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remover chave</AlertDialogTitle>
            <AlertDialogDescription>
              Remover a chave salva de "{connectionToClear?.label}"? A integração voltará a ficar
              pendente até uma nova chave ser salva.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmClearSecret}>Remover</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}
