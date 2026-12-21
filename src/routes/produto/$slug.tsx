import { useEffect, useMemo, useRef, useState } from "react";
import { Await, createFileRoute, Link, notFound, redirect } from "@tanstack/react-router";
import { Maximize2, Minus, Play, Plus, ShieldCheck, Star, Truck, Undo2 } from "lucide-react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import { formatCentsToBRL } from "@/lib/money";
import { sellableVariants } from "@/lib/variants";
import { cheapestBuyable, hasPricierBuyable } from "@/lib/search/product-search";
import { kitDisplay } from "@/lib/variant-kits";
import { QUANTITY_COUPON_MIN_CENTS } from "@/lib/quantity-options";
import { useCart } from "@/lib/cart/cart-context";
import { trackMeta } from "@/lib/analytics/meta-events";
import { metaContentId } from "@/lib/analytics/meta-rules";
import { getSavedCheckoutInfo, saveCheckoutInfo } from "@/lib/checkout/saved-info";
import { fetchShippingQuote, onlyDigits } from "@/lib/shipping/quote";
import { RestockNotifyBox } from "@/components/site/restock-notify-box";
import { QuantityOptionsPicker } from "@/components/site/quantity-options-picker";
import { useSiteSettings } from "@/lib/site-data";
import { useStoreInfo } from "@/lib/store-info";
import { freeShippingFrom } from "@/lib/free-shipping-setting";
import { buildQuantityOptionViews } from "@/lib/quantity-options";
import { SiteHeader } from "@/components/site/site-header";
import { HeaderSearch } from "@/components/site/header-search";
import { FreeShippingBanner, VerCarrinhoButton } from "@/components/site/free-shipping-progress";
import { SiteFooter } from "@/components/site/site-footer";
import { Reveal } from "@/components/site/reveal";
import { Skeleton } from "@/components/ui/skeleton";
import { SITE_URL as HOME_URL } from "@/lib/site-urls";
import { RETURN_POLICY } from "@/lib/return-policy";
import { plainText } from "@/lib/plain-text";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

const SITE_URL = "https://store.alna.sale";
// Both the admin's low-stock e-mail and this customer-facing urgency message use the same
// threshold — see supabase/migrations/20260928000000_stock_alerts_and_restock_notify.sql.
const LOW_STOCK_CUSTOMER_THRESHOLD = 10;
// Produtos retirados da loja cujo endereço antigo segue indexado: 301 para a categoria de origem.
// Toalha Paris retirada em 12/12/2026 (pedido do dono).
const REMOVED_PRODUCT_CATEGORY: Record<string, string> = {
  "toalha-paris-270g-68x140": "toalhas",
};

type MediaItem = { kind: "image"; image: ImageRow } | { kind: "video" };
type ImageRow = { id: string; storage_path: string; alt_text: string; position: number };
type VariantRow = {
  id: string;
  name: string;
  price_cents: number;
  compare_at_price_cents: number | null;
  sku: string | null;
  stock_quantity: number;
  parent_variant_id?: string | null;
  cover_image_path?: string | null;
  kit_of_variant_id?: string | null;
  kit_units?: number | null;
};
type ReviewRow = {
  id: string;
  author_name: string;
  rating: number;
  comment: string | null;
  created_at: string;
};
type RelatedRow = {
  id: string;
  title: string;
  slug: string;
  product_images: { storage_path: string; alt_text: string; position: number }[];
  product_variants: {
    id: string;
    name: string;
    sku: string | null;
    parent_variant_id: string | null;
    price_cents: number;
    compare_at_price_cents: number | null;
    cost_cents: number | null;
    stock_quantity: number;
  }[];
};

type ProductExtras = { related: RelatedRow[]; reviews: ReviewRow[] };

// Reviews and related products are secondary: the product itself (needed for the title, photo and
// price in the HTML) is awaited by the loader, while these stream in afterwards in their own blocks.
async function fetchExtras(productId: string, categoryId: string | null): Promise<ProductExtras> {
  try {
    const [{ data: related }, { data: reviews }] = await Promise.all([
      supabase
        .from("products")
        .select(
          `id, title, slug,
           product_images(storage_path, alt_text, position),
           product_variants(id, name, sku, parent_variant_id, price_cents, compare_at_price_cents, cost_cents, stock_quantity)`,
        )
        .eq("category_id", categoryId ?? "")
        .eq("status", "published")
        .neq("id", productId)
        .limit(4),
      supabase
        .from("product_reviews")
        .select("id, author_name, rating, comment, created_at")
        .eq("product_id", productId)
        .eq("approved", true)
        .order("created_at", { ascending: false }),
    ]);
    return { related: (related ?? []) as RelatedRow[], reviews: (reviews ?? []) as ReviewRow[] };
  } catch (error) {
    console.error("[produto] extras indisponíveis", error);
    return { related: [], reviews: [] };
  }
}

type VideoEmbed = {
  url: string;
  /** YouTube Shorts are portrait (9:16), everything else is 16:9. */
  vertical: boolean;
  /** Picture shown on the gallery thumbnail (our own cover; for old YouTube links, YouTube's frame). */
  thumbnailUrl: string | null;
  /** True when it is a video file from our own storage (plays in a plain <video>, no third-party player). */
  file?: boolean;
};

const youtubeThumbnail = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;

/** The same embed address, asking the player to start as soon as it loads (the customer just clicked it). */
function withAutoplay(embedUrl: string) {
  return `${embedUrl}${embedUrl.includes("?") ? "&" : "?"}autoplay=1&rel=0&playsinline=1`;
}

function toEmbedUrl(url: string): VideoEmbed | null {
  try {
    const u = new URL(url);
    if (/\.(mp4|webm)$/i.test(u.pathname)) {
      return { url, vertical: false, thumbnailUrl: null, file: true };
    }
    const isYoutube = u.hostname === "youtube.com" || u.hostname.endsWith(".youtube.com");
    if (isYoutube) {
      if (u.searchParams.get("v")) {
        const id = u.searchParams.get("v") as string;
        return {
          url: `https://www.youtube.com/embed/${id}`,
          vertical: false,
          thumbnailUrl: youtubeThumbnail(id),
        };
      }
      // youtube.com/shorts/ID (vertical video), /live/ID and /embed/ID
      const [kind, id] = u.pathname.split("/").filter(Boolean);
      if (id && (kind === "shorts" || kind === "live" || kind === "embed")) {
        return {
          url: `https://www.youtube.com/embed/${id}`,
          vertical: kind === "shorts",
          thumbnailUrl: youtubeThumbnail(id),
        };
      }
      return null;
    }
    if (u.hostname === "youtu.be") {
      const id = u.pathname.split("/").filter(Boolean)[0];
      return id
        ? {
            url: `https://www.youtube.com/embed/${id}`,
            vertical: false,
            thumbnailUrl: youtubeThumbnail(id),
          }
        : null;
    }
    if (u.hostname.includes("vimeo.com")) {
      const id = u.pathname.split("/").filter(Boolean).pop();
      return id
        ? { url: `https://player.vimeo.com/video/${id}`, vertical: false, thumbnailUrl: null }
        : null;
    }
    return null;
  } catch {
    return null;
  }
}

// Friendly 404 for a removed or mistyped product: the header search and a link back to the store.
function ProductNotFound() {
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <p className="text-sm font-semibold text-[#12294f]/70">Erro 404</p>
        <h1 className="mt-2 text-2xl font-bold text-[#12294f]">Produto não encontrado</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Esse produto pode ter sido removido ou o link está incorreto.
        </p>
        <div className="mx-auto mt-6 flex max-w-md justify-center">
          <HeaderSearch />
        </div>
        <Link
          to="/loja"
          search={{ categoria: undefined }}
          className="mt-6 inline-flex items-center justify-center rounded-md bg-[#12294f] px-5 py-3 text-sm font-bold text-white hover:bg-[#12294f]/90"
        >
          Ver todos os produtos
        </Link>
      </div>
      <SiteFooter />
    </div>
  );
}

export const Route = createFileRoute("/produto/$slug")({
  notFoundComponent: ProductNotFound,
  // ?variante=<id>: vem da busca. Abre o produto já com essa variação selecionada.
  validateSearch: (search: Record<string, unknown>): { variante?: string } =>
    typeof search["variante"] === "string" && search["variante"]
      ? { variante: search["variante"] }
      : {},
  loader: async ({ params }) => {
    const { data: product, error: productError } = await supabase
      .from("products")
      .select(
        `id, title, slug, description, video_url, video_poster_url, seo_title, seo_description, focus_keyword,
         category_id,
         categories(name, slug),
         product_images(id, storage_path, alt_text, position),
         quantity_options_enabled,
         product_quantity_options(id, units, active),
         product_variants(id, name, price_cents, compare_at_price_cents, sku, stock_quantity, gtin_ean, parent_variant_id, cover_image_path, kit_of_variant_id, kit_units)`,
      )
      .eq("slug", params.slug)
      .eq("status", "published")
      .maybeSingle();

    // A database failure is not "product missing": let the error page handle it (never a false 404).
    if (productError) throw productError;

    if (!product) {
      // An old address (the product's slug was changed): send visitors, Google and old links to the current one.
      const { data: moved } = await supabase
        .from("product_slug_redirects")
        .select("products(slug, status)")
        .eq("old_slug", params.slug)
        .maybeSingle();
      const target = Array.isArray(moved?.products) ? moved?.products[0] : moved?.products;
      if (target?.slug && target.status === "published" && target.slug !== params.slug) {
        throw redirect({ to: "/produto/$slug", params: { slug: target.slug }, statusCode: 301 });
      }
      // Produto retirado da loja com endereço ainda indexado: 301 para a categoria (não é 404).
      const removedCategory = REMOVED_PRODUCT_CATEGORY[params.slug];
      if (removedCategory) {
        throw redirect({
          to: "/loja/$categoria",
          params: { categoria: removedCategory },
          statusCode: 301,
        });
      }
      // Product removed or never existed: a real 404 (not a 200 page), so Google drops the address.
      throw notFound();
    }

    // Started now, but not awaited: the response does not wait for reviews or related products.
    return { product, extras: fetchExtras(product.id, product.category_id) };
  },
  head: ({ loaderData }) => {
    const product = loaderData?.product;
    if (!product) {
      return { meta: [{ title: "Produto não encontrado - ALNA" }] };
    }

    const images = [...(product.product_images ?? [])].sort((a, b) => a.position - b.position);
    const thumbnail = images[0]
      ? supabase.storage.from("product-media").getPublicUrl(images[0].storage_path).data.publicUrl
      : undefined;
    const variants = sellableVariants(product.product_variants ?? []);
    const name = product.title.trim();
    const title = (product.seo_title || product.title).trim();
    const description =
      product.seo_description?.trim() || plainText(product.description, 160) || `${name} - ALNA`;
    const url = `${SITE_URL}/produto/${product.slug}`;
    const imageUrls = images.map(
      (image) =>
        supabase.storage.from("product-media").getPublicUrl(image.storage_path).data.publicUrl,
    );
    // Only a well-formed GTIN/EAN (8, 12, 13 or 14 digits) is published; otherwise Google is told the
    // product has none instead of receiving a bad code.
    const gtin = variants
      .map((v) => v.gtin_ean?.trim())
      .find((g) => g && /^(\d{8}|\d{12,14})$/.test(g));

    return {
      meta: [
        { title: `${title} | ALNA` },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "product" },
        { property: "og:url", content: url },
        ...(thumbnail ? [{ property: "og:image", content: thumbnail }] : []),
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Product",
            name,
            description: plainText(product.description) || undefined,
            image: imageUrls.length ? imageUrls : undefined,
            sku: variants[0]?.sku,
            mpn: variants[0]?.sku,
            ...(gtin ? { gtin } : {}),
            brand: { "@type": "Brand", name: "ALNA" },
            ...(product.categories?.name ? { category: product.categories.name } : {}),
            // One offer per variant, each with its own SKU, price and stock.
            offers: variants.map((v) => ({
              "@type": "Offer",
              sku: v.sku,
              url,
              priceCurrency: "BRL",
              price: (v.price_cents / 100).toFixed(2),
              availability:
                v.stock_quantity > 0
                  ? "https://schema.org/InStock"
                  : "https://schema.org/OutOfStock",
              itemCondition: "https://schema.org/NewCondition",
              hasMerchantReturnPolicy: RETURN_POLICY,
            })),
          }),
        },
      ],
    };
  },
  component: ProdutoPage,
});

function RelatedProductCard({ product }: { product: RelatedRow }) {
  const images = [...(product.product_images ?? [])].sort((a, b) => a.position - b.position);
  const thumbnail = images[0];
  // Mesmo preço da grade e da busca: a variação comprável mais barata.
  const variants = sellableVariants(product.product_variants ?? []);
  const cheapest =
    cheapestBuyable(product.product_variants ?? []) ??
    variants.reduce<(typeof variants)[number] | null>((min, v) => {
      if (!min || v.price_cents < min.price_cents) return v;
      return min;
    }, null);
  const thumbnailUrl = thumbnail
    ? supabase.storage.from("product-media").getPublicUrl(thumbnail.storage_path).data.publicUrl
    : null;

  return (
    <Link
      to="/produto/$slug"
      params={{ slug: product.slug }}
      className="block overflow-hidden rounded-xl border border-[#12294f]/10 bg-white shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="aspect-square bg-[#fcfbf8]">
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={thumbnail?.alt_text ?? product.title}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs text-muted-foreground">
            Sem foto
          </div>
        )}
      </div>
      <div className="p-3">
        <p className="line-clamp-2 min-h-[2.5rem] text-xs font-medium text-[#12294f]">
          {product.title}
        </p>
        <p className="mt-2 text-sm font-bold text-[#12294f]">
          {hasPricierBuyable(product.product_variants ?? []) ? "a partir de " : ""}
          {formatCentsToBRL(cheapest?.price_cents ?? 0)}
        </p>
      </div>
    </Link>
  );
}

function RatingSummary({ extras }: { extras: Promise<ProductExtras> }) {
  return (
    <Await promise={extras} fallback={<Skeleton className="mt-2 h-5 w-40" />}>
      {({ reviews }) => {
        if (reviews.length === 0) {
          return <p className="mt-2 text-sm text-muted-foreground">Ainda sem avaliações</p>;
        }
        const average = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
        return (
          <div className="reveal mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
            <div className="flex text-[#f5a623]">
              {[1, 2, 3, 4, 5].map((n) => (
                <Star
                  key={n}
                  className="h-4 w-4"
                  fill={n <= Math.round(average) ? "currentColor" : "none"}
                />
              ))}
            </div>
            <span>
              {average.toFixed(1)} ({reviews.length}{" "}
              {reviews.length === 1 ? "avaliação" : "avaliações"})
            </span>
          </div>
        );
      }}
    </Await>
  );
}

function ReviewsSection({ extras }: { extras: Promise<ProductExtras> }) {
  return (
    <Await promise={extras} fallback={null}>
      {({ reviews }) => (
        <section className="border-t bg-[#fcfbf8] py-12">
          <div className="mx-auto max-w-4xl px-4">
            <h2 className="text-lg font-bold text-[#12294f]">Avaliações de quem comprou</h2>
            {reviews.length === 0 ? (
              <p className="mt-5 text-sm text-muted-foreground">
                Ainda sem avaliações para este produto.
              </p>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">
                Média {(reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)}{" "}
                de 5 · {reviews.length} {reviews.length === 1 ? "avaliação" : "avaliações"}
              </p>
            )}
            <div className="mt-5 space-y-4">
              {reviews.map((review, index) => (
                <Reveal key={review.id} index={index}>
                  <div className="rounded-lg border border-[#12294f]/10 p-4">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-[#12294f]">{review.author_name}</p>
                      <div className="flex text-[#f5a623]">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star
                            key={n}
                            className="h-3.5 w-3.5"
                            fill={n <= review.rating ? "currentColor" : "none"}
                          />
                        ))}
                      </div>
                    </div>
                    {review.comment ? (
                      <p className="mt-2 text-sm text-muted-foreground">{review.comment}</p>
                    ) : null}
                  </div>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}
    </Await>
  );
}

function RelatedSection({ extras }: { extras: Promise<ProductExtras> }) {
  return (
    <Await
      promise={extras}
      fallback={
        <section className="border-t bg-[#fcfbf8] py-12" aria-busy="true">
          <div className="mx-auto max-w-6xl px-4">
            <Skeleton className="h-5 w-48" />
            <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="overflow-hidden rounded-xl border border-[#12294f]/10 bg-white"
                >
                  <Skeleton className="aspect-square w-full rounded-none" />
                  <div className="space-y-2 p-3">
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-4 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      }
    >
      {({ related }) =>
        related.length > 0 ? (
          <section className="border-t bg-[#fcfbf8] py-12">
            <div className="mx-auto max-w-6xl px-4">
              <h2 className="reveal text-lg font-bold text-[#12294f]">Produtos relacionados</h2>
              <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
                {related.map((item, index) => (
                  <Reveal key={item.id} index={index}>
                    <RelatedProductCard product={item} />
                  </Reveal>
                ))}
              </div>
            </div>
          </section>
        ) : null
      }
    </Await>
  );
}

// Selo "Frete grátis" dentro do botão da variação (preço igual ou acima do limite do site).
function FreeShippingChip() {
  return (
    <span className="rounded-full border border-[#15803d] px-2 py-0.5 text-[10px] font-bold text-[#15803d]">
      Frete grátis
    </span>
  );
}

// Ao trocar de produto sem recarregar a página (link "relacionados"), o TanStack reaproveita o componente e o
// estado da variação do produto anterior ficava órfão: a página abria com nada marcado e total R$ 0,00.
// A chave por slug remonta a página a cada produto, então a seleção inicial é sempre a do produto atual.
// Selo "5% OFF automático" nas opções a partir de R$ 250 (o cupom é aplicado sozinho no carrinho).
function AutoOffChip() {
  return (
    <span className="rounded-full border border-[#12294f] px-2 py-0.5 text-[10px] font-bold text-[#12294f]">
      5% OFF automático
    </span>
  );
}

// Kit (ex.: 10 unidades): preço de cada unidade e economia versus comprar as unidades avulsas.
// Regra (21/12/2026): R$/un só quando o kit é mais barato por unidade que o avulso. Senão, frete grátis
// (se o total atingir o valor de Admin > Envio/Frete) ou só quantidade e total. Nunca R$/un mais caro.
function KitLines({ variant, variants }: { variant: VariantRow; variants: VariantRow[] }) {
  const { data: qtySettings } = useSiteSettings();
  const d = kitDisplay(variant, variants, qtySettings?.free_shipping_threshold_cents ?? null);
  if (!d) return null;
  if (d.mode === "per_unit") {
    return (
      <span className="flex flex-col items-start gap-0.5 text-[11px] text-muted-foreground">
        <span>{formatCentsToBRL(d.unitCents)} cada unidade</span>
        <span className="font-semibold text-[#15803d]">
          Economia de {formatCentsToBRL(d.savingsCents)} ({d.savingsPct}%) vs. unidade avulsa
        </span>
      </span>
    );
  }
  if (d.mode === "free_shipping") {
    return (
      <span className="flex flex-col items-start gap-0.5 text-[11px] text-muted-foreground">
        <span className="font-semibold text-[#15803d]">Frete grátis</span>
        <span>Custo final por peça já com a entrega incluída</span>
      </span>
    );
  }
  return null;
}

function ProdutoPage() {
  const { slug } = Route.useParams();
  return <ProdutoPageContent key={slug} />;
}

function ProdutoPageContent() {
  const store = useStoreInfo();
  const { product, extras } = Route.useLoaderData();
  const requestedVariantId = Route.useSearch().variante;
  const cart = useCart();

  const images = useMemo(
    () =>
      [...(product?.product_images ?? [])].sort((a, b) => a.position - b.position) as ImageRow[],
    [product],
  );
  const variants = (product?.product_variants ?? []) as VariantRow[];
  const sellable = sellableVariants(variants);
  // Primária que tem secundárias: o cliente escolhe a secundária (tamanho), a primária só agrupa (cor).
  // Ordem sempre do menor para o maior preço: a primeira opção é a mais barata, a última a mais cara.
  const byPrice = (a: VariantRow, b: VariantRow) =>
    a.price_cents - b.price_cents || a.name.localeCompare(b.name, "pt-BR");
  const primaryGroups = variants
    .filter((p) => variants.some((c) => c.parent_variant_id === p.id))
    .map((p) => ({
      primary: p,
      children: sellable.filter((c) => c.parent_variant_id === p.id).sort(byPrice),
    }))
    .sort(
      (a, b) =>
        Math.min(...a.children.map((c) => c.price_cents)) -
        Math.min(...b.children.map((c) => c.price_cents)),
    );
  const flatOptions = sellable.filter((v) => !v.parent_variant_id).sort(byPrice);

  const parsedVideo = product?.video_url ? toEmbedUrl(product.video_url) : null;
  // Our own cover image (set in the admin) wins over any automatic thumbnail.
  const video = parsedVideo
    ? { ...parsedVideo, thumbnailUrl: product?.video_poster_url || parsedVideo.thumbnailUrl }
    : null;
  // Gallery: the photos, with the video as the 2nd item (or the last one, when there is a single photo).
  const media = useMemo<MediaItem[]>(() => {
    const items: MediaItem[] = images.map((image) => ({ kind: "image", image }));
    if (video) items.splice(Math.min(1, items.length), 0, { kind: "video" });
    return items;
  }, [images, video]);

  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  // Com 1 só variação não há escolha real — vem pré-selecionada. Com mais de uma, a primeira opção
  // disponível (com estoque) do primeiro grupo já vem marcada; o cliente pode marcar outras, inclusive
  // de outros grupos, e todas vão para o carrinho.
  const firstChoices = primaryGroups.length > 0 ? (primaryGroups[0]?.children ?? []) : flatOptions;
  const preselected = firstChoices.find((v) => v.stock_quantity > 0) ?? firstChoices[0];
  // Variação vinda da busca (?variante=): só vale se for comprável agora.
  const requestedVariant = requestedVariantId
    ? sellable.find((v) => v.id === requestedVariantId && v.stock_quantity > 0)
    : undefined;
  const [selectedVariantIds, setSelectedVariantIds] = useState<string[]>(() => {
    if (requestedVariant) return [requestedVariant.id];
    if (sellable.length === 1 && sellable[0]) return [sellable[0].id];
    return preselected ? [preselected.id] : [];
  });
  const [activePrimaryId, setActivePrimaryId] = useState<string | null>(
    () => requestedVariant?.parent_variant_id ?? primaryGroups[0]?.primary.id ?? null,
  );
  const [quantity, setQuantity] = useState(1);
  const [cep, setCep] = useState(() => getSavedCheckoutInfo().zip ?? "");
  const [checkingShipping, setCheckingShipping] = useState(false);
  const [shippingResult, setShippingResult] = useState<{
    priceCents: number;
    deliveryTimeDays: number;
  } | null>(null);
  const [shippingError, setShippingError] = useState<string | null>(null);

  const selectedVariants = sellable.filter((v) => selectedVariantIds.includes(v.id));

  // ViewContent: a variação que o cliente está vendo (ou a primeira comprável), com o preço exibido.
  const viewedVariant = selectedVariants[0] ?? sellable[0];
  const viewedVariantId = viewedVariant?.id ?? null;
  // Um ViewContent por abertura da página do produto (re-render, modo de teste e variação que chega depois não repetem).
  const viewContentSentFor = useRef<string | null>(null);
  useEffect(() => {
    if (!product || !viewedVariant) return;
    if (viewContentSentFor.current === product.id) return;
    const sent = trackMeta("ViewContent", {
      content_ids: [metaContentId({ sku: viewedVariant.sku, variantId: viewedVariant.id })],
      content_name: product.title,
      content_type: "product",
      value: viewedVariant.price_cents / 100,
      currency: "BRL",
    });
    if (sent) viewContentSentFor.current = product.id;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product?.id, viewedVariantId]);

  // Quantidade ou variação mudou com um CEP já cotado: recalcula o frete para não mostrar um valor antigo.
  const selectedKey = selectedVariantIds.join(",");
  useEffect(() => {
    if (shippingResult && onlyDigits(cep).length === 8) {
      void handleCheckShipping({ silent: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quantity, selectedKey]);
  // Preço zero ou inválido nunca vai para a venda (a Precificação mostra o motivo ao dono).
  const priceInvalid = selectedVariants.some((v) => !(v.price_cents > 0));

  // Hooks das opções de quantidade ficam antes do retorno antecipado (produto não encontrado).
  const { data: qtySettings } = useSiteSettings();
  const freeShippingOnVariant = (priceCents: number) =>
    qtySettings?.free_shipping_threshold_cents != null &&
    priceCents >= qtySettings.free_shipping_threshold_cents;
  const stockForQty = selectedVariants.length
    ? Math.min(...selectedVariants.map((v) => v.stock_quantity))
    : 1;
  // Se trocar a cor/tamanho e o estoque cair abaixo da quantidade escolhida, ajusta para o máximo disponível.
  useEffect(() => {
    if (quantity > stockForQty) setQuantity(Math.max(1, stockForQty));
  }, [quantity, stockForQty]);
  const hasSelection = selectedVariants.length > 0;
  const selectedMedia = media[selectedImageIndex] ?? media[0];
  const showingVideo = selectedMedia?.kind === "video";
  // The photo behind the zoom and the cart thumbnail: the selected one, or the cover while the video plays.
  const currentImage = selectedMedia?.kind === "image" ? selectedMedia.image : images[0];

  // Foto da variação: ao escolher cor/tamanho, a foto principal (desktop e celular) passa para a foto dessa variação,
  // se ela estiver na galeria do produto. Sem foto na galeria, a principal continua a mesma.
  // A chave é o caminho da foto (texto): só dispara quando a variação muda, não a cada renderização.
  const selectedCoverPath =
    sellable.find((v) => selectedVariantIds.includes(v.id) && v.cover_image_path)
      ?.cover_image_path ?? null;
  useEffect(() => {
    if (!selectedCoverPath) return;
    const index = media.findIndex(
      (m) => m.kind === "image" && m.image.storage_path === selectedCoverPath,
    );
    if (index >= 0) setSelectedImageIndex(index);
  }, [selectedCoverPath, media]);

  // Só uma variação marcada por vez: marcar uma desmarca a anterior.
  function toggleVariant(id: string) {
    setSelectedVariantIds([id]);
  }

  // Ao trocar de grupo (ex.: outra cor), mostra o grupo e marca só a primeira opção disponível dele.
  function selectPrimaryGroup(primaryId: string, children: VariantRow[]) {
    setActivePrimaryId(primaryId);
    setSelectedVariantIds((prev) => {
      if (prev.some((id) => children.some((c) => c.id === id))) return prev;
      const pick = children.find((c) => c.stock_quantity > 0) ?? children[0];
      return pick ? [pick.id] : prev;
    });
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-white">
        <SiteHeader />
        <div className="mx-auto max-w-3xl px-4 py-24 text-center">
          <h1 className="text-2xl font-bold text-[#12294f]">Produto não encontrado</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Esse produto pode ter sido removido ou o link está incorreto.
          </p>
          <Link
            to="/loja"
            search={{ categoria: undefined }}
            className="mt-6 inline-flex items-center justify-center rounded-md bg-[#12294f] px-5 py-3 text-sm font-bold text-white hover:bg-[#12294f]/90"
          >
            Ver todos os produtos
          </Link>
        </div>
        <SiteFooter />
      </div>
    );
  }

  // Com 1 variação selecionada, mostra preço/desconto dela normalmente. Com várias selecionadas,
  // não há um "preço unitário" único pra destacar — usa a mais barata como referência e deixa o
  // Total (que soma todas as selecionadas) ser o número que realmente importa. Com NENHUMA ainda
  // selecionada (produto recém-aberto, com mais de uma variação), cai pra mais barata de todas —
  // nunca mostra R$ 0,00 no topo só porque o cliente ainda não escolheu.
  const singleSelected = selectedVariants.length === 1 ? selectedVariants[0] : null;
  const cheapestOfAll = sellable.reduce<VariantRow | null>(
    (min, v) => (!min || v.price_cents < min.price_cents ? v : min),
    null,
  );
  const referenceVariant =
    singleSelected ??
    selectedVariants.reduce<VariantRow | null>(
      (min, v) => (!min || v.price_cents < min.price_cents ? v : min),
      null,
    ) ??
    cheapestOfAll;
  const unitPrice = referenceVariant?.price_cents ?? 0;
  const compareAt = referenceVariant?.compare_at_price_cents ?? null;
  const off =
    compareAt && compareAt > unitPrice
      ? Math.round(((compareAt - unitPrice) / compareAt) * 100)
      : null;
  const subtotal = selectedVariants.reduce((sum, v) => sum + v.price_cents, 0) * quantity;
  const anyInStock = selectedVariants.some((v) => v.stock_quantity > 0);
  const maxQuantity = selectedVariants.length
    ? Math.min(...selectedVariants.map((v) => v.stock_quantity))
    : 1;

  // Opções de quantidade: preço = N × preço unitário das variações escolhidas (servidor recalcula ao comprar).
  const unitSelectionCents = selectedVariants.reduce((sum, v) => sum + v.price_cents, 0);
  const quantityViews = buildQuantityOptionViews({
    enabled: Boolean(product?.quantity_options_enabled),
    options: (product?.product_quantity_options ?? []) as { units: number; active: boolean }[],
    unitCents: unitSelectionCents,
    stock: maxQuantity,
    freeShippingThresholdCents: qtySettings?.free_shipping_threshold_cents ?? null,
  });
  const selectedLabel = selectedVariants
    .map((v) =>
      v.parent_variant_id
        ? `${variants.find((p) => p.id === v.parent_variant_id)?.name ?? ""} - ${v.name}`.replace(
            /^ - /,
            "",
          )
        : v.name,
    )
    .join(", ");

  // Regra única do frete na página do produto: o carrinho decide o frete grátis. A cotação só mostra o valor
  // quando o carrinho (com este produto) ainda não garante o frete grátis; nunca exibe valor pago e "frete grátis" juntos.
  const freeThresholdCents = qtySettings?.free_shipping_threshold_cents ?? null;
  const cartSubtotalCents = cart.subtotalCents;
  const productLineCents = selectedVariants.reduce((sum, v) => sum + v.price_cents * quantity, 0);
  const cartGuaranteesFreeShipping =
    freeThresholdCents != null && cartSubtotalCents >= freeThresholdCents;
  const productGuaranteesFreeShipping =
    freeThresholdCents != null && cartSubtotalCents + productLineCents >= freeThresholdCents;
  const missingForFreeShippingCents =
    freeThresholdCents != null
      ? Math.max(0, freeThresholdCents - cartSubtotalCents - productLineCents)
      : 0;

  async function handleCheckShipping(options?: { silent?: boolean }) {
    const digits = onlyDigits(cep);
    if (digits.length !== 8) {
      if (!options?.silent) toast.error("Informe um CEP válido.");
      return;
    }
    if (selectedVariants.length === 0) {
      if (!options?.silent) toast.error("Selecione uma variação antes de calcular o frete.");
      return;
    }

    saveCheckoutInfo({ zip: digits });
    setCheckingShipping(true);
    setShippingError(null);
    setShippingResult(null);
    const result = await fetchShippingQuote(
      digits,
      selectedVariants.map((v) => ({ variantId: v.id, quantity })),
    );
    setCheckingShipping(false);
    if ("error" in result) {
      setShippingError(result.error);
    } else {
      setShippingResult(result);
    }
  }

  function handleAddToCart() {
    if (!product || selectedVariants.length === 0) return;
    const thumbnailUrl = currentImage
      ? supabase.storage.from("product-media").getPublicUrl(currentImage.storage_path).data
          .publicUrl
      : null;

    let added = 0;
    let skipped = 0;
    for (const variant of selectedVariants) {
      if (variant.stock_quantity <= 0) {
        skipped++;
        continue;
      }
      cart.add(
        {
          variantId: variant.id,
          sku: variant.sku,
          productSlug: product.slug,
          productTitle: product.title,
          // Secundária sai com a primária na frente (ex.: "G - Cinza"), para o carrinho mostrar as duas.
          variantName: variant.parent_variant_id
            ? `${variants.find((p) => p.id === variant.parent_variant_id)?.name ?? ""} - ${variant.name}`.replace(
                /^ - /,
                "",
              )
            : variant.name,
          // Foto da variação escolhida (cover) aparece no carrinho e no checkout; sem foto própria, a principal.
          thumbnailUrl: variant.cover_image_path
            ? supabase.storage.from("product-media").getPublicUrl(variant.cover_image_path).data
                .publicUrl
            : thumbnailUrl,
          priceCents: variant.price_cents,
          maxQuantity: variant.stock_quantity,
        },
        quantity,
      );
      trackMeta("AddToCart", {
        content_ids: [metaContentId({ sku: variant.sku, variantId: variant.id })],
        content_name: product.title,
        content_type: "product",
        value: (variant.price_cents * quantity) / 100,
        currency: "BRL",
      });
      added++;
    }

    if (added === 0) {
      toast.error("Nenhuma das variações selecionadas tem estoque.");
      return;
    }
    toast.success(
      added === 1
        ? "Produto adicionado ao carrinho."
        : `${added} variações adicionadas ao carrinho.`,
    );
    if (skipped > 0) {
      toast.error(
        skipped === 1
          ? "1 variação selecionada estava sem estoque e não foi adicionada."
          : `${skipped} variações selecionadas estavam sem estoque e não foram adicionadas.`,
      );
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />

      <div className="mx-auto max-w-6xl px-4 py-6 text-xs text-muted-foreground">
        <a href={HOME_URL} className="hover:text-[#12294f]">
          Início
        </a>
        {product.categories ? (
          <>
            {" / "}
            <Link
              to="/loja"
              search={{ categoria: product.categories.slug }}
              className="hover:text-[#12294f]"
            >
              {product.categories.name}
            </Link>
          </>
        ) : null}
        {" / "}
        <span className="text-[#12294f]">{product.title}</span>
      </div>

      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 pb-14 sm:grid-cols-2">
        <div>
          <div className="relative aspect-square overflow-hidden rounded-xl border border-[#12294f]/10 bg-[#fcfbf8]">
            {off && !showingVideo ? (
              <span className="absolute left-3 top-3 z-10 rounded-full bg-[#15803d] px-2.5 py-1 text-xs font-bold text-white">
                {off}% OFF
              </span>
            ) : null}
            {showingVideo && video ? (
              // Plays right here in the gallery (loaded only now, after the customer picked it).
              <div className="flex h-full w-full items-center justify-center bg-black">
                {video.file ? (
                  <video
                    src={video.url}
                    poster={video.thumbnailUrl ?? undefined}
                    controls
                    autoPlay
                    playsInline
                    preload="auto"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <iframe
                    src={withAutoplay(video.url)}
                    title="Vídeo do produto"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className={video.vertical ? "aspect-[9/16] h-full" : "aspect-video w-full"}
                  />
                )}
              </div>
            ) : images.length > 0 ? (
              <>
                <img
                  src={
                    supabase.storage.from("product-media").getPublicUrl(currentImage!.storage_path)
                      .data.publicUrl
                  }
                  alt={currentImage!.alt_text}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setZoomOpen(true)}
                  aria-label="Ampliar imagem"
                  className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-[#12294f] shadow hover:bg-white"
                >
                  <Maximize2 className="h-4 w-4" />
                </button>
              </>
            ) : (
              <div className="flex h-full w-full items-center justify-center text-sm text-muted-foreground">
                Sem foto
              </div>
            )}
          </div>

          {media.length > 1 ? (
            <div className="mt-3 grid grid-cols-5 gap-2">
              {media.map((item, index) => (
                <button
                  key={item.kind === "image" ? item.image.id : "video"}
                  type="button"
                  onClick={() => setSelectedImageIndex(index)}
                  aria-label={item.kind === "video" ? "Ver vídeo do produto" : undefined}
                  className={`relative aspect-square overflow-hidden rounded-md border-2 bg-[#fcfbf8] ${
                    index === selectedImageIndex ? "border-[#15803d]" : "border-transparent"
                  }`}
                >
                  {item.kind === "image" ? (
                    <img
                      src={
                        supabase.storage.from("product-media").getPublicUrl(item.image.storage_path)
                          .data.publicUrl
                      }
                      alt={item.image.alt_text}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <>
                      {video?.thumbnailUrl ? (
                        <img
                          src={video.thumbnailUrl}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="block h-full w-full bg-[#12294f]" />
                      )}
                      <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white">
                          <Play className="h-4 w-4 fill-white" />
                        </span>
                      </span>
                    </>
                  )}
                </button>
              ))}
            </div>
          ) : null}

          <Dialog open={zoomOpen} onOpenChange={setZoomOpen}>
            <DialogContent className="max-w-3xl">
              <DialogTitle className="sr-only">{currentImage?.alt_text}</DialogTitle>
              {currentImage ? (
                <img
                  src={
                    supabase.storage.from("product-media").getPublicUrl(currentImage.storage_path)
                      .data.publicUrl
                  }
                  alt={currentImage.alt_text}
                  className="h-full w-full rounded-md object-contain"
                />
              ) : null}
            </DialogContent>
          </Dialog>
        </div>

        <div>
          <h1 className="text-2xl font-bold text-[#12294f] sm:text-3xl">{product.title}</h1>

          <RatingSummary extras={extras} />

          <div className="mt-4 flex items-baseline gap-3">
            {off ? (
              <span className="text-base text-muted-foreground line-through">
                {formatCentsToBRL(compareAt!)}
              </span>
            ) : null}
            <span className="text-3xl font-black text-[#12294f]">
              {formatCentsToBRL(unitPrice)}
            </span>
            {off ? (
              <span className="rounded-full bg-[#15803d] px-2 py-0.5 text-xs font-bold text-white">
                {off}% off
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm font-semibold text-[#15803d]">Pague no PIX ou no cartão</p>
          {singleSelected ? (
            <>
              <p
                className={`mt-1 text-xs ${
                  singleSelected.stock_quantity > 0 &&
                  singleSelected.stock_quantity <= LOW_STOCK_CUSTOMER_THRESHOLD
                    ? "font-semibold text-amber-600"
                    : "text-muted-foreground"
                }`}
              >
                {singleSelected.stock_quantity <= 0
                  ? "Sem estoque no momento"
                  : singleSelected.stock_quantity <= LOW_STOCK_CUSTOMER_THRESHOLD
                    ? `Últimas ${singleSelected.stock_quantity} unidades!`
                    : `${singleSelected.stock_quantity} em estoque`}
              </p>
              {singleSelected.stock_quantity <= 0 ? (
                <RestockNotifyBox variantId={singleSelected.id} />
              ) : null}
            </>
          ) : null}

          {primaryGroups.length > 0 ? (
            <div className="mt-5 space-y-3">
              <Label>
                Variação{" "}
                {!hasSelection ? (
                  <span className="text-destructive">(escolha ao menos uma)</span>
                ) : null}
              </Label>
              <div className="flex flex-wrap gap-2">
                {primaryGroups.map(({ primary, children }) => {
                  const active = activePrimaryId === primary.id;
                  return (
                    <button
                      key={primary.id}
                      type="button"
                      onClick={() => selectPrimaryGroup(primary.id, children)}
                      className={`flex items-center gap-2 rounded-md border p-1.5 pr-3 text-sm ${
                        active ? "border-[#15803d] bg-[#15803d]/5" : "border-[#12294f]/15"
                      }`}
                    >
                      <span className="font-medium">{primary.name}</span>
                    </button>
                  );
                })}
              </div>
              {activePrimaryId ? (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {(
                    primaryGroups.find((g) => g.primary.id === activePrimaryId)?.children ?? []
                  ).map((v) => {
                    const checked = selectedVariantIds.includes(v.id);
                    const outOfStock = v.stock_quantity <= 0;
                    const secondaryPhoto = v.cover_image_path
                      ? supabase.storage.from("product-media").getPublicUrl(v.cover_image_path).data
                          .publicUrl
                      : null;
                    return (
                      <label
                        key={v.id}
                        className={`flex min-w-0 cursor-pointer flex-col gap-2 rounded-md border p-2 text-sm ${
                          checked ? "border-[#15803d] bg-[#15803d]/5" : "border-[#12294f]/15"
                        } ${outOfStock ? "opacity-50" : ""}`}
                      >
                        {secondaryPhoto ? (
                          <img
                            src={secondaryPhoto}
                            alt=""
                            className="aspect-square w-full rounded object-cover"
                            loading="lazy"
                          />
                        ) : null}
                        <span className="flex min-w-0 items-start gap-2">
                          <Checkbox
                            className="mt-0.5 flex-none"
                            checked={checked}
                            onCheckedChange={() => toggleVariant(v.id)}
                          />
                          <span className="min-w-0 break-words font-medium leading-tight">
                            {v.name}
                          </span>
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {outOfStock ? "sem estoque" : formatCentsToBRL(v.price_cents)}
                        </span>
                        <KitLines variant={v} variants={variants} />
                        <span className="flex flex-wrap gap-1">
                          {freeShippingOnVariant(v.price_cents) ? <FreeShippingChip /> : null}
                          {v.price_cents >= QUANTITY_COUPON_MIN_CENTS ? <AutoOffChip /> : null}
                        </span>
                      </label>
                    );
                  })}
                </div>
              ) : null}
            </div>
          ) : flatOptions.length > 1 ? (
            <div className="mt-5 space-y-1.5">
              <Label>
                Variação{" "}
                {!hasSelection ? (
                  <span className="text-destructive">(escolha ao menos uma)</span>
                ) : null}
              </Label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {flatOptions.map((v) => {
                  const checked = selectedVariantIds.includes(v.id);
                  const outOfStock = v.stock_quantity <= 0;
                  return (
                    <label
                      key={v.id}
                      className={`flex cursor-pointer flex-col gap-2 rounded-md border p-3 text-sm ${
                        checked ? "border-[#15803d] bg-[#15803d]/5" : "border-[#12294f]/15"
                      } ${outOfStock ? "opacity-50" : ""}`}
                    >
                      {/* Nome sempre na primeira linha, sem quebra, para não confundir a leitura (ex.: "Cabo espeto . 80 unid"). */}
                      <span className="flex items-center gap-2">
                        <Checkbox checked={checked} onCheckedChange={() => toggleVariant(v.id)} />
                        <span className="min-w-0 break-words text-base font-bold text-[#12294f]">{v.name}</span>
                      </span>
                      <span className="flex items-start justify-between gap-3 text-xs text-muted-foreground">
                        <span className="flex flex-col gap-1">
                          <KitLines variant={v} variants={variants} />
                          <span className="flex flex-wrap gap-1">
                            {freeShippingOnVariant(v.price_cents) ? <FreeShippingChip /> : null}
                            {v.price_cents >= QUANTITY_COUPON_MIN_CENTS ? <AutoOffChip /> : null}
                          </span>
                        </span>
                        <span className="whitespace-nowrap font-medium text-[#12294f]">
                          {outOfStock ? "sem estoque" : formatCentsToBRL(v.price_cents)}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          ) : null}

          <div className="mt-5 space-y-1.5">
            <Label htmlFor="cep">Prazo de entrega</Label>
            <div className="flex gap-2">
              <Input
                id="cep"
                value={cep}
                onChange={(e) => {
                  const value = e.target.value;
                  setCep(value);
                  // CEP incompleto ou apagado: some o resultado anterior na mesma tela e o CEP salvo na sessão.
                  if (onlyDigits(value).length < 8) {
                    setShippingResult(null);
                    setShippingError(null);
                    saveCheckoutInfo({ zip: onlyDigits(value) });
                  }
                }}
                onBlur={() => handleCheckShipping({ silent: true })}
                placeholder="Informe seu CEP"
                maxLength={9}
                className="max-w-[180px]"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => handleCheckShipping()}
                disabled={checkingShipping}
              >
                {checkingShipping ? "Calculando..." : "Calcular"}
              </Button>
            </div>
            {shippingResult ? (
              cartGuaranteesFreeShipping ? (
                <p className="text-sm font-semibold text-[#12294f]">
                  Frete grátis: seu carrinho já passou de{" "}
                  {formatCentsToBRL(freeThresholdCents ?? 0)} · chega em até{" "}
                  {shippingResult.deliveryTimeDays} dias úteis
                </p>
              ) : productGuaranteesFreeShipping ? (
                <p className="text-sm font-semibold text-[#12294f]">
                  Ao adicionar este produto ao carrinho, o frete passa a ser grátis · chega em até{" "}
                  {shippingResult.deliveryTimeDays} dias úteis
                </p>
              ) : (
                <p className="text-sm font-semibold text-[#12294f]">
                  Frete: {formatCentsToBRL(shippingResult.priceCents)} · chega em até{" "}
                  {shippingResult.deliveryTimeDays} dias úteis
                  {freeThresholdCents != null ? (
                    <span className="block font-normal text-muted-foreground">
                      Faltam {formatCentsToBRL(missingForFreeShippingCents)} para o frete grátis.
                    </span>
                  ) : null}
                </p>
              )
            ) : shippingError ? (
              <p className="text-sm text-destructive">{shippingError}</p>
            ) : null}
          </div>

          <QuantityOptionsPicker
            views={quantityViews}
            selectedUnits={quantity}
            onSelect={(units) => setQuantity(units)}
          />

          <div className="mt-5 flex items-center gap-3">
            <div className="flex items-center rounded-md border border-[#12294f]/15">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-10 w-10 items-center justify-center text-[#12294f] hover:bg-muted"
                aria-label="Diminuir quantidade"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-10 text-center text-sm font-semibold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                className="flex h-10 w-10 items-center justify-center text-[#12294f] hover:bg-muted"
                aria-label="Aumentar quantidade"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <p className="text-sm text-muted-foreground">
              Total: <span className="font-bold text-[#12294f]">{formatCentsToBRL(subtotal)}</span>
            </p>
          </div>

          <div className="mt-5">
            <FreeShippingBanner cartLink={false} />
          </div>

          <Button
            type="button"
            size="lg"
            className="mt-3 w-full bg-[#15803d] text-base font-bold hover:bg-[#15803d]/90"
            disabled={!hasSelection || !anyInStock || priceInvalid}
            onClick={handleAddToCart}
          >
            {!hasSelection
              ? "Selecione uma variação"
              : anyInStock && !priceInvalid
                ? "Adicionar ao carrinho"
                : "Produto indisponível"}
          </Button>
          <div className="mt-3">
            <VerCarrinhoButton />
          </div>
          <p className="mt-3 text-center text-xs text-muted-foreground">
            Devolução em até 7 dias, com frete de devolução por nossa conta.{" "}
            <Link
              to="/politica-de-troca-e-devolucao"
              className="font-semibold text-[#12294f] underline underline-offset-2"
            >
              Ver política
            </Link>
          </p>

          <div className="mt-6 grid grid-cols-2 gap-4 border-t pt-6 sm:grid-cols-4">
            {[
              { icon: ShieldCheck, label: "Pague no Pix ou no cartão" },
              {
                icon: Truck,
                label: `Frete grátis ${freeShippingFrom(qtySettings?.free_shipping_threshold_cents ?? null)}`,
              },
              { icon: Star, label: "Parcele em até 12x no cartão" },
              { icon: Undo2, label: "7 dias para devolução" },
            ].map((item) => (
              <div key={item.label} className="flex flex-col items-center gap-1.5 text-center">
                <item.icon className="h-5 w-5 text-[#15803d]" />
                <span className="text-[11px] text-muted-foreground">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {product.description ? (
        <section className="border-t bg-[#fcfbf8] py-12">
          <div className="mx-auto max-w-4xl px-4">
            <h2 className="text-lg font-bold text-[#12294f]">Descrição</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {product.description}
            </p>
          </div>
        </section>
      ) : null}

      <ReviewsSection extras={extras} />

      <RelatedSection extras={extras} />

      <SiteFooter />
    </div>
  );
}
