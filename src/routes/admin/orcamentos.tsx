import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { AdminShell } from "@/components/admin/admin-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatarCepExibicao, formatarTelefoneExibicao } from "@/lib/orcamento/validacao";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/admin/orcamentos")({
  head: () => ({
    meta: [{ name: "robots", content: "noindex, nofollow" }],
  }),
  component: OrcamentosPage,
});

type ItemOrcamento = { product_id: string; titulo: string; quantidade: number };

type Orcamento = {
  id: string;
  created_at: string;
  status: "novo" | "em_contato" | "concluido" | "arquivado";
  nome: string;
  telefone: string;
  email: string;
  cidade: string;
  uf: string;
  cep: string;
  observacoes: string | null;
  itens: ItemOrcamento[];
  email_status: "pendente" | "enviado" | "falhou";
  email_error: string | null;
};

const STATUS_LABEL: Record<Orcamento["status"], string> = {
  novo: "Novo",
  em_contato: "Em contato",
  concluido: "Concluído",
  arquivado: "Arquivado",
};

const EMAIL_LABEL: Record<Orcamento["email_status"], string> = {
  pendente: "Pendente",
  enviado: "E-mail enviado",
  falhou: "E-mail falhou",
};

function OrcamentosPage() {
  const [rows, setRows] = useState<Orcamento[]>([]);
  const [filtro, setFiltro] = useState<"todos" | Orcamento["status"]>("novo");
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    let query = supabase
      .from("orcamentos")
      .select(
        "id, created_at, status, nome, telefone, email, cidade, uf, cep, observacoes, itens, email_status, email_error",
      )
      .order("created_at", { ascending: false })
      .limit(200);
    if (filtro !== "todos") query = query.eq("status", filtro);
    query.then(({ data, error }) => {
      if (cancelled) return;
      if (error) toast.error("Não foi possível carregar os orçamentos.");
      setRows((data ?? []) as unknown as Orcamento[]);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [filtro, reloadKey]);

  async function mudarStatus(id: string, status: Orcamento["status"]) {
    const { error } = await supabase.from("orcamentos").update({ status }).eq("id", id);
    if (error) {
      toast.error("Não foi possível alterar o status.");
      return;
    }
    toast.success(`Status alterado para "${STATUS_LABEL[status]}".`);
    setReloadKey((k) => k + 1);
  }

  return (
    <AdminShell>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Orçamentos</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Pedidos enviados pela página /orcamento. O e-mail para contato@alna.sale é o aviso; o
            pedido fica salvo aqui mesmo que o aviso falhe.
          </p>
        </div>
        <Select value={filtro} onValueChange={(v) => setFiltro(v as typeof filtro)}>
          <SelectTrigger className="w-[200px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="novo">Novos</SelectItem>
            <SelectItem value="em_contato">Em contato</SelectItem>
            <SelectItem value="concluido">Concluídos</SelectItem>
            <SelectItem value="arquivado">Arquivados</SelectItem>
            <SelectItem value="todos">Todos</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? <p className="text-sm text-muted-foreground">Carregando…</p> : null}
      {!loading && rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum orçamento neste filtro.</p>
      ) : null}

      <div className="space-y-3">
        {rows.map((r) => (
          <Card key={r.id}>
            <CardContent className="space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{r.nome}</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(r.created_at).toLocaleString("pt-BR", {
                      timeZone: "America/Sao_Paulo",
                    })}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={r.email_status === "falhou" ? "destructive" : "secondary"}>
                    {EMAIL_LABEL[r.email_status]}
                  </Badge>
                  <Select
                    value={r.status}
                    onValueChange={(v) => mudarStatus(r.id, v as Orcamento["status"])}
                  >
                    <SelectTrigger className="w-[160px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(Object.keys(STATUS_LABEL) as Orcamento["status"][]).map((s) => (
                        <SelectItem key={s} value={s}>
                          {STATUS_LABEL[s]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <dl className="grid gap-1 text-sm sm:grid-cols-2">
                <div>
                  <dt className="inline font-medium">Telefone: </dt>
                  <dd className="inline">{formatarTelefoneExibicao(r.telefone)}</dd>
                </div>
                <div>
                  <dt className="inline font-medium">E-mail: </dt>
                  <dd className="inline break-all">
                    <a className="underline" href={`mailto:${r.email}`}>
                      {r.email}
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="inline font-medium">Endereço: </dt>
                  <dd className="inline">
                    {r.cidade}/{r.uf} · CEP {formatarCepExibicao(r.cep)}
                  </dd>
                </div>
              </dl>

              <div>
                <p className="text-sm font-medium">Produtos de interesse</p>
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">
                  {r.itens.map((i) => (
                    <li key={i.product_id}>
                      {i.titulo} — quantidade: {i.quantidade}
                    </li>
                  ))}
                </ul>
              </div>

              {r.observacoes ? (
                <p className="rounded-md bg-muted/50 p-2 text-sm">
                  <span className="font-medium">Observações:</span> {r.observacoes}
                </p>
              ) : null}

              {r.email_status === "falhou" && r.email_error ? (
                <p className="text-xs text-destructive">Erro do e-mail: {r.email_error}</p>
              ) : null}

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const texto = `Olá ${r.nome}, aqui é a ALNA. Recebemos seu pedido de orçamento.`;
                    window.open(
                      `https://wa.me/55${r.telefone.replace(/\D/g, "")}?text=${encodeURIComponent(texto)}`,
                      "_blank",
                      "noopener",
                    );
                  }}
                >
                  Abrir WhatsApp
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </AdminShell>
  );
}
