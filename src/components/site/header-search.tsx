import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Search } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { formatCentsToBRL } from "@/lib/money";
import { sellableVariants } from "@/lib/variants";

const MIN_CHARS = 2;
const MAX_RESULTS = 6;
const DEBOUNCE_MS = 250;

type Suggestion = {
  id: string;
  title: string;
  slug: string;
  thumbnailUrl: string | null;
  priceCents: number;
};

// Escapa curingas do LIKE para o que a pessoa digita ser tratado como texto literal.
function escapeLike(value: string) {
  return value.replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

// Campo de busca do cabeçalho com sugestões enquanto digita. Só consulta o banco depois de 2
// letras e com uma pausa de 250 ms, então não pesa no carregamento da página.
export function HeaderSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const term = query.trim();

  useEffect(() => {
    if (term.length < MIN_CHARS) {
      setResults([]);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(async () => {
      const { data } = await supabase
        .from("products")
        .select(
          `id, title, slug,
             product_images(storage_path, position),
             product_variants(id, parent_variant_id, price_cents, stock_quantity)`,
        )
        .eq("status", "published")
        .ilike("title", `%${escapeLike(term)}%`)
        .limit(MAX_RESULTS);
      if (cancelled) return;
      const suggestions: Suggestion[] = (data ?? []).map((p) => {
        const images = [...(p.product_images ?? [])].sort((a, b) => a.position - b.position);
        const first = images[0];
        const cheapest = sellableVariants(p.product_variants ?? []).reduce<number | null>(
          (min, v) => (min === null || v.price_cents < min ? v.price_cents : min),
          null,
        );
        return {
          id: p.id,
          title: p.title,
          slug: p.slug,
          thumbnailUrl: first
            ? supabase.storage.from("product-media").getPublicUrl(first.storage_path).data.publicUrl
            : null,
          priceCents: cheapest ?? 0,
        };
      });
      setResults(suggestions);
      setLoading(false);
    }, DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [term]);

  const showList = open && term.length >= MIN_CHARS;

  return (
    <div className="relative w-full max-w-md">
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === "Escape") setOpen(false);
        }}
        placeholder="Buscar produtos..."
        aria-label="Buscar produtos"
        autoComplete="off"
        className="w-full rounded-md border border-[#12294f]/15 bg-[#fcfbf8] py-2 pl-4 pr-10 text-sm outline-none focus:border-[#12294f]/40"
      />
      <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />

      {showList ? (
        // onMouseDown evita o blur do campo antes do clique no resultado.
        <div
          onMouseDown={(e) => e.preventDefault()}
          className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-md border border-[#12294f]/15 bg-white shadow-lg"
        >
          {loading && results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-muted-foreground">Buscando...</p>
          ) : null}
          {!loading && results.length === 0 ? (
            <p className="px-4 py-3 text-sm text-muted-foreground">Nenhum produto encontrado para "{term}".</p>
          ) : null}
          <ul>
            {results.map((item) => (
              <li key={item.id} className="border-t border-[#12294f]/10 first:border-t-0">
                <Link
                  to="/produto/$slug"
                  params={{ slug: item.slug }}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-3 py-2 hover:bg-[#fcfbf8]"
                >
                  {item.thumbnailUrl ? (
                    <img
                      src={item.thumbnailUrl}
                      alt=""
                      width={40}
                      height={40}
                      loading="lazy"
                      className="h-10 w-10 flex-none rounded object-cover"
                    />
                  ) : (
                    <span className="h-10 w-10 flex-none rounded bg-[#12294f]/5" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-[#12294f]">{item.title}</span>
                    <span className="text-xs text-muted-foreground">
                      a partir de {formatCentsToBRL(item.priceCents)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
