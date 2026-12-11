import { Link } from "@tanstack/react-router";
import { Clock, Instagram, Mail, MapPin, Phone } from "lucide-react";

import { useCategories } from "@/lib/site-data";
import { SITE_URL } from "@/lib/site-urls";
import { useStoreInfo } from "@/lib/store-info";
import logoAlnaTransparent from "@/assets/brand/logo-alna.png";
import { openCookiePreferences } from "@/lib/cookies/consent";

export function SiteFooter() {
  const year = new Date().getFullYear();
  const { data: categories = [] } = useCategories();
  const store = useStoreInfo();

  return (
    <footer className="bg-[#12294f] text-white">
      <div className="border-b border-white/10 bg-[#15803d]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-4 text-center sm:flex-row sm:text-left">
          <p className="text-sm font-medium">
            Dúvidas ou precisa de ajuda? Fale com a nossa equipe!
          </p>
          <a
            href={store.whatsappUrl || undefined}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-md bg-white px-4 py-2 text-sm font-semibold text-[#15803d] transition-colors hover:bg-white/90"
          >
            Falar no WhatsApp
          </a>
        </div>
      </div>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <img src={logoAlnaTransparent} alt="ALNA" className="h-12 w-auto" />
          <p className="mt-3 text-sm text-white/70">
            Utensílios de madeira para cozinha e itens de cama, mesa e banho que trazem
            praticidade e bem-estar para sua casa.
          </p>
          {store.cnpj ? <p className="mt-4 text-xs text-white/50">CNPJ: {store.cnpj}</p> : null}
          {store.legalName ? (
            <p className="text-xs text-white/50">Razão Social: {store.legalName}</p>
          ) : null}
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white/90">
            Institucional
          </h3>
          <ul className="space-y-2 text-sm text-white/70">
            <li>
              <a href={SITE_URL} className="hover:text-white">
                Home
              </a>
            </li>
            <li>
              <Link to="/loja" search={{ categoria: undefined }} className="hover:text-white">
                Loja
              </Link>
            </li>
            <li>
              <Link to="/atacado" className="hover:text-white">
                Atacado
              </Link>
            </li>
            <li>
              <Link to="/sobre" className="hover:text-white">
                Sobre
              </Link>
            </li>
            <li>
              <Link to="/contato" className="hover:text-white">
                Contato
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white/90">
            Categorias
          </h3>
          <ul className="space-y-2 text-sm text-white/70">
            {categories.length === 0 ? null : (
              categories.map((category) => (
                <li key={category.id}>
                  <Link
                    to="/loja/$categoria"
                    params={{ categoria: category.slug }}
                    className="hover:text-white"
                  >
                    {category.name}
                  </Link>
                </li>
              ))
            )}
          </ul>

          <h3 className="mb-3 mt-6 text-sm font-semibold uppercase tracking-wide text-white/90">
            Políticas
          </h3>
          <ul className="space-y-2 text-sm text-white/70">
            <li>
              <Link to="/politica-de-privacidade" className="hover:text-white">
                Política de Privacidade
              </Link>
            </li>
            <li>
              <button type="button" onClick={openCookiePreferences} className="text-left hover:text-white">
                Preferências de cookies
              </button>
            </li>
            <li>
              <Link to="/termos-de-uso" className="hover:text-white">
                Termos de Uso
              </Link>
            </li>
            <li>
              <Link to="/politica-de-troca-e-devolucao" className="hover:text-white">
                Trocas e Devoluções
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-white/90">
            Atendimento
          </h3>
          <ul className="space-y-2 text-sm text-white/70">
            {store.phone ? (
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 shrink-0" /> {store.phone}
              </li>
            ) : null}
            {store.email ? (
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0" />
                <a href={`mailto:${store.email}`} className="hover:underline">
                  {store.email}
                </a>
              </li>
            ) : null}
            {store.instagramHandle ? (
              <li className="flex items-center gap-2">
                <Instagram className="h-4 w-4 shrink-0" />
                <a href={store.instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:underline">
                  @{store.instagramHandle}
                </a>
              </li>
            ) : null}
            {store.fullAddress ? (
              <li className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{store.fullAddress}</span>
              </li>
            ) : null}
            {store.hours ? (
              <li className="flex items-start gap-2">
                <Clock className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{store.hours}</span>
              </li>
            ) : null}
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-xs text-white/60">
        <p>
          Pague no Pix ou no cartão em até 12x no cartão. Bandeiras de crédito aceitas: Visa,
          Mastercard, Elo, Diners Club, Discover, American Express e Hipercard.
        </p>
        <p className="mt-2 text-white/50">Copyright © {year} ALNA</p>
      </div>
    </footer>
  );
}
