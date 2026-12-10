import { MessageCircle } from "lucide-react";

import { formatCentsToBRL } from "@/lib/money";
import { QUANTITY_COUPON_CODE, type QuantityOptionView } from "@/lib/quantity-options";

// Opções de compra em quantidade na página do produto. Os selos e o preço vêm de
// buildQuantityOptionViews (lib/quantity-options.ts), nunca de texto fixo do produto.
export function QuantityOptionsPicker({
  views,
  selectedUnits,
  onSelect,
  whatsappHref,
}: {
  views: QuantityOptionView[];
  selectedUnits: number;
  onSelect: (units: number) => void;
  whatsappHref: (view: QuantityOptionView) => string;
}) {
  if (views.length === 0) return null;

  return (
    <div className="mt-5">
      <p className="text-sm font-semibold text-[#12294f]">Compre em quantidade</p>
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {views.map((view) => {
          const selected = view.units === selectedUnits;
          return (
            <div
              key={view.units}
              className={[
                "rounded-lg border p-3",
                selected ? "border-[#12294f] bg-[#12294f]/5" : "border-[#12294f]/15 bg-white",
                view.highlight ? "ring-2 ring-[#15803d]/60" : "",
              ].join(" ")}
            >
              <button
                type="button"
                disabled={!view.available}
                onClick={() => onSelect(view.units)}
                aria-pressed={selected}
                className="flex w-full flex-col items-start gap-1 text-left disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#12294f]">{view.units} unidades</span>
                  <span className="text-sm font-bold text-[#12294f]">
                    {formatCentsToBRL(view.totalCents)}
                  </span>
                </span>
                <span className="text-xs text-muted-foreground">
                  {formatCentsToBRL(view.unitCents)} cada unidade
                </span>
                {!view.available ? (
                  <span className="text-xs font-semibold text-destructive">
                    Sem estoque para {view.units} unidades
                  </span>
                ) : null}
              </button>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {view.highlight ? (
                  <span className="rounded-full bg-[#15803d] px-2 py-0.5 text-[10px] font-bold text-white">
                    Primeira com frete grátis
                  </span>
                ) : null}
                {view.freeShipping ? (
                  <span className="rounded-full border border-[#15803d] px-2 py-0.5 text-[10px] font-bold text-[#15803d]">
                    Frete grátis
                  </span>
                ) : null}
                {view.couponOff ? (
                  <span className="rounded-full border border-[#12294f] px-2 py-0.5 text-[10px] font-bold text-[#12294f]">
                    5% OFF com cupom {QUANTITY_COUPON_CODE}
                  </span>
                ) : null}
              </div>

              {view.quoteOnWhatsapp ? (
                <a
                  href={whatsappHref(view)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-md border-2 border-[#15803d] bg-white px-3 py-2 text-xs font-bold text-[#15803d] hover:bg-[#15803d]/5"
                >
                  <MessageCircle className="h-4 w-4" />
                  Cotar no WhatsApp
                </a>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
