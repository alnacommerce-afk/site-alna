import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { RefreshCw, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { formatCentsToBRL, formatDecimalToInput, parseDecimalInput } from "@/lib/money";
import { calculatePriceByMargin } from "../../../../../supabase/functions/_shared/price-formula";
import { AdminShell } from "@/components/admin/admin-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// /admin/marketing/precificacao abre a aba de unidade (cada aba tem o seu link próprio).
export const Route = createFileRoute("/admin/marketing/precificacao/")({
  head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
  beforeLoad: () => {
    throw redirect({ to: "/admin/marketing/precificacao/unid" });
  },
});

const FUNCTIONS_URL = `${import.meta.env["VITE_SUPABASE_URL"]}/functions/v1`;

// Ordem alfabética dos SKUs (números em ordem natural: COLHER_8 antes de COLHER_10).
function comparaSku(a: string | null, b: string | null) {
  return (a ?? "").localeCompare(b ?? "", "pt-BR", { numeric: true, sensitivity: "base" });
}

// Lupa: filtra pelo que foi digitado (não diferencia maiúsculas) e sugere SKUs enquanto digita.
function BuscaSku({
  value,
  onChange,
  skus,
  listId,
}: {
  value: string;
  onChange: (v: string) => void;
  skus: string[];
  listId: string;
}) {
  return (
    <div className="relative mb-3 max-w-xs">
      <Search className="pointer-events-none absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        className="h-8 pl-8 text-xs"
        placeholder="Buscar SKU (digite o começo)"
        list={listId}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <datalist id={listId}>
        {skus.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
    </div>
  );
}

type VariantRow = {
  id: string;
  sku: string | null;
  name: string;
  price_cents: number;
  compare_at_price_cents: number | null;
  cost_cents: number | null;
  extra_cost_cents: number | null;
  freight_cost_cents: number | null;
  tax_rate_pct: number;
  card_fee_fixed_cents: number;
  margin_pct: number;
  coupon_avg_pct: number;
  shipping_cost_pct: number;
  margem_promo_pct: number;
  discount_pct: number;
  package_height_cm: number | null;
  package_width_cm: number | null;
  package_length_cm: number | null;
  package_weight_kg: number | null;
  cost_synced_at: string | null;
  productTitle: string;
};

// Estado → CEP de referência (capital). O Melhor Envio cota por CEP, então o valor por estado é uma
// estimativa para a capital. Cada CEP foi conferido na BrasilAPI (pertence à capital do estado).
const UF_REFERENCIA: { uf: string; nome: string; cep: string }[] = [
  { uf: "AC", nome: "Acre", cep: "69900060" },
  { uf: "AL", nome: "Alagoas", cep: "57010000" },
  { uf: "AP", nome: "Amapá", cep: "68900010" },
  { uf: "AM", nome: "Amazonas", cep: "69005000" },
  { uf: "BA", nome: "Bahia", cep: "40020000" },
  { uf: "CE", nome: "Ceará", cep: "60010000" },
  { uf: "DF", nome: "Distrito Federal", cep: "70040010" },
  { uf: "ES", nome: "Espírito Santo", cep: "29010010" },
  { uf: "GO", nome: "Goiás", cep: "74010010" },
  { uf: "MA", nome: "Maranhão", cep: "65010000" },
  { uf: "MT", nome: "Mato Grosso", cep: "78005000" },
  { uf: "MS", nome: "Mato Grosso do Sul", cep: "79002000" },
  { uf: "MG", nome: "Minas Gerais", cep: "30110000" },
  { uf: "PA", nome: "Pará", cep: "66010000" },
  { uf: "PB", nome: "Paraíba", cep: "58010000" },
  { uf: "PR", nome: "Paraná", cep: "80010000" },
  { uf: "PE", nome: "Pernambuco", cep: "50010000" },
  { uf: "PI", nome: "Piauí", cep: "64000010" },
  { uf: "RJ", nome: "Rio de Janeiro", cep: "20010000" },
  { uf: "RN", nome: "Rio Grande do Norte", cep: "59010000" },
  { uf: "RS", nome: "Rio Grande do Sul", cep: "90010000" },
  { uf: "RO", nome: "Rondônia", cep: "76801000" },
  { uf: "RR", nome: "Roraima", cep: "69301000" },
  { uf: "SC", nome: "Santa Catarina", cep: "88010000" },
  { uf: "SP", nome: "São Paulo", cep: "01001000" },
  { uf: "SE", nome: "Sergipe", cep: "49010000" },
  { uf: "TO", nome: "Tocantins", cep: "77001002" },
];

// Última simulação de estado por SKU, guardada neste navegador (não vai para o banco).
const FRETE_UF_STORAGE_KEY = "precificacao.frete-uf";
function lerFreteUfSalvo(): Record<string, string> {
  try {
    const raw = localStorage.getItem(FRETE_UF_STORAGE_KEY);
    const valor: unknown = raw ? JSON.parse(raw) : {};
    return valor && typeof valor === "object" ? (valor as Record<string, string>) : {};
  } catch {
    return {};
  }
}
function salvarFreteUf(valor: Record<string, string>) {
  try {
    localStorage.setItem(FRETE_UF_STORAGE_KEY, JSON.stringify(valor));
  } catch {
    // Navegador sem armazenamento disponível: a tela continua, só não lembra a simulação.
  }
}

type FreightQuote =
  | { status: "loading" }
  | { status: "ok"; priceCents: number; days: number | null }
  | { status: "error"; message: string };

// Sem as 4 medidas do pacote (altura, largura, comprimento e peso) a cotação não é confiável.
function semMedidas(row: VariantRow) {
  return [row.package_height_cm, row.package_width_cm, row.package_length_cm, row.package_weight_kg].some(
    (v) => v == null || !(Number(v) > 0),
  );
}

type PctField =
  | "tax_rate_pct"
  | "margin_pct"
  | "coupon_avg_pct"
  | "shipping_cost_pct"
  | "margem_promo_pct"
  | "discount_pct";
type PctDraftKey = "tax" | "card" | "margin" | "coupon" | "shipping" | "promo" | "discount";
const FIELD_TO_DRAFT_KEY: Record<PctField, PctDraftKey> = {
  tax_rate_pct: "tax",
  margin_pct: "margin",
  coupon_avg_pct: "coupon",
  shipping_cost_pct: "shipping",
  margem_promo_pct: "promo",
  discount_pct: "discount",
};
const FIELD_LABELS: Record<PctField, string> = {
  tax_rate_pct: "Imposto",
  margin_pct: "Margem",
  coupon_avg_pct: "Média em cupom",
  shipping_cost_pct: "Custo do frete",
  margem_promo_pct: "Margem p/ promo",
  discount_pct: "Desconto no anúncio",
};
// Estas duas mexem no preço de TODA a loja na hora, então pedem uma confirmação com o antes e o depois.
const CONFIRM_FIELDS: PctField[] = ["coupon_avg_pct", "shipping_cost_pct"];

function buildPctPayload(field: PctField, parsed: number) {
  switch (field) {
    case "tax_rate_pct":
      return { tax_rate_pct: parsed };
    case "margin_pct":
      return { margin_pct: parsed };
    case "coupon_avg_pct":
      return { coupon_avg_pct: parsed };
    case "shipping_cost_pct":
      return { shipping_cost_pct: parsed };
    case "margem_promo_pct":
      return { margem_promo_pct: parsed };
    case "discount_pct":
      return { discount_pct: parsed };
  }
}

type RowDraft = Record<PctDraftKey, string>;
const EMPTY_ROW_DRAFT: RowDraft = {
  tax: "0",
  card: "0",
  margin: "0",
  coupon: "0",
  shipping: "0",
  promo: "0",
  discount: "0",
};

// Fórmula ÚNICA da loja (supabase/functions/_shared/price-formula.ts), também usada pela sincronização.
// Preço final = (Custo API + Cartão R$ fixo) ÷ (1 − soma dos % de imposto, margem, cupom, frete, margem promo
// e desconto). Cada % em reais = % × preço final. Esta tela só mostra o cálculo; não grava preço.
function computeVariantPricing(row: VariantRow) {
  const hasCost = row.cost_cents != null;
  const custoTotalCents =
    (row.cost_cents ?? 0) + (row.extra_cost_cents ?? 0) + (row.freight_cost_cents ?? 0);
  const result = calculatePriceByMargin({
    costCents: hasCost ? custoTotalCents : -1,
    cardFixedCents: row.card_fee_fixed_cents ?? 0,
    taxPct: row.tax_rate_pct,
    marginPct: row.margin_pct,
    couponPct: row.coupon_avg_pct,
    shippingPct: row.shipping_cost_pct,
    promoPct: row.margem_promo_pct,
    discountPct: row.discount_pct,
  });
  if (!result.ok) {
    return {
      hasCost,
      custoTotalCents,
      impostoCents: null,
      cartaoCents: null,
      margemCents: null,
      cupomCents: null,
      freteCents: null,
      margemPromoCents: null,
      anuncioCents: null,
      vendaCents: null,
      precoVendaCents: null,
      denomValid: false,
      motivo: result.reason,
    };
  }
  return {
    hasCost,
    custoTotalCents,
    impostoCents: result.components.tax,
    cartaoCents: result.components.card,
    margemCents: result.components.margin,
    cupomCents: result.components.coupon,
    freteCents: result.components.shipping,
    margemPromoCents: result.components.promo,
    anuncioCents: result.compareAtCents,
    vendaCents: result.priceCents,
    precoVendaCents: result.priceCents,
    denomValid: true,
    motivo: null as string | null,
  };
}

function PctCell({
  value,
  reais,
  onChange,
  onBlur,
}: {
  value: string;
  reais?: string;
  onChange: (value: string) => void;
  onBlur: () => void;
}) {
  return (
    <TableCell>
      <div className="flex items-center gap-1">
        <Input
          className="h-6 w-12 text-xs"
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
        />
        <span>%</span>
      </div>
      {reais !== undefined ? <p className="mt-0.5 text-muted-foreground">{reais}</p> : null}
    </TableCell>
  );
}

function ReaisCell({
  value,
  reais,
  onChange,
  onBlur,
}: {
  value: string;
  reais?: string;
  onChange: (value: string) => void;
  onBlur: () => void;
}) {
  return (
    <TableCell>
      <div className="flex items-center gap-1">
        <span>R$</span>
        <Input
          className="h-6 w-14 text-xs"
          inputMode="decimal"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
        />
      </div>
      {reais !== undefined ? <p className="mt-0.5 text-muted-foreground">{reais}</p> : null}
    </TableCell>
  );
}

// Último estado escolhido na linha "Criar kit", guardado neste navegador (como a unidade).
const KIT_NOVO_UF_KEY = "precificacao.kit-novo-uf";
function lerKitNovoUf(): string {
  try {
    const uf = localStorage.getItem(KIT_NOVO_UF_KEY) ?? "";
    return UF_REFERENCIA.some((u) => u.uf === uf) ? uf : "";
  } catch {
    return "";
  }
}
function salvarKitNovoUf(uf: string) {
  try {
    localStorage.setItem(KIT_NOVO_UF_KEY, uf);
  } catch {
    // Sem armazenamento disponível: a tela segue, só não lembra.
  }
}

type KitBase = {
  id: string;
  sku: string;
  title: string;
  productId: string;
  parentVariantId: string | null;
  priceCents: number;
  costCents: number | null;
  freightCents: number | null;
  taxPct: number;
  weightKg: number | null;
  lengthCm: number | null;
  widthCm: number | null;
  heightCm: number | null;
};

type KitRow = {
  id: string;
  baseId: string;
  baseSku: string;
  title: string;
  units: number;
  marginPct: number;
  taxPct: number;
  cardCents: number;
  baseCostCents: number;
  baseFreightCents: number;
  stateUf: string | null;
  freightCents: number | null;
  kitPriceCents: number;
};

type NovoKit = {
  baseId: string;
  units: string;
  margin: string;
  tax: string;
  card: string;
  uf: string;
  freightCents: number | null;
  quoting: boolean;
  error: string | null;
};

// Mesma conta do banco (kit_price_v2): (produto × (1 + margem) + frete do estado + cartão) ÷ (1 − imposto).
// Produto = (custo + frete do SKU base) × unidades. A margem vale só sobre o produto.
function valorFinalCents(custoFreteUnitCents: number, units: number, freightCents: number | null, marginPct: number, taxPct: number, cardCents: number) {
  const produto = custoFreteUnitCents * units;
  return Math.round((produto * (1 + marginPct / 100) + (freightCents ?? 0) + cardCents) / (1 - taxPct / 100));
}

// Frete do kit = frete de N unidades da base (mesma embalagem do carrinho, sem cupom).
async function cotarKitFrete(
  baseId: string,
  units: number,
  uf: string,
): Promise<{ ok: true; priceCents: number } | { ok: false; message: string }> {
  const destino = UF_REFERENCIA.find((u) => u.uf === uf);
  if (!destino) return { ok: false, message: "Estado inválido." };
  try {
    const resp = await fetch(`${FUNCTIONS_URL}/calculate-shipping`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        destinationZip: destino.cep,
        items: [{ variantId: baseId, quantity: units }],
      }),
    });
    const json = (await resp.json()) as { error?: string; originalPriceCents?: number };
    if (!resp.ok || json.error || typeof json.originalPriceCents !== "number") {
      return { ok: false, message: json.error ?? "Sem cotação para esse estado." };
    }
    return { ok: true, priceCents: json.originalPriceCents };
  } catch {
    return { ok: false, message: "Falha ao calcular o frete." };
  }
}

function FreteSelect({ value, onChange, disabled }: { value: string; onChange: (uf: string) => void; disabled?: boolean }) {
  return (
    <select
      className="h-6 w-full rounded border bg-background px-1 text-xs"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
    >
      <option value="">Escolher estado</option>
      {UF_REFERENCIA.map((u) => (
        <option key={u.uf} value={u.uf}>
          {u.nome}
        </option>
      ))}
    </select>
  );
}

// Aba "Precificação kit": planilha. Valor final = (valor do SKU × unidades + frete do estado) × (1 − desconto).
// Cada alteração grava no kit; o banco recalcula o preço e o anúncio acompanha.
function KitTable() {
  const [rows, setRows] = useState<KitRow[]>([]);
  const [bases, setBases] = useState<KitBase[]>([]);
  const [loading, setLoading] = useState(true);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [novo, setNovo] = useState<NovoKit | null>(null);
  const [busca, setBusca] = useState("");
  const [kitParaApagar, setKitParaApagar] = useState<KitRow | null>(null);

  // Recarrega sem apagar a tela: o "Carregando" só aparece na primeira abertura (loading começa true).
  async function loadKits() {
    const { data, error } = await supabase
      .from("product_variants")
      .select(
        "id, sku, name, product_id, parent_variant_id, kit_of_variant_id, kit_units, kit_margin_pct, kit_tax_pct, kit_card_cents, kit_state_uf, kit_freight_cents, price_cents, cost_cents, freight_cost_cents, tax_rate_pct, package_weight_kg, package_length_cm, package_width_cm, package_height_cm, products!inner(title, status)",
      )
      .eq("products.status", "published")
      .order("sku");
    if (error) {
      toast.error("Não foi possível carregar os kits.");
      setLoading(false);
      return;
    }
    const all = data ?? [];
    const byId = new Map(all.map((v) => [v.id, v]));
    const titleOf = (v: { name: string; products: unknown }) =>
      (v.products as { title: string } | null)?.title ?? v.name;

    setBases(
      all
        .filter((v) => !v.kit_of_variant_id && v.sku)
        .map((v) => ({
          id: v.id,
          sku: v.sku as string,
          title: titleOf(v),
          productId: v.product_id,
          parentVariantId: v.parent_variant_id,
          priceCents: v.price_cents,
          costCents: v.cost_cents,
          freightCents: v.freight_cost_cents,
          taxPct: Number(v.tax_rate_pct ?? 0),
          weightKg: v.package_weight_kg,
          lengthCm: v.package_length_cm,
          widthCm: v.package_width_cm,
          heightCm: v.package_height_cm,
        })),
    );

    const kitRows: KitRow[] = all
      .filter((v) => v.kit_of_variant_id)
      .map((k) => {
        const base = byId.get(k.kit_of_variant_id as string);
        return {
          id: k.id,
          baseId: k.kit_of_variant_id as string,
          baseSku: base?.sku ?? "—",
          title: base ? titleOf(base) : titleOf(k),
          units: k.kit_units ?? 1,
          marginPct: Number(k.kit_margin_pct ?? 10),
          taxPct: Number(k.kit_tax_pct ?? base?.tax_rate_pct ?? 0),
          cardCents: k.kit_card_cents ?? 100,
          baseCostCents: base?.cost_cents ?? 0,
          baseFreightCents: base?.freight_cost_cents ?? 0,
          stateUf: k.kit_state_uf ?? null,
          freightCents: k.kit_freight_cents ?? null,
          kitPriceCents: k.price_cents,
        };
      });
    setRows(kitRows);
    // Mantém o que está sendo digitado em outras linhas.
    setDrafts((prev) => ({
      ...Object.fromEntries(
        kitRows.flatMap((r) => [
          [`${r.id}:m`, formatDecimalToInput(r.marginPct)],
          [`${r.id}:t`, formatDecimalToInput(r.taxPct)],
          [`${r.id}:c`, formatDecimalToInput(r.cardCents / 100)],
        ]),
      ),
      ...prev,
    }));
    setLoading(false);
  }

  useEffect(() => {
    loadKits();
  }, []);

  // Novo kit: calcula o frete sempre que SKU, unidades ou estado mudam.
  const novoUnits = novo ? Number(novo.units) : NaN;
  const novoValido = Boolean(novo?.baseId && novo?.uf && Number.isInteger(novoUnits) && novoUnits >= 2);
  useEffect(() => {
    if (!novo || !novoValido) return;
    let cancelado = false;
    setNovo((prev) => (prev ? { ...prev, quoting: true, error: null, freightCents: null } : prev));
    cotarKitFrete(novo.baseId, novoUnits, novo.uf).then((q) => {
      if (cancelado) return;
      setNovo((prev) =>
        prev && prev.baseId === novo.baseId && prev.uf === novo.uf && prev.units === novo.units
          ? {
              ...prev,
              quoting: false,
              freightCents: q.ok ? q.priceCents : null,
              error: q.ok ? null : q.message,
            }
          : prev,
      );
    });
    return () => {
      cancelado = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [novo?.baseId, novo?.uf, novo?.units]);

  async function saveUnits(row: KitRow, raw: string) {
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 2) {
      toast.error("Informe 2 unidades ou mais.");
      return;
    }
    if (n === row.units) return;
    const patch: { kit_units: number; kit_freight_cents?: number; kit_freight_checked_at?: string } = {
      kit_units: n,
    };
    if (row.stateUf) {
      const q = await cotarKitFrete(row.baseId, n, row.stateUf);
      if (!q.ok) {
        toast.error(q.message);
        return;
      }
      patch.kit_freight_cents = q.priceCents;
      patch.kit_freight_checked_at = new Date().toISOString();
    }
    const { error } = await supabase.from("product_variants").update(patch).eq("id", row.id);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Unidades do kit salvas.");
    loadKits();
  }

  async function saveState(row: KitRow, uf: string) {
    if (!uf) {
      const { error } = await supabase
        .from("product_variants")
        .update({ kit_state_uf: null, kit_freight_cents: null, kit_freight_checked_at: null })
        .eq("id", row.id);
      if (error) {
        toast.error("Não foi possível salvar o estado.");
        return;
      }
      loadKits();
      return;
    }
    const q = await cotarKitFrete(row.baseId, row.units, uf);
    if (!q.ok) {
      toast.error(q.message);
      return;
    }
    const { error } = await supabase
      .from("product_variants")
      .update({
        kit_state_uf: uf,
        kit_freight_cents: q.priceCents,
        kit_freight_checked_at: new Date().toISOString(),
      })
      .eq("id", row.id);
    if (error) {
      toast.error("Não foi possível salvar o frete do kit.");
      return;
    }
    toast.success("Frete do kit salvo.");
    loadKits();
  }

  // Margem (%), imposto (%) e cartão (R$): o banco recalcula o preço do kit ao salvar.
  async function saveKitCampo(row: KitRow, campo: "m" | "t" | "c") {
    const chave = `${row.id}:${campo}`;
    const atual = campo === "m" ? row.marginPct : campo === "t" ? row.taxPct : row.cardCents / 100;
    const reverte = () => setDrafts((prev) => ({ ...prev, [chave]: formatDecimalToInput(atual) }));
    const valor = parseDecimalInput(drafts[chave] ?? "");
    const limite = campo === "m" ? 999 : campo === "t" ? 99 : Infinity;
    if (valor == null || valor < 0 || valor > limite) {
      toast.error(
        campo === "m" ? "Informe a margem entre 0 e 999%." : campo === "t" ? "Informe o imposto entre 0 e 99%." : "Informe o cartão em reais (ex.: 1,00).",
      );
      reverte();
      return;
    }
    if (valor === atual) return;
    const patch =
      campo === "m" ? { kit_margin_pct: valor } : campo === "t" ? { kit_tax_pct: valor } : { kit_card_cents: Math.round(valor * 100) };
    const { error } = await supabase.from("product_variants").update(patch).eq("id", row.id);
    if (error) {
      toast.error("Não foi possível salvar o kit.");
      reverte();
      return;
    }
    toast.success("Kit salvo. Preço recalculado.");
    loadKits();
  }

  // "Aplicar a todos": define o estado de todos os kits e cota o frete de cada um (em lotes de 6).
  async function applyStateToAll(uf: string) {
    if (!uf || rows.length === 0) return;
    const alvo = [...rows];
    let ok = 0;
    let falhas = 0;
    for (let i = 0; i < alvo.length; i += 6) {
      await Promise.all(
        alvo.slice(i, i + 6).map(async (row) => {
          const q = await cotarKitFrete(row.baseId, row.units, uf);
          if (!q.ok) {
            falhas++;
            return;
          }
          const { error } = await supabase
            .from("product_variants")
            .update({
              kit_state_uf: uf,
              kit_freight_cents: q.priceCents,
              kit_freight_checked_at: new Date().toISOString(),
            })
            .eq("id", row.id);
          if (error) falhas++;
          else ok++;
        }),
      );
    }
    const nome = UF_REFERENCIA.find((u) => u.uf === uf)?.nome ?? uf;
    if (falhas === 0) toast.success(`Frete de ${nome} aplicado a ${ok} kit(s).`);
    else toast.error(`${ok} kit(s) atualizados; ${falhas} sem cotação ou com erro.`);
    loadKits();
  }

  // Só apaga depois que o dono confirma no pop-up (ver AlertDialog no fim da tabela).
  async function confirmarApagarKit() {
    const row = kitParaApagar;
    if (!row) return;
    setKitParaApagar(null);
    const { error } = await supabase.from("product_variants").delete().eq("id", row.id);
    if (error) {
      toast.error("Não foi possível apagar o kit.");
      return;
    }
    toast.success("Kit apagado.");
    loadKits();
  }

  async function saveNovo() {
    if (!novo) return;
    const base = bases.find((b) => b.id === novo.baseId);
    if (!base) { toast.error("Escolha o SKU."); return; }
    if (!novoValido) { toast.error("Informe 2 unidades ou mais e escolha o estado."); return; }
    if (novo.freightCents == null) { toast.error(novo.error ?? "Aguarde o cálculo do frete."); return; }
    const margem = parseDecimalInput(novo.margin) ?? 10;
    const imposto = parseDecimalInput(novo.tax) ?? base.taxPct;
    const cartaoCents = Math.round((parseDecimalInput(novo.card) ?? 1) * 100);
    if (margem < 0 || imposto < 0 || imposto >= 100 || cartaoCents < 0) { toast.error("Confira margem, imposto e cartão."); return; }
    const n = novoUnits;
    const { error } = await supabase.from("product_variants").insert({
      product_id: base.productId,
      name: base.title, // o banco monta "NOME X N UNID"
      sku: null,
      parent_variant_id: base.parentVariantId,
      kit_of_variant_id: base.id,
      kit_units: n,
      kit_margin_pct: margem,
      kit_tax_pct: imposto,
      kit_card_cents: cartaoCents,
      kit_state_uf: novo.uf,
      kit_freight_cents: novo.freightCents,
      kit_freight_checked_at: new Date().toISOString(),
      price_cents: valorFinalCents((base.costCents ?? 0) + (base.freightCents ?? 0), n, novo.freightCents, margem, imposto, cartaoCents),
      compare_at_price_cents: null,
      stock_quantity: 0,
      package_weight_kg: base.weightKg != null ? base.weightKg * n : null,
      package_length_cm: base.lengthCm,
      package_width_cm: base.widthCm,
      package_height_cm: base.heightCm,
      cost_cents: base.costCents != null ? base.costCents * n : null,
    });
    if (error) {
      toast.error(
        error.code === "23505"
          ? "Já existe kit desse SKU com essa quantidade."
          : "Não foi possível criar o kit.",
      );
      return;
    }
    toast.success(`Kit de ${n} unidades criado.`);
    setNovo(null);
    loadKits();
  }

  if (loading) return <p className="text-sm text-muted-foreground">Carregando...</p>;

  // Kits em ordem alfabética do SKU da base (depois por unidades) e filtrados pela lupa.
  const kitsOrdenados = [...rows].sort(
    (a, b) => comparaSku(a.baseSku, b.baseSku) || a.units - b.units,
  );
  const rowsExibidas = kitsOrdenados.filter(
    (r) => !busca || r.baseSku.toLowerCase().includes(busca.trim().toLowerCase()),
  );
  const skusKitOrdenados = [...new Set(kitsOrdenados.map((r) => r.baseSku).filter((s) => s !== "—"))];

  const baseNovo = novo ? bases.find((b) => b.id === novo.baseId) : undefined;
  const custoFreteNovo = baseNovo ? (baseNovo.costCents ?? 0) + (baseNovo.freightCents ?? 0) : 0;
  const novoValorKit = baseNovo && novoValido ? custoFreteNovo * novoUnits : null;
  const novoSoma = novoValorKit != null ? novoValorKit + (novo?.freightCents ?? 0) : null;
  const novoFinal =
    baseNovo && novoValido && novo?.freightCents != null
      ? valorFinalCents(custoFreteNovo, novoUnits, novo.freightCents, parseDecimalInput(novo.margin) ?? 10, parseDecimalInput(novo.tax) ?? baseNovo.taxPct, Math.round((parseDecimalInput(novo.card) ?? 1) * 100))
      : null;


  return (
    <div className="overflow-x-hidden">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <BuscaSku
          value={busca}
          onChange={setBusca}
          skus={skusKitOrdenados}
          listId="skus-kit"
        />
        <Button
          size="sm"
          onClick={() =>
            setNovo({ baseId: "", units: "", margin: "10", tax: "", card: "1", uf: lerKitNovoUf(), freightCents: null, quoting: false, error: null })
          }
          disabled={novo !== null}
        >
          Criar kit
        </Button>
      </div>
      <Table className="table-fixed text-xs">
        <TableHeader>
          <TableRow>
            <TableHead className="w-[11%]">SKU</TableHead>
            <TableHead className="w-[9%]">Valor SKU</TableHead>
            <TableHead className="w-[9%]">Unidades do kit</TableHead>
            <TableHead className="w-[10%]">Valor do kit</TableHead>
            <TableHead className="w-[16%]">
              <span>Frete (estado)</span>
              <select
                className="mt-1 h-6 w-full rounded border bg-background px-1 text-xs font-normal"
                value=""
                onChange={(e) => void applyStateToAll(e.target.value)}
                disabled={rows.length === 0}
              >
                <option value="">Aplicar a todos</option>
                {UF_REFERENCIA.map((u) => (
                  <option key={u.uf} value={u.uf}>
                    {u.nome}
                  </option>
                ))}
              </select>
            </TableHead>
            <TableHead className="w-[10%]">Soma</TableHead>
            <TableHead className="w-[8%]">Margem (%)</TableHead>
            <TableHead className="w-[8%]">Imposto (%)</TableHead>
            <TableHead className="w-[8%]">Cartão (R$)</TableHead>
            <TableHead className="w-[11%]">Valor final</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {novo ? (
            <TableRow className="bg-muted/40">
              <TableCell className="truncate">
                <select
                  className="h-6 w-full rounded border bg-background px-1 text-xs"
                  value={novo.baseId}
                  onChange={(e) => setNovo({ ...novo, baseId: e.target.value })}
                >
                  <option value="">Escolher SKU</option>
                  {bases.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.sku} — {b.title}
                    </option>
                  ))}
                </select>
              </TableCell>
              <TableCell>{baseNovo ? formatCentsToBRL(custoFreteNovo) : "—"}</TableCell>
              <TableCell>
                <Input
                  className="h-6 w-14 text-xs"
                  inputMode="numeric"
                  value={novo.units}
                  onChange={(e) => setNovo({ ...novo, units: e.target.value })}
                />
              </TableCell>
              <TableCell>{novoValorKit != null ? formatCentsToBRL(novoValorKit) : "—"}</TableCell>
              <TableCell>
                <FreteSelect
                  value={novo.uf}
                  onChange={(uf) => {
                    salvarKitNovoUf(uf);
                    setNovo({ ...novo, uf });
                  }}
                />
                {novo.quoting ? <p className="mt-1 text-muted-foreground">calculando...</p> : null}
                {novo.error ? <p className="mt-1 text-destructive">{novo.error}</p> : null}
                {novo.freightCents != null && !novo.quoting ? (
                  <p className="mt-1 font-semibold text-[#12294f]">{formatCentsToBRL(novo.freightCents)}</p>
                ) : null}
              </TableCell>
              <TableCell>{novoSoma != null && novo.freightCents != null ? formatCentsToBRL(novoSoma) : "—"}</TableCell>
              <TableCell>
                <div className="flex items-center gap-1">
                  <Input className="h-6 w-12 text-xs" inputMode="decimal" value={novo.margin} onChange={(e) => setNovo({ ...novo, margin: e.target.value })} />
                  <span>%</span>
                </div>
              </TableCell>
              <TableCell>
                <div className="flex items-center gap-1">
                  <Input className="h-6 w-12 text-xs" inputMode="decimal" placeholder={baseNovo ? String(baseNovo.taxPct) : "0"} value={novo.tax} onChange={(e) => setNovo({ ...novo, tax: e.target.value })} />
                  <span>%</span>
                </div>
              </TableCell>
              <TableCell>
                <Input className="h-6 w-14 text-xs" inputMode="decimal" value={novo.card} onChange={(e) => setNovo({ ...novo, card: e.target.value })} />
              </TableCell>
              <TableCell>
                <p className="font-semibold text-[#12294f]">
                  {novoFinal != null ? formatCentsToBRL(novoFinal) : "—"}
                </p>
                <div className="mt-1 flex gap-1">
                  <Button size="sm" className="h-6 px-2 text-xs" onClick={saveNovo}>
                    Salvar kit
                  </Button>
                  <Button size="sm" variant="ghost" className="h-6 px-2 text-xs" onClick={() => setNovo(null)}>
                    Cancelar
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ) : null}
          {rows.length === 0 && !novo ? (
            <TableRow>
              <TableCell colSpan={10} className="py-8 text-center text-muted-foreground">
                Nenhum kit cadastrado ainda. Clique em "Criar kit".
              </TableCell>
            </TableRow>
          ) : null}
          {rowsExibidas.map((row) => {
            const custoFrete = row.baseCostCents + row.baseFreightCents;
            const valorKit = custoFrete * row.units;
            const soma = valorKit + (row.freightCents ?? 0);
            return (
              <TableRow key={`${row.id}-${row.units}-${row.stateUf ?? ""}`}>
                <TableCell className="truncate">
                  <p className="truncate font-mono font-semibold">{row.baseSku}</p>
                  <p className="truncate text-muted-foreground">{row.title}</p>
                </TableCell>
                <TableCell>{formatCentsToBRL(custoFrete)}</TableCell>
                <TableCell>
                  <Input
                    className="h-6 w-14 text-xs"
                    inputMode="numeric"
                    defaultValue={row.units}
                    onBlur={(e) => saveUnits(row, e.currentTarget.value)}
                    onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                  />
                </TableCell>
                <TableCell>{formatCentsToBRL(valorKit)}</TableCell>
                <TableCell>
                  <FreteSelect value={row.stateUf ?? ""} onChange={(uf) => saveState(row, uf)} />
                  {row.freightCents != null ? (
                    <p className="mt-1 text-muted-foreground">{formatCentsToBRL(row.freightCents)}</p>
                  ) : null}
                </TableCell>
                <TableCell>{formatCentsToBRL(soma)}</TableCell>
                {(["m", "t"] as const).map((campo) => (
                  <TableCell key={campo}>
                    <div className="flex items-center gap-1">
                      <Input
                        className="h-6 w-12 text-xs"
                        inputMode="decimal"
                        value={drafts[`${row.id}:${campo}`] ?? ""}
                        onChange={(e) => setDrafts((prev) => ({ ...prev, [`${row.id}:${campo}`]: e.target.value }))}
                        onBlur={() => saveKitCampo(row, campo)}
                        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                      />
                      <span>%</span>
                    </div>
                  </TableCell>
                ))}
                <TableCell>
                  <Input
                    className="h-6 w-14 text-xs"
                    inputMode="decimal"
                    value={drafts[`${row.id}:c`] ?? ""}
                    onChange={(e) => setDrafts((prev) => ({ ...prev, [`${row.id}:c`]: e.target.value }))}
                    onBlur={() => saveKitCampo(row, "c")}
                    onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                  />
                </TableCell>
                <TableCell className="font-semibold text-[#12294f]">
                  <div className="flex items-center justify-between gap-2">
                    <span>{formatCentsToBRL(row.kitPriceCents)}</span>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-6 w-6 shrink-0 text-destructive"
                      title="Apagar kit"
                      aria-label="Apagar kit"
                      onClick={() => setKitParaApagar(row)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      <AlertDialog
        open={kitParaApagar !== null}
        onOpenChange={(aberto) => {
          if (!aberto) setKitParaApagar(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Apagar este kit?</AlertDialogTitle>
            <AlertDialogDescription>
              Kit de {kitParaApagar?.units} unidades de {kitParaApagar?.baseSku}. Não apaga a unidade base
              nem o estoque, e não dá para desfazer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmarApagarKit}>Apagar kit</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <p className="mt-3 text-xs text-muted-foreground">
        Valor final = (valor do SKU × unidades + frete do estado) × (1 − desconto). O frete é recalculado
        todo dia às 06:15 e o valor final vai para o anúncio do kit. O nome do kit vira "NOME X N UNID".
      </p>
    </div>
  );
}

export function PrecificacaoPage({ aba }: { aba: "unidade" | "kit" }) {
  const [rows, setRows] = useState<VariantRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [busca, setBusca] = useState("");
  const syncBusy = useRef(false);
  const syncQueued = useRef(false);
  const [bulkDrafts, setBulkDrafts] = useState<RowDraft>({
    tax: "",
    card: "",
    margin: "",
    coupon: "",
    shipping: "",
    promo: "",
    discount: "",
  });
  const [rowDrafts, setRowDrafts] = useState<Record<string, RowDraft>>({});
  const [pendingBulk, setPendingBulk] = useState<{ field: PctField; value: number } | null>(null);
  // Frete por estado (simulação): estado escolhido por linha e cotações já feitas (cache por SKU+estado).
  const [freightUf, setFreightUf] = useState<Record<string, string>>({});
  const [freightQuotes, setFreightQuotes] = useState<Record<string, FreightQuote>>({});

  // Cota o frete do SKU para o CEP de referência do estado, pelo mesmo cálculo do carrinho
  // (calculate-shipping): mesmas medidas, mesma origem de Configurações > Envio/Frete.
  async function quoteFreight(row: VariantRow, uf: string) {
    const key = `${row.id}:${uf}`;
    const destino = UF_REFERENCIA.find((u) => u.uf === uf);
    if (!destino) return;
    setFreightQuotes((prev) => ({ ...prev, [key]: { status: "loading" } }));
    try {
      const resp = await fetch(`${FUNCTIONS_URL}/calculate-shipping`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinationZip: destino.cep,
          items: [{ variantId: row.id, quantity: 1 }],
        }),
      });
      const json = (await resp.json()) as {
        error?: string;
        originalPriceCents?: number;
        deliveryTimeDays?: number | string | null;
      };
      if (!resp.ok || json.error || typeof json.originalPriceCents !== "number") {
        throw new Error(json.error ?? "Sem cotação para esse estado.");
      }
      const days = json.deliveryTimeDays == null ? null : Number(json.deliveryTimeDays);
      setFreightQuotes((prev) => ({
        ...prev,
        [key]: { status: "ok", priceCents: json.originalPriceCents as number, days },
      }));
    } catch (err) {
      setFreightQuotes((prev) => ({
        ...prev,
        [key]: {
          status: "error",
          message: err instanceof Error ? err.message : "Não foi possível cotar o frete.",
        },
      }));
    }
  }

  // Seletor do cabeçalho: escolhe o estado para todos os SKUs de uma vez (como os campos "Aplicar a todos").
  // Cota em lotes de 6 para não sobrecarregar a cotação; SKU sem medidas recebe o estado mas não cota.
  async function applyFreightUfToAll(uf: string) {
    if (!uf || rows.length === 0) return;
    const proximo = { ...freightUf };
    for (const r of rows) proximo[r.id] = uf;
    setFreightUf(proximo);
    salvarFreteUf(proximo);
    const alvo = rows.filter((r) => !semMedidas(r) && !freightQuotes[`${r.id}:${uf}`]);
    await cotarEmLotes(alvo.map((r) => [r, uf] as [VariantRow, string]));
    const semMedida = rows.length - rows.filter((r) => !semMedidas(r)).length;
    toast.success(
      `Frete de ${UF_REFERENCIA.find((u) => u.uf === uf)?.nome ?? uf} aplicado a ${alvo.length} SKU(s)` +
        (semMedida > 0 ? `. ${semMedida} sem medidas ficaram de fora.` : "."),
    );
  }

  // Cota em lotes de 6 para não sobrecarregar a cotação.
  async function cotarEmLotes(pares: [VariantRow, string][]) {
    for (let i = 0; i < pares.length; i += 6) {
      await Promise.all(pares.slice(i, i + 6).map(([r, uf]) => quoteFreight(r, uf)));
    }
  }

  function selectFreightUf(row: VariantRow, uf: string) {
    const proximo = { ...freightUf, [row.id]: uf };
    setFreightUf(proximo);
    salvarFreteUf(proximo);
    if (!uf || semMedidas(row)) return;
    const key = `${row.id}:${uf}`;
    if (freightQuotes[key]) return;
    void quoteFreight(row, uf);
  }

  async function load() {
    const { data, error } = await supabase
      .from("product_variants")
      .select(
        "id, sku, name, price_cents, compare_at_price_cents, cost_cents, extra_cost_cents, freight_cost_cents, tax_rate_pct, card_fee_fixed_cents, margin_pct, coupon_avg_pct, shipping_cost_pct, margem_promo_pct, discount_pct, package_height_cm, package_width_cm, package_length_cm, package_weight_kg, cost_synced_at, products!inner(title, status)",
      )
      .eq("products.status", "published")
      // Kits seguem a variação base (preço = base × unidades): não aparecem para editar aqui.
      .is("kit_of_variant_id", null)
      .order("sku");

    if (error) {
      toast.error("Não foi possível carregar os anúncios.");
      setLoading(false);
      return;
    }

    const variantRows: VariantRow[] = (data ?? []).map((v) => ({
      id: v.id,
      sku: v.sku,
      name: v.name,
      price_cents: v.price_cents,
      compare_at_price_cents: v.compare_at_price_cents,
      cost_cents: v.cost_cents,
      extra_cost_cents: v.extra_cost_cents,
      freight_cost_cents: v.freight_cost_cents,
      tax_rate_pct: v.tax_rate_pct,
      card_fee_fixed_cents: v.card_fee_fixed_cents,
      margin_pct: v.margin_pct,
      coupon_avg_pct: v.coupon_avg_pct,
      shipping_cost_pct: v.shipping_cost_pct,
      margem_promo_pct: v.margem_promo_pct,
      discount_pct: v.discount_pct,
      package_height_cm: v.package_height_cm,
      package_width_cm: v.package_width_cm,
      package_length_cm: v.package_length_cm,
      package_weight_kg: v.package_weight_kg,
      cost_synced_at: v.cost_synced_at,
      productTitle: (v.products as { title: string } | null)?.title ?? "",
    }));
    setRows(variantRows);
    // Atualiza sem apagar o que está sendo digitado: o valor de cada campo editado é mantido.
    setRowDrafts((prev) => ({
      ...Object.fromEntries(
        variantRows.map((v) => [
          v.id,
          {
            tax: formatDecimalToInput(v.tax_rate_pct),
            card: formatDecimalToInput(v.card_fee_fixed_cents / 100),
            margin: formatDecimalToInput(v.margin_pct),
            coupon: formatDecimalToInput(v.coupon_avg_pct),
            shipping: formatDecimalToInput(v.shipping_cost_pct),
            promo: formatDecimalToInput(v.margem_promo_pct),
            discount: formatDecimalToInput(v.discount_pct),
          },
        ]),
      ),
      ...prev,
    }));
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  // Ao abrir a tela, restaura a última simulação de estado salva neste navegador e recalcula o frete.
  const freteRestaurado = useRef(false);
  useEffect(() => {
    if (loading || freteRestaurado.current || rows.length === 0) return;
    freteRestaurado.current = true;
    const salvo = lerFreteUfSalvo();
    const validos: Record<string, string> = {};
    const pares: [VariantRow, string][] = [];
    for (const r of rows) {
      const uf = salvo[r.id];
      if (!uf || !UF_REFERENCIA.some((u) => u.uf === uf)) continue;
      validos[r.id] = uf;
      if (!semMedidas(r)) pares.push([r, uf]);
    }
    setFreightUf(validos);
    void cotarEmLotes(pares);
  }, [loading, rows]);

  // Abrir esta tela não altera preço. Cada alteração de percentual ou de cartão grava e dispara a sincronização.

  // Cobertura da taxa do cartão em R$ (por unidade). Guardada em centavos.
  async function saveRowReais(rowId: string, rawValue: string) {
    const parsed = parseDecimalInput(rawValue) ?? 0;
    const cents = Math.max(0, Math.round(parsed * 100));
    const current = rows.find((r) => r.id === rowId);
    if (!current || cents === current.card_fee_fixed_cents) return;
    const { error } = await supabase
      .from("product_variants")
      .update({ card_fee_fixed_cents: cents })
      .eq("id", rowId);
    if (error) {
      toast.error("Não foi possível salvar o valor em R$.");
      return;
    }
    setRows((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, card_fee_fixed_cents: cents } : r)),
    );
  }

  async function applyBulkReais(rawValue: string) {
    const parsed = parseDecimalInput(rawValue.trim());
    setBulkDrafts((prev) => ({ ...prev, card: "" }));
    if (parsed == null || parsed < 0 || rows.length === 0) return;
    const cents = Math.round(parsed * 100);
    const ids = rows.map((r) => r.id);
    const { error } = await supabase
      .from("product_variants")
      .update({ card_fee_fixed_cents: cents })
      .in("id", ids);
    if (error) {
      toast.error("Não foi possível aplicar a todos.");
      return;
    }
    setRows((prev) => prev.map((r) => ({ ...r, card_fee_fixed_cents: cents })));
    void runSync(false);
    setRowDrafts((prev) => {
      const next = { ...prev };
      for (const id of ids)
        next[id] = { ...(next[id] ?? EMPTY_ROW_DRAFT), card: formatDecimalToInput(cents / 100) };
      return next;
    });
    toast.success(
      `Cobertura do cartão de R$ ${formatDecimalToInput(cents / 100)} aplicada a ${ids.length} anúncio(s).`,
    );
  }

  async function saveRowPct(rowId: string, field: PctField, rawValue: string) {
    const parsed = parseDecimalInput(rawValue) ?? 0;
    const current = rows.find((r) => r.id === rowId);
    if (!current || parsed === current[field]) return;
    const { error } = await supabase
      .from("product_variants")
      .update(buildPctPayload(field, parsed))
      .eq("id", rowId);
    if (error) {
      toast.error("Não foi possível salvar o %.");
      return;
    }
    setRows((prev) => prev.map((r) => (r.id === rowId ? { ...r, [field]: parsed } : r)));
    void runSync(false);
  }

  // Preenche o % de todos os anúncios de uma vez (campo do cabeçalho) — cada linha continua
  // editável individualmente depois, para o caso de um produto específico precisar de uma
  // margem/imposto/cartão diferente do resto.
  async function applyBulkPct(field: PctField, parsed: number) {
    const draftKey = FIELD_TO_DRAFT_KEY[field];
    const ids = rows.map((r) => r.id);
    const { error } = await supabase
      .from("product_variants")
      .update(buildPctPayload(field, parsed))
      .in("id", ids);
    if (error) {
      toast.error("Não foi possível aplicar a todos.");
      return;
    }
    setRows((prev) => prev.map((r) => ({ ...r, [field]: parsed })));
    void runSync(false);
    setRowDrafts((prev) => {
      const next = { ...prev };
      const formatted = formatDecimalToInput(parsed);
      for (const id of ids) {
        const current = next[id] ?? EMPTY_ROW_DRAFT;
        next[id] = { ...current, [draftKey]: formatted };
      }
      return next;
    });
    setBulkDrafts((prev) => ({ ...prev, [draftKey]: "" }));
    toast.success(
      `${FIELD_LABELS[field]} aplicado a ${ids.length} anúncio(s) — ajuste linha a linha se algum precisar ser diferente.`,
    );
  }

  // Ponto de entrada do "Aplicar a todos": campos que mexem no preço da loja inteira pedem confirmação.
  function requestBulkPct(field: PctField, rawValue: string) {
    const draftKey = FIELD_TO_DRAFT_KEY[field];
    const trimmed = rawValue.trim();
    if (!trimmed || rows.length === 0) {
      setBulkDrafts((prev) => ({ ...prev, [draftKey]: "" }));
      return;
    }
    const parsed = parseDecimalInput(trimmed) ?? 0;
    if (CONFIRM_FIELDS.includes(field)) {
      setPendingBulk({ field, value: parsed });
      return;
    }
    applyBulkPct(field, parsed);
  }

  // Antes/depois do preço de 1 unidade de cada produto com custo, se o % fosse aplicado a todos.
  function previewBulk(field: PctField, value: number) {
    let before = 0;
    let after = 0;
    let changed = 0;
    for (const row of rows) {
      const now = computeVariantPricing(row).precoVendaCents;
      const next = computeVariantPricing({ ...row, [field]: value }).precoVendaCents;
      if (now == null || next == null) continue;
      before += now;
      after += next;
      if (now !== next) changed++;
    }
    return {
      before,
      after,
      changed,
      variationPct: before > 0 ? ((after - before) / before) * 100 : 0,
    };
  }

  // Grava no anúncio o preço calculado pela mesma fórmula desta tela (sync-skus). Usado pelo botão
  // "Sincronizar custos" e automaticamente após cada alteração, para o anúncio espelhar a tabela.
  // Se já houver uma sincronização rodando, a próxima fica na fila (o banco aceita só uma por vez).
  async function runSync(manual: boolean): Promise<void> {
    if (syncBusy.current) {
      syncQueued.current = true;
      return;
    }
    syncBusy.current = true;
    setSyncing(true);
    try {
      const resp = await fetch(`${FUNCTIONS_URL}/sync-skus`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ origin: "manual" }),
      });
      const json = (await resp.json()) as {
        error?: string;
        applied: number;
        blocked: number;
        unchanged: number;
      };
      if (!resp.ok || json.error) throw new Error(json.error ?? "Erro ao sincronizar custos.");
      if (manual) {
        toast.success(
          `Preços atualizados: ${json.applied} alterado(s), ${json.unchanged} já corretos` +
            (json.blocked > 0 ? `, ${json.blocked} bloqueado(s) (veja os alertas)` : "") +
            ".",
        );
      }
      await load();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro ao sincronizar custos.";
      toast.error(manual ? message : `Alteração salva, mas o anúncio não atualizou: ${message}`);
    } finally {
      syncBusy.current = false;
      setSyncing(false);
      if (syncQueued.current) {
        syncQueued.current = false;
        void runSync(false);
      }
    }
  }

  function syncCosts() {
    return runSync(true);
  }

  function setDraft(rowId: string, base: RowDraft, key: PctDraftKey, value: string) {
    setRowDrafts((prev) => ({ ...prev, [rowId]: { ...(prev[rowId] ?? base), [key]: value } }));
  }

  function renderBulkHeader({
    field,
    draftKey,
    title,
    suggestion,
  }: {
    field: PctField;
    draftKey: PctDraftKey;
    title: string;
    suggestion?: { value: number; hint: string } | undefined;
  }) {
    return (
      <div className="space-y-1">
        <span>{title}</span>
        <Input
          className="h-6 w-14 text-xs"
          inputMode="decimal"
          placeholder="Aplicar a todos"
          value={bulkDrafts[draftKey]}
          onChange={(e) => setBulkDrafts((prev) => ({ ...prev, [draftKey]: e.target.value }))}
          onBlur={() => requestBulkPct(field, bulkDrafts[draftKey])}
        />
        <span className="block font-normal text-muted-foreground">% (todos)</span>
        {suggestion ? (
          <button
            type="button"
            className="block text-left font-normal text-[#16a34a] underline"
            onClick={() => setPendingBulk({ field, value: suggestion.value })}
          >
            Usar média real ({formatDecimalToInput(suggestion.value)}%)
            <span className="block text-muted-foreground no-underline">{suggestion.hint}</span>
          </button>
        ) : null}
      </div>
    );
  }

  const preview = pendingBulk ? previewBulk(pendingBulk.field, pendingBulk.value) : null;

  // Caixa de cima: SKU já sincronizado (tem data de sincronização). Caixa de baixo: ainda não sincronizado.
  const skusOrdenados = [...rows].sort((a, b) => comparaSku(a.sku, b.sku));
  const casaBuscaUnid = (r: VariantRow) =>
    !busca || (r.sku ?? "").toLowerCase().includes(busca.trim().toLowerCase());
  const syncedRows = skusOrdenados.filter((r) => r.cost_synced_at && casaBuscaUnid(r));
  const pendingRows = skusOrdenados.filter((r) => !r.cost_synced_at && casaBuscaUnid(r));
  const grupos = [
    { key: "sincronizados", titulo: "Sincronizados", list: syncedRows },
    { key: "pendentes", titulo: "Sem sincronização", list: pendingRows },
  ];

  return (
    <AdminShell>
      <div className="mb-4 flex flex-wrap gap-2">
        <Button asChild size="sm" variant={aba === "unidade" ? "default" : "outline"}>
          <Link to="/admin/marketing/precificacao/unid">Precificação unidade</Link>
        </Button>
        <Button asChild size="sm" variant={aba === "kit" ? "default" : "outline"}>
          <Link to="/admin/marketing/precificacao/kit">Precificação kit</Link>
        </Button>
      </div>

      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold">Precificação</h1>
          {aba === "kit" ? (
            <p className="text-sm text-muted-foreground">
              Kits (variações com várias unidades). O preço vem da unidade base; aqui você vê o
              cálculo e ajusta o desconto de cada kit.
            </p>
          ) : (
          <p className="text-sm text-muted-foreground">
            Custo puxado do FinMarket HUB; imposto, cartão (R$ por unidade), margem, margem p/ promo e
            desconto no anúncio por SKU. O preço normal sobe com a
            margem p/ promo; o desconto no anúncio desce o preço cobrado e mostra o normal riscado.
            Cada alteração aqui atualiza o preço do anúncio logo em seguida (mesma conta da sincronização).
            Margem p/ promo e desconto começam em 0%: preencha à mão.
          </p>
          )}
        </div>
        {aba === "unidade" ? (
          <Button type="button" variant="outline" size="sm" disabled={syncing} onClick={syncCosts}>
            <RefreshCw className={`mr-2 h-4 w-4 ${syncing ? "animate-spin" : ""}`} />
            {syncing ? "Sincronizando..." : "Sincronizar custos"}
          </Button>
        ) : null}
      </div>

      {aba === "kit" ? (
        <KitTable />
      ) : loading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : rows.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          Nenhum anúncio publicado ainda.
        </div>
      ) : (
        <div className="space-y-4">
        <BuscaSku
          value={busca}
          onChange={setBusca}
          skus={skusOrdenados.map((r) => r.sku ?? "").filter(Boolean)}
          listId="skus-unidade"
        />
        {grupos.map((grupo, indice) => (
        <div key={grupo.key}>
          {indice > 0 ? <hr className="mb-4 border-t-2 border-[#12294f]" /> : null}
          <div className="overflow-x-hidden rounded-lg border p-2">
          <p className="mb-2 px-1 text-xs font-semibold text-muted-foreground">
            {grupo.titulo} ({grupo.list.length})
          </p>
          {grupo.list.length === 0 ? (
            <p className="px-1 py-3 text-xs text-muted-foreground">Nenhum SKU nesta situação.</p>
          ) : (
          <Table className="table-fixed text-xs">
            <TableHeader>
              <TableRow>
                <TableHead className="w-[12%]">SKU</TableHead>
                <TableHead className="w-[8%]">Custo (API)</TableHead>
                <TableHead className="w-[9%]">
                  {renderBulkHeader({
                    field: "tax_rate_pct",
                    draftKey: "tax",
                    title: "Imposto (% + R$)",
                  })}
                </TableHead>
                <TableHead className="w-[9%]">
                  <div className="space-y-1">
                    <span>Cartão (R$ por unidade)</span>
                    <Input
                      className="h-6 w-16 text-xs"
                      inputMode="decimal"
                      placeholder="Aplicar a todos"
                      value={bulkDrafts.card}
                      onChange={(e) => setBulkDrafts((prev) => ({ ...prev, card: e.target.value }))}
                      onBlur={() => {
                        if (bulkDrafts.card.trim()) void applyBulkReais(bulkDrafts.card);
                      }}
                    />
                    <span className="block font-normal text-muted-foreground">R$ (todos)</span>
                  </div>
                </TableHead>
                <TableHead className="w-[9%]">
                  {renderBulkHeader({
                    field: "margin_pct",
                    draftKey: "margin",
                    title: "Margem (% + R$)",
                  })}
                </TableHead>
                <TableHead className="w-[10%]">
                  {renderBulkHeader({
                    field: "margem_promo_pct",
                    draftKey: "promo",
                    title: "Margem p/ promo (% + R$)",
                  })}
                </TableHead>
                <TableHead className="w-[10%]">
                  {renderBulkHeader({
                    field: "discount_pct",
                    draftKey: "discount",
                    title: "Desconto no anúncio",
                  })}
                </TableHead>
                <TableHead className="w-[12%]">Preço no anúncio</TableHead>
                <TableHead className="w-[14%]">
                  <span>Frete (simulação por estado)</span>
                  <span className="block font-normal text-muted-foreground">
                    capital do estado; origem em Configurações
                  </span>
                  <select
                    className="mt-1 h-6 w-full rounded border bg-background px-1 text-xs font-normal"
                    value=""
                    onChange={(e) => void applyFreightUfToAll(e.target.value)}
                  >
                    <option value="">Aplicar a todos</option>
                    {UF_REFERENCIA.map((u) => (
                      <option key={u.uf} value={u.uf}>
                        {u.nome}
                      </option>
                    ))}
                  </select>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {grupo.list.map((row) => {
                const calc = computeVariantPricing(row);
                const draft = rowDrafts[row.id] ?? EMPTY_ROW_DRAFT;
                const reais = (cents: number | null) =>
                  calc.hasCost && cents != null ? formatCentsToBRL(cents) : "—";

                return (
                  <TableRow key={row.id}>
                    <TableCell className="truncate">
                      <p className="truncate font-mono font-semibold">{row.sku}</p>
                      <p className="truncate text-muted-foreground">
                        {row.productTitle}
                        {row.name ? ` — ${row.name}` : ""}
                      </p>
                    </TableCell>
                    <TableCell>
                      {calc.hasCost ? (
                        formatCentsToBRL(calc.custoTotalCents)
                      ) : (
                        <span className="text-muted-foreground">não sincronizado</span>
                      )}
                    </TableCell>
                    <PctCell
                      value={draft.tax}
                      reais={reais(calc.impostoCents)}
                      onChange={(v) => setDraft(row.id, draft, "tax", v)}
                      onBlur={() => saveRowPct(row.id, "tax_rate_pct", draft.tax)}
                    />
                    <ReaisCell
                      value={draft.card}
                      reais={reais(calc.cartaoCents)}
                      onChange={(v) => setDraft(row.id, draft, "card", v)}
                      onBlur={() => saveRowReais(row.id, draft.card)}
                    />
                    <PctCell
                      value={draft.margin}
                      reais={reais(calc.margemCents)}
                      onChange={(v) => setDraft(row.id, draft, "margin", v)}
                      onBlur={() => saveRowPct(row.id, "margin_pct", draft.margin)}
                    />
                    <PctCell
                      value={draft.promo}
                      reais={reais(calc.margemPromoCents)}
                      onChange={(v) => setDraft(row.id, draft, "promo", v)}
                      onBlur={() => saveRowPct(row.id, "margem_promo_pct", draft.promo)}
                    />
                    <PctCell
                      value={draft.discount}
                      onChange={(v) => setDraft(row.id, draft, "discount", v)}
                      onBlur={() => saveRowPct(row.id, "discount_pct", draft.discount)}
                    />
                    <TableCell className="font-semibold text-[#12294f]">
                      {calc.precoVendaCents != null ? (
                        calc.anuncioCents != null ? (
                          <>
                            <p className="font-normal text-muted-foreground line-through">
                              {formatCentsToBRL(calc.anuncioCents)}
                            </p>
                            <p>{formatCentsToBRL(calc.precoVendaCents)}</p>
                          </>
                        ) : (
                          formatCentsToBRL(calc.precoVendaCents)
                        )
                      ) : !calc.denomValid ? (
                        <span className="text-destructive">
                          {calc.hasCost ? calc.motivo : "sem custo sincronizado"}
                        </span>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      {semMedidas(row) ? (
                        <p className="mb-1 text-amber-700">sem medidas preenchidas (ver Medidas)</p>
                      ) : null}
                      <select
                        className="h-6 w-full rounded border bg-background px-1 text-xs"
                        value={freightUf[row.id] ?? ""}
                        onChange={(e) => selectFreightUf(row, e.target.value)}
                        disabled={semMedidas(row)}
                      >
                        <option value="">Escolher estado</option>
                        {UF_REFERENCIA.map((u) => (
                          <option key={u.uf} value={u.uf}>
                            {u.nome}
                          </option>
                        ))}
                      </select>
                      {freightUf[row.id] && !semMedidas(row) ? (() => {
                        const q = freightQuotes[`${row.id}:${freightUf[row.id]}`];
                        if (!q || q.status === "loading") {
                          return <p className="mt-1 text-muted-foreground">calculando...</p>;
                        }
                        if (q.status === "error") {
                          return <p className="mt-1 text-destructive">{q.message}</p>;
                        }
                        return (
                          <p className="mt-1 font-semibold text-[#12294f]">
                            {formatCentsToBRL(q.priceCents)}
                            <span className="ml-1 font-normal text-muted-foreground">
                              J&T{q.days != null ? ` · ${q.days} dias` : ""}
                            </span>
                          </p>
                        );
                      })() : null}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          )}
          </div>
        </div>
        ))}
        </div>
      )}

      <AlertDialog open={!!pendingBulk} onOpenChange={(open) => !open && setPendingBulk(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Aplicar {pendingBulk ? formatDecimalToInput(pendingBulk.value) : ""}% em "
              {pendingBulk ? FIELD_LABELS[pendingBulk.field] : ""}" para todos?
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm">
                {preview && preview.changed > 0 ? (
                  <p>
                    Os preços de <strong>{preview.changed}</strong> anúncio(s) mudam{" "}
                    <strong>na hora, na loja inteira</strong>. Somando 1 unidade de cada produto: de{" "}
                    <strong>{formatCentsToBRL(preview.before)}</strong> para{" "}
                    <strong>{formatCentsToBRL(preview.after)}</strong> (
                    {preview.variationPct >= 0 ? "+" : ""}
                    {preview.variationPct.toFixed(1).replace(".", ",")}%).
                  </p>
                ) : (
                  <p>Nenhum preço muda com esse valor.</p>
                )}
                <p className="text-muted-foreground">
                  Depois você ainda pode ajustar linha a linha, ou trocar o valor quando tiver uma
                  média melhor.
                </p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                if (pendingBulk) {
                  setBulkDrafts((prev) => ({
                    ...prev,
                    [FIELD_TO_DRAFT_KEY[pendingBulk.field]]: "",
                  }));
                }
              }}
            >
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (pendingBulk) applyBulkPct(pendingBulk.field, pendingBulk.value);
                setPendingBulk(null);
              }}
            >
              Aplicar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AdminShell>
  );
}
