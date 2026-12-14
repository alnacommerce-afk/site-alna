import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { CreditCard, Gift, Menu, ShieldCheck, ShoppingCart, Truck, User, X } from "lucide-react";
import { useCategories, useSiteSettings } from "@/lib/site-data";
import { SITE_URL } from "@/lib/site-urls";
import { Skeleton } from "@/components/ui/skeleton";
import { formatCentsToBRL } from "@/lib/money";
import { useCart } from "@/lib/cart/cart-context";
import logoAlna from "@/assets/brand/logo-alna.png";
import { WhatsappIcon } from "@/components/site/whatsapp-float-button";
import { useStoreInfo } from "@/lib/store-info";
import { HeaderSearch } from "@/components/site/header-search";
import {} from "@/components/ui/dropdown-menu";

// Categoria aberta pelo link LOJA do menu (a que mais vende). Slug da categoria em Admin > Categorias.
const LOJA_CATEGORIA_DESTAQUE = "cozinha";

export function SiteHeader() {
  const { itemCount, ready } = useCart();
  const { data: categories = [] } = useCategories();
  const { data: settings } = useSiteSettings();
  const store = useStoreInfo();
  const freeShippingThresholdCents = settings?.free_shipping_threshold_cents ?? null;
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="relative z-30 bg-white shadow-sm">
      <div className="bg-[#15803d] text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-6 gap-y-1 px-4 py-1.5 text-xs font-medium">
          {freeShippingThresholdCents ? (
            <span className="reveal flex items-center gap-1.5 font-bold">
              <Gift className="h-3.5 w-3.5" /> Frete grátis a partir de{" "}
              {formatCentsToBRL(freeShippingThresholdCents)}
            </span>
          ) : null}
          <span className="hidden items-center gap-1.5 sm:flex">
            <Truck className="h-3.5 w-3.5" /> Frete para todo o Brasil
          </span>
          <span className="hidden items-center gap-1.5 sm:flex">
            <CreditCard className="h-3.5 w-3.5" /> Parcele em até 12x no cartão
          </span>
          <span className="hidden items-center gap-1.5 sm:flex">
            <ShieldCheck className="h-3.5 w-3.5" /> Pague no Pix ou no cartão
          </span>
        </div>
      </div>

      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3">
        <a href={SITE_URL} className="shrink-0">
          <img src={logoAlna} alt="ALNA" width={97} height={40} className="h-10 w-auto" />
        </a>

        <div className="hidden flex-1 items-center md:flex">
          <HeaderSearch />
        </div>

        <nav className="ml-auto flex items-center gap-4 text-sm font-medium text-[#12294f]">
          <Link to="/conta" className="hidden items-center gap-1.5 hover:text-[#15803d] sm:flex">
            <User className="h-4 w-4" /> Minha Conta
          </Link>
          <Link to="/carrinho" className="flex items-center gap-1.5 hover:text-[#15803d]">
            <ShoppingCart className="h-4 w-4" />
            <span className="hidden sm:inline">Carrinho</span> {ready ? itemCount : ""}
          </Link>
          <a
            href={store.whatsappUrl || undefined}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Falar no WhatsApp"
            className="flex items-center text-[#25d366] hover:opacity-80"
          >
            <WhatsappIcon className="h-6 w-6" />
          </a>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            aria-label={menuOpen ? "Fechar menu" : "Abrir menu"}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#e2e8f0] bg-white text-[#12294f] md:hidden"
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </nav>
      </div>

      <nav
        id="site-menu"
        aria-label="Principal"
        className={`border-t border-[#12294f]/10 ${menuOpen ? "block" : "hidden"} md:block`}
      >
        <div className="mx-auto flex max-w-6xl flex-col px-4 text-sm font-semibold tracking-wide text-[#12294f] md:flex-row md:items-center md:justify-start md:gap-6 md:py-2.5">
          {/* No celular a busca fica dentro do menu (no desktop ela já está na barra do topo). */}
          <div className="pt-3 md:hidden">
            <HeaderSearch onSearch={() => setMenuOpen(false)} />
          </div>
          <a
            href={SITE_URL}
            className="whitespace-nowrap border-b border-[#12294f]/10 py-3 hover:text-[#15803d] md:border-0 md:py-0"
          >
            HOME
          </a>
          {/* LOJA abre a categoria que mais vende; "Todas as categorias" na faixa abaixo leva ao catálogo completo. */}
          <Link
            to="/loja/$categoria"
            params={{ categoria: LOJA_CATEGORIA_DESTAQUE }}
            className="whitespace-nowrap border-b border-[#12294f]/10 py-3 hover:text-[#15803d] md:border-0 md:py-0"
          >
            LOJA
          </Link>
          <a
            href={`${SITE_URL}/atacado`}
            className="whitespace-nowrap border-b border-[#12294f]/10 py-3 hover:text-[#15803d] md:border-0 md:py-0"
          >
            ATACADO
          </a>
          <a
            href="https://alna.sale/orcamento"
            className="whitespace-nowrap border-b border-[#12294f]/10 py-3 hover:text-[#15803d] md:border-0 md:py-0"
          >
            ORÇAMENTO
          </a>

          <Link
            to="/sobre"
            className="whitespace-nowrap border-b border-[#12294f]/10 py-3 hover:text-[#15803d] md:border-0 md:py-0"
          >
            SOBRE
          </Link>
          <Link to="/contato" className="whitespace-nowrap py-3 hover:text-[#15803d] md:py-0">
            CONTATO
          </Link>
        </div>
      </nav>
      {categories.length > 0 ? (
        <nav aria-label="Categorias" className="border-t border-[#12294f]/10 bg-white">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 overflow-x-auto px-3 py-2.5 text-xs font-medium text-[#12294f] md:justify-start md:gap-6 md:px-4 md:text-sm">
            {categories.map((category) => (
              <Link
                key={category.id}
                to="/loja/$categoria"
                params={{ categoria: category.slug }}
                className="whitespace-nowrap hover:text-[#15803d]"
              >
                {category.name}
              </Link>
            ))}
            <Link
              to="/loja"
              search={{ categoria: undefined }}
              className="whitespace-nowrap font-bold hover:text-[#15803d]"
            >
              Todas as categorias
            </Link>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
