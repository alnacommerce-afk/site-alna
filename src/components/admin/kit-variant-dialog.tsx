import { useEffect, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { formatCentsToBRL } from "@/lib/money";
import { kitPriceCents } from "@/lib/kit-price";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type BaseRow = {
  id: string;
  name: string;
  sku: string | null;
  parent_variant_id: string | null;
  price_cents: number;
  stock_quantity: number;
  package_weight_kg: number | null;
  package_length_cm: number | null;
  package_width_cm: number | null;
  package_height_cm: number | null;
  cost_cents: number | null;
};
type KitRow = {
  id: string;
  name: string;
  sku: string | null;
  kit_units: number;
  kit_of_variant_id: string;
  kit_discount_pct: number;
  price_cents: number;
  stock_quantity: number;
};

// Variação com kit: "15 unid" vende 15 unidades da variação base (sempre base de 1 unidade).
// Estoque do kit = estoque da base ÷ unidades (calculado pelo banco). Preço e nome são manuais.
export function KitVariantDialog({
  open,
  onOpenChange,
  productId,
  presetBaseId = null,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productId: string;
  /** Variação base já escolhida (ex.: a secundária cujo cartão pediu o kit). */
  presetBaseId?: string | null;
}) {
  const [bases, setBases] = useState<BaseRow[]>([]);
  const [kits, setKits] = useState<KitRow[]>([]);
  const [baseId, setBaseId] = useState("");
  const [units, setUnits] = useState("");
  const [name, setName] = useState("");
  const [discount, setDiscount] = useState("");
  const [busy, setBusy] = useState(false);
  // Edição do desconto de um kit já criado (o preço é recalculado pelo banco ao salvar).
  const [editingKitId, setEditingKitId] = useState<string | null>(null);
  const [editDiscount, setEditDiscount] = useState("");
  const [editUnits, setEditUnits] = useState("");
  const [editName, setEditName] = useState("");

  async function load() {
    const { data: rows, error } = await supabase
      .from("product_variants")
      .select(
        "id, name, sku, parent_variant_id, price_cents, stock_quantity, package_weight_kg, package_length_cm, package_width_cm, package_height_cm, cost_cents, kit_of_variant_id, kit_units, kit_discount_pct",
      )
      .eq("product_id", productId)
      .order("created_at");
    if (error) return toast.error("Não foi possível carregar as variações.");
    const all = (rows ?? []) as (BaseRow & Partial<KitRow>)[];
    // Base: variação normal que não é pai de ninguém (quem o cliente compra) e não é kit.
    const parentIds = new Set(all.map((r) => r.parent_variant_id).filter(Boolean));
    setBases(all.filter((r) => !r.kit_of_variant_id && !parentIds.has(r.id)));
    setKits(all.filter((r) => r.kit_of_variant_id) as KitRow[]);
  }

  useEffect(() => {
    if (open) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, productId]);

  // Com base pré-escolhida (kit de uma secundária), já abre com ela selecionada.
  useEffect(() => {
    if (open && presetBaseId) setBaseId(presetBaseId);
  }, [open, presetBaseId]);

  const selectedBase = bases.find((b) => b.id === baseId);
  const baseIsSecondary = Boolean(selectedBase?.parent_variant_id);

  async function createKit() {
    const base = bases.find((b) => b.id === baseId);
    const n = Number(units);
    if (!base) return toast.error("Escolha a variação base.");
    if (!Number.isInteger(n) || n < 2) return toast.error("Informe quantas unidades o kit tem (2 ou mais).");
    // Preço do kit = preço da base × unidades. Acompanha a sincronização de SKUs (Precificação).
    const discountPct = Number(discount.replace(",", ".")) || 0;
    if (discountPct < 0 || discountPct >= 100) return toast.error("O desconto deve ser entre 0% e 99%.");
    const priceCents = kitPriceCents(base.price_cents, n, discountPct);
    if (priceCents <= 0) return toast.error("A variação base ainda não tem preço. Sincronize o SKU em Precificação.");
    if (!name.trim()) return toast.error("Dê um nome ao kit (ex.: 15 unid).");

    setBusy(true);
    // Peso e custo do kit = base × N (são N unidades). Medidas da caixa: copiadas da base; confira no admin.
    const { error } = await supabase.from("product_variants").insert({
      product_id: productId,
      name: name.trim(),
      sku: null,
      parent_variant_id: base.parent_variant_id,
      kit_of_variant_id: base.id,
      kit_units: n,
      kit_discount_pct: discountPct,
      price_cents: priceCents,
      compare_at_price_cents: null,
      stock_quantity: 0, // o banco calcula: estoque da base ÷ unidades
      package_weight_kg: base.package_weight_kg != null ? base.package_weight_kg * n : null,
      package_length_cm: base.package_length_cm,
      package_width_cm: base.package_width_cm,
      package_height_cm: base.package_height_cm,
      cost_cents: base.cost_cents != null ? base.cost_cents * n : null,
    });
    setBusy(false);
    if (error) return toast.error("Não foi possível criar o kit.");
    toast.success(`Kit de ${n} unidades criado.`);
    setUnits("");
    setDiscount("");
    setName("");
    load();
  }

  async function removeKit(kit: KitRow) {
    if (!window.confirm(`Apagar o kit "${kit.name}"? Isso não apaga a variação base nem o estoque.`)) return;
    setBusy(true);
    const { error } = await supabase.from("product_variants").delete().eq("id", kit.id);
    setBusy(false);
    if (error) return toast.error("Não foi possível apagar o kit.");
    toast.success("Kit apagado.");
    load();
  }

  function startEditKit(kit: KitRow) {
    setEditingKitId(kit.id);
    setEditDiscount(String(kit.kit_discount_pct));
    setEditUnits(String(kit.kit_units));
    setEditName(kit.name);
  }

  async function saveKit(kit: KitRow) {
    const pct = Number(editDiscount.replace(",", ".")) || 0;
    if (!Number.isFinite(pct) || pct < 0 || pct >= 100) {
      toast.error("O desconto deve ser entre 0% e 99%.");
      return;
    }
    const n = Number(editUnits);
    if (!Number.isInteger(n) || n < 2) {
      toast.error("Informe quantas unidades o kit tem (2 ou mais).");
      return;
    }
    if (!editName.trim()) {
      toast.error("Dê um nome ao kit (ex.: 15 unid).");
      return;
    }
    setBusy(true);
    // O banco recalcula preço, estoque, custo e peso quando as unidades mudam (trigger kit_recalc_price_on_change e product_variants_kit_units_recalc).
    const { error } = await supabase
      .from("product_variants")
      .update({ kit_discount_pct: pct, kit_units: n, name: editName.trim() })
      .eq("id", kit.id);
    setBusy(false);
    if (error) {
      toast.error(error.message.includes("pedidos aguardando pagamento") ? "Este kit tem pedidos aguardando pagamento. Altere as unidades depois que forem pagos ou cancelados." : "Não foi possível salvar o kit.");
      return;
    }
    toast.success("Kit atualizado.");
    setEditingKitId(null);
    load();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Variação com kit</DialogTitle>
          <DialogDescription>
            Um kit vende várias unidades da variação base. Cada venda do kit debita o número de unidades
            do estoque da base. Ex.: base com 14 unidades e kit de 15: o kit fica indisponível.
          </DialogDescription>
        </DialogHeader>

        {kits.length > 0 ? (
          <div className="space-y-2">
            <p className="text-sm font-medium">Kits deste produto</p>
            {kits.map((kit) => (
              <div key={kit.id} className="flex items-center justify-between gap-3 rounded-md border p-2 text-sm">
                {editingKitId === kit.id ? (
                  <div className="flex flex-1 flex-wrap items-center gap-2">
                    <Input
                      className="h-8 w-40"
                      aria-label={`Nome do kit ${kit.name}`}
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                    />
                    <span>unid.</span>
                    <Input
                      className="h-8 w-16"
                      inputMode="numeric"
                      aria-label={`Unidades do kit ${kit.name}`}
                      value={editUnits}
                      onChange={(e) => setEditUnits(e.target.value.replace(/\D/g, ""))}
                    />
                    <span>desconto (%)</span>
                    <Input
                      className="h-8 w-20"
                      inputMode="decimal"
                      aria-label={`Novo desconto do kit ${kit.name}`}
                      value={editDiscount}
                      onChange={(e) => setEditDiscount(e.target.value.replace(/[^0-9.,]/g, ""))}
                    />
                    <Button type="button" size="sm" disabled={busy} onClick={() => saveKit(kit)}>
                      Salvar
                    </Button>
                    <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => setEditingKitId(null)}>
                      Cancelar
                    </Button>
                  </div>
                ) : (
                  <span>
                    {kit.name} · {kit.kit_units} un. da base{kit.kit_discount_pct > 0 ? ` · desconto ${kit.kit_discount_pct}%` : ""} · {formatCentsToBRL(kit.price_cents)} · disponível:{" "}
                    {kit.stock_quantity}
                  </span>
                )}
                {editingKitId === kit.id ? null : (
                  <div className="flex shrink-0 items-center">
                    <Button type="button" variant="ghost" size="icon" disabled={busy} onClick={() => startEditKit(kit)} aria-label={`Editar kit ${kit.name}`}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button type="button" variant="ghost" size="icon" disabled={busy} onClick={() => removeKit(kit)} aria-label={`Apagar kit ${kit.name}`}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : null}

        {bases.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Cadastre primeiro a variação base (ex.: "1 unid") para criar um kit.
          </p>
        ) : (
          <div className="grid gap-3">
            <div className="space-y-1">
              <Label htmlFor="kit-base">Variação base</Label>
              <select
                id="kit-base"
                className="h-10 w-full rounded-md border bg-white px-3 text-sm"
                value={baseId}
                onChange={(e) => setBaseId(e.target.value)}
              >
                <option value="">Escolha...</option>
                {bases.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} · {formatCentsToBRL(b.price_cents)} · estoque {b.stock_quantity}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="kit-units">Unidades no kit</Label>
                <Input id="kit-units" inputMode="numeric" placeholder="15" value={units} onChange={(e) => setUnits(e.target.value.replace(/\D/g, ""))} />
              </div>
            </div>
            <div className="space-y-1">
              <Label htmlFor="kit-discount">Desconto do kit (%)</Label>
              <Input id="kit-discount" inputMode="decimal" placeholder="0" value={discount} onChange={(e) => setDiscount(e.target.value.replace(/[^0-9.,]/g, ""))} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="kit-name">Nome da variação</Label>
              <Input
                id="kit-name"
                placeholder={baseIsSecondary ? `${selectedBase!.name.trim()} · 15 unid` : "15 unid"}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              {baseIsSecondary ? (
                <p className="text-xs text-muted-foreground">
                  A base é uma variação secundária: inclua o nome dela (ex.: "{selectedBase!.name.trim()} · 15 unid"), para o cliente saber de qual tamanho é o kit.
                </p>
              ) : null}
            </div>
            {baseId && Number(units) >= 2 ? (
              <p className="rounded-md bg-muted/50 p-2 text-sm">
                Preço do kit: {formatCentsToBRL(kitPriceCents((bases.find((b) => b.id === baseId)?.price_cents ?? 0), Number(units), Number(discount.replace(",", ".")) || 0))}
                <span className="block text-xs text-muted-foreground">
                  Preço da base × {units}, menos o desconto. Acompanha a sincronização do SKU em Precificação.
                </span>
              </p>
            ) : null}
          </div>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
          {bases.length > 0 ? (
            <Button type="button" onClick={createKit} disabled={busy}>
              Criar kit
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
