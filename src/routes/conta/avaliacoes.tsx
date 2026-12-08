import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { CustomerShell } from "@/components/customer/customer-shell";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

const FUNCTIONS_URL = `${import.meta.env["VITE_SUPABASE_URL"]}/functions/v1`;
const MAX_COMMENT = 500;

export const Route = createFileRoute("/conta/avaliacoes")({
  head: () => ({
    meta: [{ name: "robots", content: "noindex, nofollow" }],
  }),
  component: MinhasAvaliacoesPage,
});

type DeliveredOrder = { id: string; delivered_at: string };
type Product = { productId: string; title: string };
type OrderReviews = { products: Product[]; reviewedProductIds: string[] };

function MinhasAvaliacoesPage() {
  const [orders, setOrders] = useState<DeliveredOrder[]>([]);
  const [loading, setLoading] = useState(true);
  // Products and review status of each delivered order, read from the same public endpoint as /avaliar.
  const [reviews, setReviews] = useState<Record<string, OrderReviews>>({});
  // Keys are `${orderId}:${productId}`, so an order's ratings never mix with another order's.
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [submittingOrder, setSubmittingOrder] = useState<string | null>(null);

  async function loadReviews(orderId: string) {
    const resp = await fetch(`${FUNCTIONS_URL}/review-order?orderId=${orderId}`);
    if (!resp.ok) return;
    const json = await resp.json();
    setReviews((prev) => ({
      ...prev,
      [orderId]: {
        products: (json.products ?? []) as Product[],
        reviewedProductIds: (json.reviewedProductIds ?? []) as string[],
      },
    }));
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      // RLS limits this to the logged-in customer's own orders.
      const { data } = await supabase
        .from("orders")
        .select("id, delivered_at")
        .not("delivered_at", "is", null)
        .order("delivered_at", { ascending: false });
      if (cancelled) return;
      const list = (data ?? []) as DeliveredOrder[];
      setOrders(list);
      setLoading(false);
      await Promise.all(list.map((o) => loadReviews(o.id).catch(() => undefined)));
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(orderId: string) {
    const data = reviews[orderId];
    if (!data) return;
    const reviewed = new Set(data.reviewedProductIds);
    const payload = data.products
      .filter((p) => !reviewed.has(p.productId) && ratings[`${orderId}:${p.productId}`])
      .map((p) => ({
        productId: p.productId,
        rating: ratings[`${orderId}:${p.productId}`],
        comment: comments[`${orderId}:${p.productId}`] ?? "",
      }));
    if (payload.length === 0) {
      toast.error("Dê pelo menos uma nota de 1 a 5 estrelas.");
      return;
    }
    setSubmittingOrder(orderId);
    try {
      const resp = await fetch(`${FUNCTIONS_URL}/review-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, reviews: payload }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        toast.error(json.error ?? "Não foi possível enviar sua avaliação.");
        return;
      }
      toast.success("Obrigado pela sua avaliação!");
      await loadReviews(orderId);
    } catch {
      toast.error("Não foi possível enviar sua avaliação agora.");
    } finally {
      setSubmittingOrder(null);
    }
  }

  return (
    <CustomerShell>
      {loading ? (
        <p className="text-sm text-muted-foreground">Carregando...</p>
      ) : orders.length === 0 ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
          Quando um pedido for entregue, você poderá avaliar os produtos aqui.
        </div>
      ) : (
        <div className="space-y-6">
          {orders.map((order) => {
            const data = reviews[order.id];
            const reviewed = new Set(data?.reviewedProductIds ?? []);
            const pending = (data?.products ?? []).filter((p) => !reviewed.has(p.productId));
            return (
              <section key={order.id} className="space-y-4 rounded-lg border border-[#12294f]/10 p-4">
                <div>
                  <p className="font-semibold text-[#12294f]">Pedido #{order.id.slice(0, 8)}</p>
                  <p className="text-xs text-muted-foreground">
                    Entregue em {new Date(order.delivered_at).toLocaleDateString("pt-BR")}
                  </p>
                </div>

                {!data ? (
                  <p className="text-sm text-muted-foreground">Carregando produtos...</p>
                ) : data.products.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Este pedido não tem produtos para avaliar.</p>
                ) : (
                  <div className="space-y-4">
                    {data.products.map((product) => {
                      if (reviewed.has(product.productId)) {
                        return (
                          <div key={product.productId} className="flex items-center justify-between text-sm">
                            <span className="text-[#12294f]">{product.title}</span>
                            <span className="font-medium text-[#15803d]">Avaliado ✓</span>
                          </div>
                        );
                      }
                      const key = `${order.id}:${product.productId}`;
                      return (
                        <div key={product.productId} className="space-y-2">
                          <p className="text-sm font-semibold text-[#12294f]">{product.title}</p>
                          <div className="flex gap-1" role="radiogroup" aria-label={`Nota para ${product.title}`}>
                            {[1, 2, 3, 4, 5].map((value) => {
                              const active = (ratings[key] ?? 0) >= value;
                              return (
                                <button
                                  key={value}
                                  type="button"
                                  role="radio"
                                  aria-checked={ratings[key] === value}
                                  aria-label={`${value} estrela${value > 1 ? "s" : ""}`}
                                  onClick={() => setRatings((prev) => ({ ...prev, [key]: value }))}
                                  className="p-1"
                                >
                                  <Star className={`h-6 w-6 ${active ? "fill-amber-400 text-amber-400" : "text-gray-300"}`} />
                                </button>
                              );
                            })}
                          </div>
                          <Textarea
                            placeholder="Conte como foi (opcional)"
                            maxLength={MAX_COMMENT}
                            value={comments[key] ?? ""}
                            onChange={(e) => setComments((prev) => ({ ...prev, [key]: e.target.value }))}
                          />
                        </div>
                      );
                    })}

                    {pending.length > 0 ? (
                      <Button
                        onClick={() => handleSubmit(order.id)}
                        disabled={submittingOrder === order.id}
                        className="w-full bg-[#15803d] font-bold hover:bg-[#15803d]/90"
                      >
                        {submittingOrder === order.id ? "Enviando..." : "Enviar avaliações deste pedido"}
                      </Button>
                    ) : null}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </CustomerShell>
  );
}
