import { useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";

import { supabase } from "@/integrations/supabase/client";

// Data the header, footer and cart all need. Shared query keys mean one request per page (instead of
// one per component) and the answer is reused while the visitor browses the store.
const STALE_MS = 10 * 60 * 1000;

export type NavCategory = { id: string; name: string; slug: string };

export type SiteSettings = {
  free_shipping_threshold_cents: number;
  cnpj: string | null;
  razao_social: string | null;
  phone: string | null;
  email: string | null;
  instagram_handle: string | null;
  address_street: string | null;
  address_neighborhood: string | null;
  address_zip: string | null;
  address_city: string | null;
  address_state: string | null;
  business_hours: string | null;
  store_name: string | null;
  whatsapp: string | null;
  facebook_url: string | null;
  /** Same number as the RECOMPENSA_INDICACAO coupon (kept in sync by a database trigger). */
  referral_reward_percent: number;
  /** Percentage of the BOAS_VINDAS coupon; null when that coupon is turned off (no welcome pop-up then). */
  welcome_coupon_percent: number | null;
};

export const SETTINGS_SELECT =
  "free_shipping_threshold_cents, cnpj, razao_social, store_name, phone, whatsapp, email, instagram_handle, facebook_url, address_street, address_neighborhood, address_zip, address_city, address_state, business_hours, referral_reward_percent, welcome_coupon_percent";

/** Header/footer data read on the server by the root route, so the first HTML already contains it. */
export type SiteSeed = { categories: NavCategory[]; settings: SiteSettings | null };

/** Server-read seed from the root route (undefined in the browser after the first load). */
const rootRouteApi = getRouteApi("__root__");

function useSiteSeed(): SiteSeed | undefined {
  return rootRouteApi.useLoaderData() as SiteSeed | undefined;
}

export function useCategories() {
  const seed = useSiteSeed();
  return useQuery({
    queryKey: ["site", "categories"],
    staleTime: STALE_MS,
    initialData: seed?.categories,
    queryFn: async (): Promise<NavCategory[]> => {
      const { data, error } = await supabase
        .from("categories")
        .select("id, name, slug")
        .order("position");
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useSiteSettings() {
  const seed = useSiteSeed();
  return useQuery({
    queryKey: ["site", "settings"],
    staleTime: STALE_MS,
    initialData: seed ? seed.settings : undefined,
    queryFn: async (): Promise<SiteSettings | null> => {
      const { data, error } = await supabase
        .from("site_settings")
        .select(SETTINGS_SELECT)
        .eq("id", "default")
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}
