import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

type QuantityOption = { id: string; units: number; active: boolean };

// Cadastro manual das opções de quantidade de UM produto (ex.: 10, 25, 50 unidades).
// Nada é criado automaticamente: a lista começa vazia e a função começa desligada.
// Preço não é cadastrado aqui: o site calcula N × preço unitário da cor/tamanho escolhido.
export function QuantityOptionsAdmin({ productId }: { productId: string }) {
  const [enabled, setEnabled] = useState(false);
  const [options, setOptions] = useState<QuantityOption[]>([]);
  const [units, setUnits] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  async function load() {
    setLoading(true);
    const [{ data: product, error: productError }, { data: rows, error: rowsError }] = await Promise.all([
      supabase.from("products").select("quantity_options_enabled").eq("id", productId).maybeSingle(),
      supabase
        .from("product_quantity_options")
        .select("id, units, active")
        .eq("product_id", productId)
        .order("units"),
    ]);
    if (productError || rowsError) {
      toast.error("Não foi possível carregar as opções de quantidade.");
    }
    setEnabled(Boolean(product?.quantity_options_enabled));
    setOptions((rows ?? []) as QuantityOption[]);
    setLoading(false);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  async function toggleProduct(next: boolean) {
    setBusy(true);
    const { error } = await supabase
      .from("products")
      .update({ quantity_options_enabled: next })
      .eq("id", productId);
    setBusy(false);
    if (error) return toast.error("Não foi possível alterar a função do produto.");
    setEnabled(next);
    toast.success(next ? "Opções de quantidade ligadas neste produto." : "Opções de quantidade desligadas.");
  }

  async function addOption() {
    const value = Number(units);
    if (!Number.isInteger(value) || value < 1) {
      return toast.error("Informe um número inteiro de unidades (1 ou mais).");
    }
    if (options.some((o) => o.units === value)) {
      return toast.error(`Já existe uma opção de ${value} unidades neste produto.`);
    }
    setBusy(true);
    const { error } = await supabase
      .from("product_quantity_options")
      .insert({ product_id: productId, units: value, active: true });
    setBusy(false);
    if (error) return toast.error("Não foi possível salvar a opção.");
    setUnits("");
    toast.success(`Opção de ${value} unidades salva.`);
    load();
  }

  async function toggleOption(option: QuantityOption, next: boolean) {
    setBusy(true);
    const { error } = await supabase
      .from("product_quantity_options")
      .update({ active: next })
      .eq("id", option.id);
    setBusy(false);
    if (error) return toast.error("Não foi possível alterar a opção.");
    setOptions((prev) => prev.map((o) => (o.id === option.id ? { ...o, active: next } : o)));
  }

  async function removeOption(option: QuantityOption) {
    if (!window.confirm(`Apagar a opção de ${option.units} unidades? Isso não pode ser desfeito.`)) return;
    setBusy(true);
    const { error } = await supabase.from("product_quantity_options").delete().eq("id", option.id);
    setBusy(false);
    if (error) return toast.error("Não foi possível apagar a opção.");
    setOptions((prev) => prev.filter((o) => o.id !== option.id));
    toast.success("Opção apagada.");
  }

  return (
    <Card className="mt-8">
      <CardHeader>
        <CardTitle>Opções de quantidade</CardTitle>
        <CardDescription>
          Compra em quantidade deste produto (ex.: 10, 25 ou 50 unidades). O preço é calculado sozinho:
          quantidade × preço unitário da cor/tamanho escolhido. Nada aparece na loja enquanto a função
          estiver desligada.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {loading ? (
          <p className="text-sm text-muted-foreground">Carregando...</p>
        ) : (
          <>
            <div className="flex items-center justify-between gap-4 rounded-md border p-3">
              <div>
                <p className="text-sm font-medium">Ligar opções de quantidade neste produto</p>
                <p className="text-xs text-muted-foreground">
                  Desligado: a loja não mostra as opções, mesmo que existam.
                </p>
              </div>
              <Switch
                checked={enabled}
                disabled={busy}
                onCheckedChange={(checked) => toggleProduct(checked)}
                aria-label="Ligar opções de quantidade neste produto"
              />
            </div>

            <div className="space-y-2">
              {options.length === 0 ? (
                <p className="text-sm text-muted-foreground">Nenhuma opção cadastrada.</p>
              ) : (
                options.map((option) => (
                  <div
                    key={option.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-md border p-3"
                  >
                    <p className="text-sm font-medium">{option.units} unidades</p>
                    <div className="flex items-center gap-3">
                      <Label className="flex items-center gap-2 text-xs">
                        <Switch
                          checked={option.active}
                          disabled={busy}
                          onCheckedChange={(checked) => toggleOption(option, checked)}
                          aria-label={`Ativar opção de ${option.units} unidades`}
                        />
                        Ativa
                      </Label>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={busy}
                        onClick={() => removeOption(option)}
                        aria-label={`Apagar opção de ${option.units} unidades`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="flex flex-wrap items-end gap-3">
              <div className="space-y-1">
                <Label htmlFor="qty-option-units">Quantidade de unidades</Label>
                <Input
                  id="qty-option-units"
                  inputMode="numeric"
                  placeholder="Ex.: 25"
                  value={units}
                  onChange={(e) => setUnits(e.target.value.replace(/\D/g, ""))}
                  className="w-40"
                />
              </div>
              <Button type="button" onClick={addOption} disabled={busy || !units}>
                Adicionar opção
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
