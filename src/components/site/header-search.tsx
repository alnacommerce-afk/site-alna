import { useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";

import { formatCentsToBRL } from "@/lib/money";
import { matchInfo, searchProducts } from "@/lib/search/product-search";
import { thumbnailUrlFor, useSearchIndex } from "@/lib/search/search-index";

const MIN_CHARS = 2;
const MAX_SUGGESTIONS = 6;

// Campo de busca do cabeçalho. Enquanto digita, mostra até 6 sugestões (o índice só é carregado ao
// focar o campo). Enter ou a lupa abrem a loja com a grade filtrada pela busca (/loja?q=...).
export function HeaderSearch({ onSearch }: { onSearch?: () => void } = {}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const term = query.trim();
  const { data: index, isLoading, isError } = useSearchIndex(open);

  const suggestions = useMemo(() => {
    if (!index || term.length < MIN_CHARS) return [];
    const hits = searchProducts(index, term).slice(0, MAX_SUGGESTIONS);
    return hits.map((hit) => {
      const entry = index.find((e) => e.id === hit.id)!;
      return { ...entry, match: matchInfo(hit) };
    });
  }, [index, term]);

  const showList = open && term.length >= MIN_CHARS;

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!term) return;
    setOpen(false);
    onSearch?.();
    navigate({ to: "/loja", search: { q: term, categoria: undefined } });
  }

  return (
    <form role="search" onSubmit={submit} className="relative w-full max-w-md">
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
      <button
        type="submit"
        aria-label="Buscar"
        className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-muted-foreground hover:text-[#12294f]"
      >
        <Search className="h-4 w-4" />
      </button>

      {showList ? (
        // onMouseDown evita o blur do campo antes do clique no resultado.
        <div
          onMouseDown={(e) => e.preventDefault()}
          className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-md border border-[#12294f]/15 bg-white shadow-lg"
        >
          {isLoading ? (
            <p className="px-4 py-3 text-sm text-muted-foreground">Buscando...</p>
          ) : null}
          {isError ? (
            <p className="px-4 py-3 text-sm text-muted-foreground">
              Busca indisponível agora. Tente de novo.
            </p>
          ) : null}
          {!isLoading && !isError && suggestions.length === 0 ? (
            <p className="px-4 py-3 text-sm text-muted-foreground">
              Nenhum produto encontrado para "{term}".
            </p>
          ) : null}
          <ul>
            {suggestions.map((item) => {
              // Foto e preço da variação que casou; sem foto própria, a foto principal do produto.
              const thumb = thumbnailUrlFor(item.match.imagePath ?? item.thumbnailPath);
              const price = item.match.priceCents ?? item.priceCents;
              return (
                <li key={item.id} className="border-t border-[#12294f]/10 first:border-t-0">
                  <Link
                    to="/produto/$slug"
                    params={{ slug: item.slug }}
                    search={item.match.variantId ? { variante: item.match.variantId } : {}}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 px-3 py-2 hover:bg-[#fcfbf8]"
                  >
                    {thumb ? (
                      <img
                        src={thumb}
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
                      <span className="block truncate text-sm font-medium text-[#12294f]">
                        {item.title}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {item.match.label
                          ? `${item.match.label} · ${formatCentsToBRL(price)}`
                          : `${item.pricier ? "a partir de " : ""}${formatCentsToBRL(price)}`}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {suggestions.length > 0 ? (
            <button
              type="submit"
              className="block w-full border-t border-[#12294f]/10 px-4 py-2 text-left text-xs font-semibold text-[#15803d] hover:bg-[#fcfbf8]"
            >
              Ver todos os resultados para "{term}"
            </button>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}
