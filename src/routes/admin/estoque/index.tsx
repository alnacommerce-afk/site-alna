import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { LOW_STOCK_THRESHOLD, notifyStockChanged } from "@/lib/admin/use-low-stock";
import { AdminShell } from "@/components/admin/admin-shell";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const Route = createFileRoute("/admin/estoque/")({
  head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
  component: EstoquePage,
});

// Acima da linha: variações padrão (editáveis). Abaixo: kits, calculados a partir da variação padrão
// (floor(estoque da padrão ÷ unidades do kit)) pelo banco; por isso não são editáveis aqui.
type StockRow = {
  id: string;
  sku: string | null;
  name: string;
  stock_quantity: number;
  productTitle: string;
  kitOfVariantId: string | null;
  kitUnits: number | null;
};

// Atualiza sozinha: vendas pagas e ajustes feitos em outra tela mudam o estoque sem recarregar a página.
const REFRESH_MS = 30_000;

function EstoquePage() {
  const [rows, setRows] = useState<StockRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingFor, setSavingFor] = useState<string | null>(null);
  // Espelho do savingFor para o recarregamento automático não mudar a função a cada salvamento.
  const savingRef = useRef<string | null>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("product_variants")
      .select("id, sku, name, stock_quantity, kit_of_variant_id, kit_units, products(title)")
      .order("sku");

    if (error) {
      toast.error("Não foi possível carregar o estoque.");
      setLoading(false);
      return;
    }

    const stockRows: StockRow[] = (data ?? []).map((v) => ({
      id: v.id,
      sku: v.sku,
      name: v.name,
      stock_quantity: v.stock_quantity,
      productTitle: (v.products as { title: string } | null)?.title ?? "",
      kitOfVariantId: v.kit_of_variant_id ?? null,
      kitUnits: v.kit_units ?? null,
    }));
    setRows(stockRows);
    // Não sobrescreve o que a pessoa está digitando agora numa linha editável.
    setDrafts((prev) => {
      const next = Object.fromEntries(stockRows.map((r) => [r.id, String(r.stock_quantity)]));
      const saving = savingRef.current;
      if (saving && prev[saving] !== undefined) next[saving] = prev[saving];
      return next;
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(), REFRESH_MS);
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  async function saveStock(row: StockRow) {
    const parsed = Number.parseInt(drafts[row.id] ?? "", 10);
    if (Number.isNaN(parsed) || parsed < 0) {
      toast.error("Informe um número inteiro maior ou igual a zero.");
      setDrafts((prev) => ({ ...prev, [row.id]: String(row.stock_quantity) }));
      return;
    }
    if (parsed === row.stock_quantity) return;

    setSavingFor(row.id);
    savingRef.current = row.id;
    const { error } = await supabase
      .from("product_variants")
      .update({ stock_quantity: parsed })
      .eq("id", row.id);
    setSavingFor(null);
    savingRef.current = null;

    if (error) {
      toast.error("Não foi possível salvar o estoque.");
      setDrafts((prev) => ({ ...prev, [row.id]: String(row.stock_quantity) }));
      return;
    }
    notifyStockChanged();
    toast.success("Estoque atualizado.");
    // Recarrega tudo: os kits dessa variação mudam no banco e precisam aparecer já.
    await load();
  }

  // Ordem por estoque: menos estoque no topo, mais no fim. Empate: SKU em ordem alfabética.
  const porEstoque = (a: StockRow, b: StockRow) =>
    a.stock_quantity - b.stock_quantity ||
    (a.sku ?? "").localeCompare(b.sku ?? "", "pt-BR", { numeric: true, sensitivity: "base" });
  const bases = rows.filter((r) => r.kitOfVariantId === null).sort(porEstoque);
  const kits = rows.filter((r) => r.kitOfVariantId !== null).sort(porEstoque);
  const baseSkuById = new Map(bases.map((b) => [b.id, b.sku]));
  const lowCount = rows.filter((r) => r.stock_quantity < LOW_STOCK_THRESHOLD).length;

  return (
    <AdminShell>
      <div className="mb-6">
        <h1 className="text-xl font-semibold">Estoque</h1>
        <p className="text-sm text-muted-foreground">
          Quantidade disponível de cada SKU. Cada venda paga desconta daqui automaticamente.
          {lowCount > 0
            ? ` ${lowCount} SKU${lowCount > 1 ? "s" : ""} com menos de ${LOW_STOCK_THRESHOLD} unidades.`
            : ""}
        </p>
      </div>

      {loading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : rows.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          Nenhum anúncio cadastrado ainda.
        </div>
      ) : (
        <>
          <div className="rounded-lg border p-2">
          <p className="mb-2 px-1 text-xs font-semibold text-muted-foreground">SKUs ({bases.length})</p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Estoque</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bases.map((row) => {
                const isLow = row.stock_quantity < LOW_STOCK_THRESHOLD;
                return (
                  <TableRow key={row.id}>
                    <TableCell>
                      <p className="font-mono text-xs font-semibold">{row.sku}</p>
                      <p className="text-xs text-muted-foreground">
                        {row.productTitle}
                        {row.name ? ` — ${row.name}` : ""}
                      </p>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Input
                          className={`w-28 ${isLow ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                          type="number"
                          min={0}
                          step={1}
                          inputMode="numeric"
                          value={drafts[row.id] ?? ""}
                          onChange={(e) =>
                            setDrafts((prev) => ({ ...prev, [row.id]: e.target.value }))
                          }
                          onBlur={() => saveStock(row)}
                          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                          disabled={savingFor === row.id}
                        />
                        {isLow && (
                          <span className="text-xs font-medium text-red-600">
                            {row.stock_quantity === 0 ? "Sem estoque" : "Estoque baixo"}
                          </span>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          </div>

          {kits.length > 0 ? (
            <div className="mt-6 rounded-lg border p-2">
              <div className="mb-3 border-t-2 border-[#12294f] pt-4">
                <h2 className="text-sm font-semibold">Kits ({kits.length})</h2>
                <p className="text-xs text-muted-foreground">
                  Estoque calculado automaticamente: unidades disponíveis da variação padrão ÷ unidades
                  do kit (arredondado para baixo). Para mudar, edite a variação padrão acima.
                </p>
              </div>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>SKU do kit</TableHead>
                    <TableHead>Estoque (calculado)</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {kits.map((kit) => {
                    const isLow = kit.stock_quantity < LOW_STOCK_THRESHOLD;
                    return (
                      <TableRow key={kit.id}>
                        <TableCell>
                          <p className="font-mono text-xs font-semibold">{kit.sku ?? "sem SKU"}</p>
                          <p className="text-xs text-muted-foreground">
                            {kit.productTitle}
                            {kit.name ? ` — ${kit.name}` : ""}
                            {kit.kitOfVariantId
                              ? ` · a partir de ${baseSkuById.get(kit.kitOfVariantId) ?? "variação padrão"}`
                              : ""}
                          </p>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-28 text-sm font-semibold ${isLow ? "text-red-600" : ""}`}
                            >
                              {kit.stock_quantity}
                            </span>
                            {isLow && (
                              <span className="text-xs font-medium text-red-600">
                                {kit.stock_quantity === 0 ? "Sem estoque" : "Estoque baixo"}
                              </span>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : null}
        </>
      )}
    </AdminShell>
  );
}
