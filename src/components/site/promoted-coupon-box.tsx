import { useQuery } from "@tanstack/react-query";
import { Ticket } from "lucide-react";
import { toast } from "sonner";

import { formatCentsToBRL } from "@/lib/money";
import { AUTO_COUPON_CODE, MAX_COUPONS, useCart } from "@/lib/cart/cart-context";
import { Button } from "@/components/ui/button";

const FUNCTIONS_URL = `${import.meta.env["VITE_SUPABASE_URL"]}/functions/v1`;

type PromotedCoupon = {
  code: string;
  discountPercent: number;
  minOrderCents: number;
  maxUses: number | null;
  remaining: number | null;
};

export function usePromotedCoupon() {
  return useQuery({
    queryKey: ["site", "promoted-coupon"],
    staleTime: 60 * 1000,
    queryFn: async (): Promise<PromotedCoupon | null> => {
      const resp = await fetch(`${FUNCTIONS_URL}/promoted-coupon`);
      if (!resp.ok) return null;
      const json = await resp.json();
      return json.coupon ?? null;
    },
  });
}

// Shows the coupon the admin chose to advertise (Admin > Marketing > Cupons > "Divulgar no site"),
// its condition, and a thermometer of how many uses are left. The numbers are the real ones — the
// box disappears once the coupon has no uses left, so urgency is never invented.
export function PromotedCouponBox({ canApply = false }: { canApply?: boolean }) {
  const { data: coupon } = usePromotedCoupon();
  const { subtotalCents, coupons: appliedCoupons, addCoupon } = useCart();

  if (!coupon) return null;
  // O 5% OFF a partir de R$ 250 é automático: o carrinho mostra essa regra; não há cupom para "usar" aqui.
  if (coupon.code === AUTO_COUPON_CODE) return null;
  if (coupon.remaining !== null && coupon.remaining <= 0) return null;

  const minOrder = coupon.minOrderCents;
  const reached = subtotalCents >= minOrder;
  const applied = appliedCoupons.some((c) => c.code === coupon.code);
  const limitReached = appliedCoupons.length >= MAX_COUPONS;

  return (
    <div className="rounded-lg border border-amber-300 bg-amber-50 p-4">
      <div className="flex items-start gap-2 text-sm text-[#12294f]">
        <Ticket className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <p>
          Compras a partir de <strong>{formatCentsToBRL(minOrder)}</strong>: use o cupom{" "}
          <strong className="font-mono text-[#15803d]">{coupon.code}</strong> e ganhe{" "}
          <strong>{coupon.discountPercent}% de desconto</strong>
          {minOrder > 0 ? <span> além do frete grátis</span> : null}.
        </p>
      </div>

      {canApply ? (
        <div className="mt-3">
          {applied && reached ? (
            <p className="text-sm font-semibold text-[#15803d]">Cupom aplicado neste pedido.</p>
          ) : applied ? (
            <p className="text-sm text-[#12294f]">
              Cupom adicionado, ainda não aplicado. Faltam{" "}
              <strong>{formatCentsToBRL(minOrder - subtotalCents)}</strong> para liberar o desconto.
            </p>
          ) : limitReached ? (
            <p className="text-sm text-[#12294f]">
              Você já tem {MAX_COUPONS} cupons neste pedido. Remova um para usar este.
            </p>
          ) : reached ? (
            <Button
              type="button"
              size="sm"
              className="bg-[#15803d] font-bold hover:bg-[#15803d]/90"
              onClick={() => {
                addCoupon({
                  code: coupon.code,
                  discountPercent: coupon.discountPercent,
                  minOrderCents: minOrder,
                });
                toast.success("Cupom aplicado!");
              }}
            >
              Aplicar cupom {coupon.code}
            </Button>
          ) : (
            <p className="text-sm text-[#12294f]">
              Faltam <strong>{formatCentsToBRL(minOrder - subtotalCents)}</strong> para liberar o
              cupom.
            </p>
          )}
        </div>
      ) : null}
    </div>
  );
}
