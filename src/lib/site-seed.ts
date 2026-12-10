// Dados de cabeçalho e rodapé lidos no servidor (uma vez a cada 60 s por instância), para que o HTML
// inicial já traga categorias, configurações e faixa promocional. Sem isso, o rodapé e a faixa aparecem
// vazios até o navegador carregar os dados.
import { supabase } from "@/integrations/supabase/client";
import { SETTINGS_SELECT, type NavCategory, type SiteSeed, type SiteSettings } from "@/lib/site-data";

const TTL_MS = 60 * 1000;
let cache: (SiteSeed & { at: number }) | null = null;

export async function fetchSiteSeed(): Promise<SiteSeed> {
  const now = Date.now();
  if (cache && now - cache.at < TTL_MS) return cache;
  try {
    const [categories, settings] = await Promise.all([
      supabase.from("categories").select("id, name, slug").order("position"),
      supabase.from("site_settings").select(SETTINGS_SELECT).eq("id", "default").maybeSingle(),
    ]);
    if (categories.error) throw categories.error;
    if (settings.error) throw settings.error;
    cache = {
      at: now,
      categories: (categories.data ?? []) as NavCategory[],
      settings: (settings.data ?? null) as SiteSettings | null,
    };
    return cache;
  } catch (error) {
    console.error("[site-seed] dados indisponíveis", error);
    return cache ?? { categories: [], settings: null };
  }
}
