import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import {
  buildSearchIndex,
  type SearchEntry,
  type SearchProductRow,
} from "@/lib/search/product-search";

// Índice da busca. Carregado só quando a pessoa usa a busca (foco no campo ou ?q= na loja),
// para não pesar no carregamento de nenhuma página. Fica em cache por 5 minutos.
export async function fetchSearchIndex(): Promise<SearchEntry[]> {
  const { data, error } = await supabase
    .from("products")
    .select(
      `id, title, slug, seo_keywords, focus_keyword,
         product_images(storage_path, position),
         product_variants(id, name, sku, parent_variant_id, price_cents, cost_cents, stock_quantity, cover_image_path, kit_of_variant_id)`,
    )
    .eq("status", "published");
  if (error) throw error;
  return buildSearchIndex((data ?? []) as unknown as SearchProductRow[]);
}

export function useSearchIndex(enabled: boolean) {
  return useQuery({
    queryKey: ["site", "search-index"],
    queryFn: fetchSearchIndex,
    enabled,
    staleTime: 5 * 60 * 1000,
  });
}

export function thumbnailUrlFor(path: string | null): string | null {
  if (!path) return null;
  return supabase.storage.from("product-media").getPublicUrl(path).data.publicUrl;
}
