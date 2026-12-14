import { Await, createFileRoute, Link, redirect } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { sellableVariants } from "@/lib/variants";
import {
  cheapestBuyable,
  cheapestKitUnitCents,
  hasPricierBuyable,
  matchInfo,
  searchProducts,
} from "@/lib/search/product-search";
import { thumbnailUrlFor, useSearchIndex } from "@/lib/search/search-index";
import { formatCentsToBRL } from "@/lib/money";
import heroAmbassador from "@/assets/brand/hero-ambassador-cutout.png";
import { SiteHeader } from "@/components/site/site-header";
import { FreeShippingBanner } from "@/components/site/free-shipping-progress";
import { useSiteSettings } from "@/lib/site-data";
import { freeShippingUnitsForCard } from "@/lib/quantity-options";
import { SiteFooter } from "@/components/site/site-footer";
import { WelcomePopupLoader } from "@/components/site/welcome-popup-loader";
import { Reveal } from "@/components/site/reveal";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

const SITE_URL = "https://store.alna.sale/loja";

// Categorias com endereço próprio (/loja/<slug>). Um slug fora desta lista não tem página própria.
export const CATEGORIAS_LOJA: Record<string, string> = {
  cozinha: "Cozinha",
  toalhas: "Toalhas",
  roupas: "Roupas",
  ferramentas: "Ferramentas",
};

export function nomeDaCategoriaLoja(slug: string): string | undefined {
  return Object.prototype.hasOwnProperty.call(CATEGORIAS_LOJA, slug)
    ? CATEGORIAS_LOJA[slug]
    : undefined;
}

type CategoryRow = { id: string; name: string; slug: string };
type ProductCard = {
  id: string;
  title: string;
  slug: string;
  categoryId: string | null;
  thumbnailUrl: string | null;
  thumbnailAlt: string;
  priceCents: number;
  compareAtPriceCents: number | null;
  /** Há outra variação comprável mais cara: o preço da grade vem com "a partir de". */
  pricierOptions: boolean;
  /** Menor preço por unidade num kit comprável (selo "a partir de … /un no kit"); null se não há kit. */
  kitUnitCents: number | null;
  createdAt: string;
  qtyEnabled: boolean;
  qtyOptions: { units: number; active: boolean }[];
};

type SortOption = "relevancia" | "recentes" | "menor-preco" | "maior-preco";

const SORT_LABELS: Record<SortOption, string> = {
  relevancia: "Popularidade",
  "maior-preco": "Maior preço",
  "menor-preco": "Menor preço",
  recentes: "Produtos recentes",
};

// The catalog is fetched WITHOUT blocking the response: the page shell is sent right away and the
// filters/products stream in as soon as the database answers (see <Await> in LojaPage).
export async function fetchCatalog(): Promise<{
  categories: CategoryRow[];
  products: ProductCard[];
  failed: boolean;
}> {
  try {
    const [{ data: categories }, { data: products }] = await Promise.all([
      supabase.from("categories").select("id, name, slug").order("position"),
      supabase
        .from("products")
        .select(
          `id, title, slug, category_id, created_at,
             product_images(storage_path, alt_text, position),
             quantity_options_enabled, product_quantity_options(units, active),
             product_variants(id, name, sku, parent_variant_id, price_cents, compare_at_price_cents, cost_cents, stock_quantity, cover_image_path, kit_of_variant_id, kit_units)`,
        )
        .eq("status", "published")
        .order("created_at", { ascending: false }),
    ]);

    const productCards: ProductCard[] = (products ?? []).map((p) => {
      const images = [...(p.product_images ?? [])].sort((a, b) => a.position - b.position);
      const thumbnail = images[0];
      const variants = p.product_variants ?? [];
      // Mesmo preço da busca e da página do produto: a variação comprável mais barata.
      const cheapest =
        cheapestBuyable(variants) ??
        sellableVariants(variants).reduce<(typeof variants)[number] | null>((min, v) => {
          if (!min || v.price_cents < min.price_cents) return v;
          return min;
        }, null);

      return {
        id: p.id,
        title: p.title,
        slug: p.slug,
        categoryId: p.category_id,
        thumbnailUrl: thumbnail
          ? supabase.storage.from("product-media").getPublicUrl(thumbnail.storage_path).data
              .publicUrl
          : null,
        thumbnailAlt: thumbnail?.alt_text ?? p.title,
        priceCents: cheapest?.price_cents ?? 0,
        compareAtPriceCents: cheapest?.compare_at_price_cents ?? null,
        pricierOptions: hasPricierBuyable(variants),
        kitUnitCents: cheapestKitUnitCents(variants),
        createdAt: p.created_at,
        qtyEnabled: Boolean(p.quantity_options_enabled),
        qtyOptions: (p.product_quantity_options ?? []) as { units: number; active: boolean }[],
      };
    });

    return {
      categories: (categories ?? []) as CategoryRow[],
      products: productCards,
      failed: false,
    };
  } catch (error) {
    console.error("[loja] catálogo indisponível", error);
    return { categories: [], products: [], failed: true };
  }
}

export const Route = createFileRoute("/loja")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { categoria: string | undefined; q?: string | undefined } => ({
    categoria:
      typeof search["categoria"] === "string" ? (search["categoria"] as string) : undefined,
    q:
      typeof search["q"] === "string" && search["q"].trim()
        ? (search["q"] as string).trim().slice(0, 100)
        : undefined,
  }),
  // Links antigos (/loja?categoria=cozinha) vão para o endereço próprio da categoria.
  beforeLoad: ({ search }) => {
    const slug = search.categoria;
    if (slug && nomeDaCategoriaLoja(slug)) {
      throw redirect({ to: "/loja/$categoria", params: { categoria: slug } });
    }
  },
  loader: () => ({ catalog: fetchCatalog() }),
  head: () => ({
    meta: [
      { title: "Loja - Utensílios de Madeira, Cama, Mesa e Banho | ALNA" },
      {
        name: "description",
        content:
          "Confira todos os produtos da ALNA: utensílios de madeira para cozinha, louças e itens de cama, mesa e banho.",
      },
      { property: "og:title", content: "Loja - ALNA" },
      { property: "og:type", content: "website" },
      { property: "og:url", content: SITE_URL },
    ],
    links: [{ rel: "canonical", href: SITE_URL }],
  }),
  component: LojaRoute,
});

function LojaRoute() {
  const { catalog } = Route.useLoaderData();
  const { categoria, q } = Route.useSearch();
  return <LojaPage catalog={catalog} categoria={categoria} q={q} />;
}

function discountPercent(price: number, compareAt: number | null): number | null {
  if (!compareAt || compareAt <= price) return null;
  return Math.round(((compareAt - price) / compareAt) * 100);
}

function ProductGridCard({
  product: base,
  priority,
  match,
}: {
  product: ProductCard;
  priority: boolean;
  match?: ReturnType<typeof matchInfo> | undefined;
}) {
  const reason = match?.label ?? null;
  // Busca que casou com uma variação: foto e preço dela (com reserva na foto principal), e abre já com ela.
  const product: ProductCard = {
    ...base,
    thumbnailUrl: (match?.imagePath ? thumbnailUrlFor(match.imagePath) : null) ?? base.thumbnailUrl,
    priceCents: match?.priceCents ?? base.priceCents,
  };
  const off = discountPercent(product.priceCents, product.compareAtPriceCents);
  const { data: qtySettings } = useSiteSettings();
  // Selo "Frete grátis" no card: menor quantidade ativa que chega ao frete grátis (preço mais baixo do produto).
  const freeShippingUnits = freeShippingUnitsForCard({
    enabled: product.qtyEnabled,
    options: product.qtyOptions,
    referenceUnitCents: product.priceCents,
    freeShippingThresholdCents: qtySettings?.free_shipping_threshold_cents ?? null,
  });

  return (
    <Link
      to="/produto/$slug"
      params={{ slug: product.slug }}
      search={match?.variantId ? { variante: match.variantId } : {}}
      className="block overflow-hidden rounded-xl border border-[#12294f]/10 bg-white shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="relative aspect-square bg-[#fcfbf8]">
        {off ? (
          <span className="absolute left-2 top-2 z-10 rounded-full bg-[#15803d] px-2 py-0.5 text-[10px] font-bold text-white">
            {off}% OFF
          </span>
        ) : null}
        {product.thumbnailUrl ? (
          <img
            src={product.thumbnailUrl}
            alt={product.thumbnailAlt}
            loading={priority ? "eager" : "lazy"}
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
        {reason ? <p className="mt-0.5 truncate text-[11px] text-[#15803d]">{reason}</p> : null}
        <div className="mt-2 flex items-baseline gap-2">
          {off ? (
            <span className="text-xs text-muted-foreground line-through">
              {formatCentsToBRL(product.compareAtPriceCents!)}
            </span>
          ) : null}
          <span className="text-sm font-bold text-[#12294f]">
            {product.pricierOptions && !match?.priceCents ? "a partir de " : ""}
            {formatCentsToBRL(product.priceCents)}
          </span>
        </div>
        {product.kitUnitCents !== null ? (
          <p className="mt-1 text-[11px] font-semibold text-[#15803d]">
            a partir de {formatCentsToBRL(product.kitUnitCents)}/un no kit
          </p>
        ) : null}
        {freeShippingUnits !== null ? (
          <span className="mt-2 inline-block rounded-full border border-[#15803d] px-2 py-0.5 text-[10px] font-bold text-[#15803d]">
            Frete grátis a partir de {freeShippingUnits} un.
          </span>
        ) : null}
      </div>
    </Link>
  );
}

function CatalogSkeleton() {
  return (
    <div
      className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-[220px_1fr]"
      aria-busy="true"
      aria-label="Carregando produtos"
    >
      <aside className="hidden space-y-8 sm:block">
        <div className="space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-32" />
        </div>
        <Skeleton className="h-32 w-full rounded-xl" />
      </aside>
      <div>
        <div className="mb-4 flex items-center justify-between gap-4">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-9 w-44" />
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-xl border border-[#12294f]/10 bg-white">
              <Skeleton className="aspect-square w-full rounded-none" />
              <div className="space-y-2 p-3">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-2/3" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Catalog({
  categories,
  products,
  failed,
  categoria,
  q,
}: {
  categories: CategoryRow[];
  products: ProductCard[];
  failed: boolean;
  categoria: string | undefined;
  q: string | undefined;
}) {
  const searchActive = Boolean(q);
  const {
    data: searchIndex,
    isLoading: searchLoading,
    isError: searchError,
  } = useSearchIndex(searchActive);
  // Resultado da busca: produto único, em ordem de relevância, com a variação que casou (se houver).
  const searchHits = useMemo(() => {
    if (!searchActive || !searchIndex) return null;
    return new Map(searchProducts(searchIndex, q!).map((h) => [h.id, h] as const));
  }, [searchActive, searchIndex, q]);
  const priceBounds = useMemo(() => {
    if (products.length === 0) return { min: 0, max: 100 };
    const prices = products.map((p) => p.priceCents);
    return {
      min: Math.floor(Math.min(...prices) / 100),
      max: Math.ceil(Math.max(...prices) / 100),
    };
  }, [products]);

  // Derivado da URL na mesma renderização: sem o estado antigo que mostrava todos os produtos por um instante.
  const selectedCategoryId = useMemo(
    () => categories.find((c) => c.slug === categoria)?.id ?? null,
    [categories, categoria],
  );
  const [priceRange, setPriceRange] = useState<[number, number]>([
    priceBounds.min,
    priceBounds.max,
  ]);
  const [sort, setSort] = useState<SortOption>("relevancia");
  // Mobile only: the category list lives in a bottom drawer; picking one filters and closes it.
  const [categoriesOpen, setCategoriesOpen] = useState(false);

  const filteredProducts = useMemo(() => {
    let list = products;

    if (searchHits) {
      list = list
        .filter((p) => searchHits.has(p.id))
        .sort((a, b) => searchHits.get(b.id)!.score - searchHits.get(a.id)!.score);
    }

    if (selectedCategoryId) {
      list = list.filter((p) => p.categoryId === selectedCategoryId);
    }

    list = list.filter((p) => {
      const priceInReais = p.priceCents / 100;
      return priceInReais >= priceRange[0] && priceInReais <= priceRange[1];
    });

    const sorted = [...list];
    switch (sort) {
      case "maior-preco":
        sorted.sort((a, b) => b.priceCents - a.priceCents);
        break;
      case "menor-preco":
        sorted.sort((a, b) => a.priceCents - b.priceCents);
        break;
      case "recentes":
        sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      case "relevancia":
      default:
        break;
    }
    return sorted;
  }, [products, searchHits, selectedCategoryId, priceRange, sort]);

  return (
    <div className="mx-auto grid max-w-6xl grid-cols-1 gap-8 px-4 py-10 sm:grid-cols-[220px_1fr]">
      <aside className="space-y-8">
        <div className="sm:hidden">
          <Sheet open={categoriesOpen} onOpenChange={setCategoriesOpen}>
            <SheetTrigger asChild>
              <button
                type="button"
                className="flex w-full items-center justify-between rounded-xl border-2 border-[#15803d] bg-white px-4 py-3 text-sm font-bold text-[#12294f]"
              >
                Veja nossas categorias
                <ChevronDown className="h-4 w-4 text-[#15803d]" />
              </button>
            </SheetTrigger>
            <SheetContent side="bottom" className="max-h-[80vh] overflow-y-auto rounded-t-2xl">
              <SheetHeader>
                <SheetTitle className="text-left text-[#12294f]">Categorias</SheetTitle>
                <SheetDescription className="sr-only">
                  Escolha uma categoria para filtrar os produtos.
                </SheetDescription>
              </SheetHeader>
              <ul className="mt-2 space-y-1 pb-6 text-sm">
                <li>
                  <Link
                    to="/loja"
                    search={{ categoria: undefined }}
                    onClick={() => setCategoriesOpen(false)}
                    className={`block w-full rounded-lg px-2 py-3 text-left ${
                      selectedCategoryId === null ? "font-bold text-[#15803d]" : "text-[#12294f]"
                    }`}
                  >
                    Todos os produtos
                  </Link>
                </li>
                {categories.map((category) => (
                  <li key={category.id}>
                    <Link
                      to="/loja/$categoria"
                      params={{ categoria: category.slug }}
                      onClick={() => setCategoriesOpen(false)}
                      className={`block w-full rounded-lg px-2 py-3 text-left ${
                        selectedCategoryId === category.id
                          ? "font-bold text-[#15803d]"
                          : "text-[#12294f]"
                      }`}
                    >
                      {category.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </SheetContent>
          </Sheet>
        </div>

        <div className="hidden sm:block">
          <h2 className="text-sm font-bold uppercase tracking-wide text-[#12294f]">Categorias</h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link
                to="/loja"
                search={{ categoria: undefined }}
                className={`transition-colors ${
                  selectedCategoryId === null
                    ? "font-bold text-[#15803d]"
                    : "text-muted-foreground hover:text-[#12294f]"
                }`}
              >
                Todos os produtos
              </Link>
            </li>
            {categories.map((category) => (
              <li key={category.id}>
                <Link
                  to="/loja/$categoria"
                  params={{ categoria: category.slug }}
                  className={`transition-colors ${
                    selectedCategoryId === category.id
                      ? "font-bold text-[#15803d]"
                      : "text-muted-foreground hover:text-[#12294f]"
                  }`}
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-[#12294f]/10 p-4">
          <h2 className="text-sm font-bold text-[#12294f]">Filtrar por preço</h2>
          <div className="mt-6">
            <div className="relative mb-2 flex justify-between text-xs">
              <span className="rounded-full bg-[#15803d] px-2 py-0.5 font-semibold text-white">
                {formatCentsToBRL(priceRange[0] * 100)}
              </span>
              <span className="rounded-full bg-[#15803d] px-2 py-0.5 font-semibold text-white">
                {formatCentsToBRL(priceRange[1] * 100)}
              </span>
            </div>
            <Slider
              min={priceBounds.min}
              max={priceBounds.max}
              step={1}
              value={priceRange}
              onValueChange={(value) =>
                setPriceRange([value[0] ?? priceRange[0], value[1] ?? priceRange[1]])
              }
              className="[&_[data-orientation=horizontal]]:bg-[#15803d]/20 [&_span[data-orientation=horizontal]:last-child]:bg-[#15803d]"
            />
          </div>
        </div>
      </aside>

      <div>
        <div className="mb-4 flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            {filteredProducts.length}{" "}
            {filteredProducts.length === 1 ? "produto encontrado" : "produtos encontrados"}
          </p>
          <div className="flex items-center gap-2">
            <span className="hidden text-sm text-muted-foreground sm:inline">Ordenar por</span>
            <Select value={sort} onValueChange={(value) => setSort(value as SortOption)}>
              <SelectTrigger className="w-44">
                <SelectValue>{SORT_LABELS[sort]}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(SORT_LABELS) as SortOption[]).map((key) => (
                  <SelectItem key={key} value={key}>
                    {SORT_LABELS[key]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {searchActive ? (
          <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-[#12294f]">
            <span>
              Resultados para <strong>"{q}"</strong>
            </span>
            <Link
              to="/loja"
              search={{ categoria: undefined, q: undefined }}
              className="text-[#15803d] hover:underline"
            >
              Limpar busca
            </Link>
          </div>
        ) : null}

        {failed ? (
          <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
            Não foi possível carregar os produtos agora. Atualize a página em instantes.
          </div>
        ) : null}

        {searchActive && searchLoading ? (
          <p className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
            Buscando...
          </p>
        ) : searchActive && searchError ? (
          <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
            A busca está indisponível agora. Atualize a página em instantes.
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="rounded-lg border border-dashed p-10 text-center text-sm text-muted-foreground">
            {searchActive
              ? `Nenhum produto encontrado para "${q}". Tente outro termo ou veja todos os produtos.`
              : products.length === 0
                ? "Estamos preparando nosso catálogo — os primeiros produtos chegam em breve."
                : "Nenhum produto encontrado com esses filtros."}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {filteredProducts.map((product, index) => (
              <Reveal key={product.id} index={index}>
                <ProductGridCard
                  product={product}
                  priority={index < 2}
                  match={
                    searchHits?.get(product.id)
                      ? matchInfo(searchHits.get(product.id)!)
                      : undefined
                  }
                />
              </Reveal>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function LojaPage({
  catalog,
  categoria,
  q,
}: {
  catalog: ReturnType<typeof fetchCatalog>;
  categoria: string | undefined;
  q?: string | undefined;
}) {
  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />

      <main>
      <section className="relative overflow-hidden bg-gradient-to-br from-[#fcfbf8] via-[#fcfbf8] to-[#f5e6bd]">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-2 px-4 pb-0 pt-6 sm:grid-cols-[1fr_320px] sm:gap-6 sm:py-10">
          <div className="reveal text-center sm:text-left">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#15803d] px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
              Loja ALNA
            </span>
            <h1 className="mt-4 text-4xl font-black leading-[0.95] text-[#12294f] sm:text-5xl">
              Encontre tudo que sua casa merece.
            </h1>
            <p className="mx-auto mt-3 max-w-md text-sm text-[#12294f]/70 sm:mx-0 sm:text-base">
              Utensílios de madeira, louças e itens de cama, mesa e banho selecionados com qualidade
              e carinho para o seu dia a dia.
            </p>
          </div>
          <div className="relative mx-auto h-[220px] w-full max-w-[300px] overflow-hidden sm:h-[360px] sm:max-w-none">
            {/* Glow quente atrás dela — funde a temperatura de cor do estúdio (neutra) com o
                gradiente creme/dourado da seção, em vez de ela "flutuar" sobre um fundo cru. */}
            <div className="absolute left-1/2 top-[6%] h-[80%] w-[85%] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(245,230,189,0.6),transparent_75%)]" />
            {/* Sombra de contato — fica acima da faixa de esmaecimento, pra não sumir junto com ela. */}
            <div className="absolute bottom-[24%] left-1/2 h-6 w-32 -translate-x-1/2 rounded-[50%] bg-[#12294f]/15 blur-lg" />
            {/* A foto original tem margem transparente enorme nas laterais e um degradê escuro
                (do fundo navy da Home) na base — h-[132%] + overflow-hidden corta as duas coisas
                sem precisar editar o arquivo: mostra só a cabeça até a cintura, centralizada.
                mask-image esmaece a própria imagem antes da linha de corte, pra ela "dissolver" no
                fundo da seção em vez de terminar numa borda reta. */}
            <img
              src={heroAmbassador}
              alt="Cliente sorridente da ALNA apresentando os produtos da loja"
              width={1344}
              height={752}
              // It is the largest thing on the first screen (the "LCP"): fetch it first and show it at once.
              fetchPriority="high"
              className="absolute left-1/2 top-0 h-[132%] w-auto max-w-none -translate-x-1/2 [-webkit-mask-image:linear-gradient(to_bottom,black_0%,black_55%,transparent_75%)] [filter:drop-shadow(0_10px_8px_rgba(18,41,79,0.16))_saturate(1.04)_sepia(0.05)] [mask-image:linear-gradient(to_bottom,black_0%,black_55%,transparent_75%)]"
            />
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 pt-3 sm:pt-6">
        <FreeShippingBanner />
      </div>

      <Await promise={catalog} fallback={<CatalogSkeleton />}>
        {(data) => (
          <Catalog
            categories={data.categories}
            products={data.products}
            failed={data.failed}
            categoria={categoria}
            q={q}
          />
        )}
      </Await>
      </main>

      <SiteFooter />
      <WelcomePopupLoader />
    </div>
  );
}
