import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Star, Store } from "lucide-react";
import { toast } from "sonner";

import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { storeLink } from "@/lib/site-urls";

const FUNCTIONS_URL = `${import.meta.env["VITE_SUPABASE_URL"]}/functions/v1`;
const MAX_COMMENT = 500;

export const Route = createFileRoute("/avaliar/$orderId")({
  head: () => ({
    meta: [
      { title: "Avalie sua compra - Alna" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AvaliarPage,
});

type Product = { productId: string; title: string };
type PageStatus = "loading" | "error" | "form" | "done";

function AvaliarPage() {
  const { orderId } = Route.useParams();
  const [status, setStatus] = useState<PageStatus>("loading");
  const [errorText, setErrorText] = useState<string | null>(null);
  const [customerName, setCustomerName] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const resp = await fetch(`${FUNCTIONS_URL}/review-order?orderId=${orderId}`);
        const json = await resp.json();
        if (!resp.ok) {
          setErrorText(json.error ?? "Não encontramos este pedido.");
          setStatus("error");
          return;
        }
        const pending = (json.products as Product[]).filter(
          (p) => !(json.reviewedProductIds as string[]).includes(p.productId),
        );
        setCustomerName(json.customerName ?? null);
        setProducts(pending);
        setStatus(pending.length === 0 ? "done" : "form");
      } catch {
        setErrorText("Não foi possível carregar sua compra agora.");
        setStatus("error");
      }
    }
    load();
  }, [orderId]);

  async function handleSubmit() {
    const reviews = products
      .filter((p) => ratings[p.productId])
      .map((p) => ({
        productId: p.productId,
        rating: ratings[p.productId],
        comment: comments[p.productId] ?? "",
      }));
    if (reviews.length === 0) {
      toast.error("Dê pelo menos uma nota de 1 a 5 estrelas.");
      return;
    }
    setSubmitting(true);
    try {
      const resp = await fetch(`${FUNCTIONS_URL}/review-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, reviews }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        toast.error(json.error ?? "Não foi possível enviar sua avaliação.");
        return;
      }
      setStatus("done");
    } catch {
      toast.error("Não foi possível enviar sua avaliação agora.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <main className="mx-auto max-w-xl px-4 py-10">
        {status === "loading" ? <p className="text-center text-sm text-muted-foreground">Carregando sua compra...</p> : null}

        {status === "error" ? (
          <div className="space-y-4 text-center">
            <p className="text-[#12294f]">{errorText}</p>
            <Button asChild variant="outline">
              <a href={storeLink("/loja")}>Voltar para a loja</a>
            </Button>
          </div>
        ) : null}

        {status === "done" ? (
          <div className="space-y-4 text-center">
            <h1 className="text-xl font-bold text-[#12294f]">Obrigado pela sua avaliação!</h1>
            <p className="text-sm text-muted-foreground">
              Ela aparece na página do produto assim que a gente conferir. Sua opinião ajuda outras pessoas a comprar com segurança.
            </p>
            <Button asChild className="bg-[#15803d] hover:bg-[#15803d]/90">
              <a href={storeLink("/loja")} className="gap-2">
                <Store className="h-4 w-4" /> Voltar para a loja
              </a>
            </Button>
          </div>
        ) : null}

        {status === "form" ? (
          <div className="space-y-6">
            <div>
              <h1 className="text-xl font-bold text-[#12294f]">
                {customerName ? `Como foi sua compra, ${customerName}?` : "Como foi sua compra?"}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Dê uma nota de 1 a 5 estrelas para cada produto e, se quiser, conte um pouco da sua experiência.
              </p>
            </div>

            {products.map((product) => (
              <section key={product.productId} className="space-y-3 rounded-lg border border-[#12294f]/10 p-4">
                <p className="font-semibold text-[#12294f]">{product.title}</p>
                <div className="flex gap-1" role="radiogroup" aria-label={`Nota para ${product.title}`}>
                  {[1, 2, 3, 4, 5].map((value) => {
                    const active = (ratings[product.productId] ?? 0) >= value;
                    return (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={ratings[product.productId] === value}
                        aria-label={`${value} estrela${value > 1 ? "s" : ""}`}
                        onClick={() => setRatings((prev) => ({ ...prev, [product.productId]: value }))}
                        className="p-1"
                      >
                        <Star className={`h-7 w-7 ${active ? "fill-amber-400 text-amber-400" : "text-gray-300"}`} />
                      </button>
                    );
                  })}
                </div>
                <Textarea
                  placeholder="Conte como foi (opcional)"
                  maxLength={MAX_COMMENT}
                  value={comments[product.productId] ?? ""}
                  onChange={(e) => setComments((prev) => ({ ...prev, [product.productId]: e.target.value }))}
                />
              </section>
            ))}

            <Button
              onClick={handleSubmit}
              disabled={submitting}
              className="h-12 w-full bg-[#15803d] text-base font-bold hover:bg-[#15803d]/90"
            >
              {submitting ? "Enviando..." : "Enviar avaliação"}
            </Button>
          </div>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}
