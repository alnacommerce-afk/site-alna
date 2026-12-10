// Fonte única dos dados da loja exibidos no site: tudo vem de Admin > Configurações > Dados da loja
// (site_settings). Nada é escrito à mão aqui. Os valores já chegam pelo root route (sem requisição extra).
// Quando um campo está vazio, o elemento que o usa some em vez de mostrar um valor antigo.
import type { SiteSettings } from "@/lib/site-data";
import { useSiteSettings } from "@/lib/site-data";

export type StoreInfo = {
  storeName: string;
  legalName: string;
  cnpj: string;
  phone: string;
  /** Só dígitos, com DDI (ex.: 5551994911125). */
  whatsappDigits: string;
  /** Link wa.me pronto, ou "" quando o WhatsApp não está configurado. */
  whatsappUrl: string;
  email: string;
  instagramHandle: string;
  /** Link do Instagram, ou "" quando não está configurado. */
  instagramUrl: string;
  facebookUrl: string;
  city: string;
  state: string;
  /** "Brusque/SC", ou "" quando não há cidade. */
  cityState: string;
  street: string;
  neighborhood: string;
  zip: string;
  /** Endereço completo: "R. Luiz Rafael Flor, 450, Nova Brasília, Brusque/SC, CEP 88352-553". */
  fullAddress: string;
  hours: string;
};

export function storeInfoFrom(s: SiteSettings | null | undefined): StoreInfo {
  const whatsappDigits = (s?.whatsapp ?? "").replace(/\D/g, "");
  const handle = (s?.instagram_handle ?? "").replace(/^@/, "").trim();
  const city = s?.address_city?.trim() ?? "";
  const state = s?.address_state?.trim() ?? "";
  return {
    storeName: s?.store_name?.trim() || "ALNA",
    legalName: s?.razao_social?.trim() ?? "",
    cnpj: s?.cnpj?.trim() ?? "",
    phone: s?.phone?.trim() ?? "",
    whatsappDigits,
    whatsappUrl: whatsappDigits ? `https://wa.me/${whatsappDigits}` : "",
    email: s?.email?.trim() ?? "",
    instagramHandle: handle,
    instagramUrl: handle ? `https://www.instagram.com/${handle}` : "",
    facebookUrl: s?.facebook_url?.trim() ?? "",
    city,
    state,
    cityState: city ? (state ? `${city}/${state}` : city) : "",
    street: s?.address_street?.trim() ?? "",
    neighborhood: s?.address_neighborhood?.trim() ?? "",
    zip: s?.address_zip?.trim() ?? "",
    fullAddress: [
      s?.address_street?.trim(),
      s?.address_neighborhood?.trim(),
      city ? (state ? `${city}/${state}` : city) : "",
      s?.address_zip?.trim() ? `CEP ${s.address_zip.trim()}` : "",
    ]
      .filter(Boolean)
      .join(", "),
    hours: s?.business_hours?.trim() ?? "",
  };
}

export function useStoreInfo(): StoreInfo {
  const { data } = useSiteSettings();
  return storeInfoFrom(data ?? null);
}
