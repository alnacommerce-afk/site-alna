// Catálogo do formulário de orçamento: categorias e produtos vêm do banco a cada visita (cache de 5
// min). Só produtos com status "published" entram; categoria sem produto publicado não aparece.
import { useQuery } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export type ProdutoOrcamento = { id: string; title: string; imageUrl: string | null };
export type CategoriaOrcamento = {
  id: string;
  name: string;
  slug: string;
  produtos: ProdutoOrcamento[];
};

async function fetchCatalogoOrcamento(): Promise<CategoriaOrcamento[]> {
  const [catRes, prodRes] = await Promise.all([
    supabase.from("categories").select("id, name, slug, position").order("position"),
    supabase
      .from("products")
      .select("id, title, category_id, product_images(storage_path, position)")
      .eq("status", "published")
      .order("title"),
  ]);
  if (catRes.error) throw catRes.error;
  if (prodRes.error) throw prodRes.error;

  const porCategoria = new Map<string, ProdutoOrcamento[]>();
  for (const p of prodRes.data ?? []) {
    if (!p.category_id) continue;
    const imagens = [
      ...((p.product_images as { storage_path: string; position: number }[]) ?? []),
    ].sort((a, b) => a.position - b.position);
    const caminho = imagens[0]?.storage_path;
    const imageUrl = caminho
      ? supabase.storage.from("product-media").getPublicUrl(caminho).data.publicUrl
      : null;
    const lista = porCategoria.get(p.category_id) ?? [];
    lista.push({ id: p.id, title: p.title, imageUrl });
    porCategoria.set(p.category_id, lista);
  }

  return (catRes.data ?? [])
    .map((c) => ({ id: c.id, name: c.name, slug: c.slug, produtos: porCategoria.get(c.id) ?? [] }))
    .filter((c) => c.produtos.length > 0);
}

export function useCatalogoOrcamento() {
  return useQuery({
    queryKey: ["orcamento", "catalogo"],
    queryFn: fetchCatalogoOrcamento,
    staleTime: 5 * 60 * 1000,
  });
}
