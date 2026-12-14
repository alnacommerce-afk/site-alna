import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, ShoppingCart } from "lucide-react";

import { LegalPageLayout, LegalSection } from "@/components/site/legal-page-layout";
import { storeInfoFrom } from "@/lib/store-info";
import { fetchSiteSeed } from "@/lib/site-seed";

import { Button } from "@/components/ui/button";
import { freeShippingFrom } from "@/lib/free-shipping-setting";
import { STORE_URL } from "@/lib/site-urls";

const PAGE_URL = `${STORE_URL}/atacado`;
const TITLE = "Atacado de Utilidades Domésticas, Toalhas e Cozinha";
// The free-shipping value comes from Admin > Configurações (never typed here), so the text Google reads is always the current one.
const buildDescription = (freeShippingCents: number | null) =>
  `Compre em quantidade para revenda: utensílios de madeira, toalhas e mais. 5% de desconto a partir de R$ 250, frete grátis ${freeShippingFrom(freeShippingCents)} e nota fiscal.`;

// Link do WhatsApp do atacado: usa o número da configuração (Admin > Dados da loja).
const whatsappAtacadoUrl = (base: string) =>
  base
    ? `${base}?text=${encodeURIComponent("Olá! Quero comprar em quantidade na ALNA (atacado).")}`
    : undefined;

const FEATURED_GROUPS = [
  {
    heading: "Cozinha: utensílios de madeira",
    category: "cozinha",
    products: [
      {
        slug: "tabua-de-corte-madeira-antibacteriana-para-cozinha",
        name: "Tábua de corte de madeira",
      },
      {
        slug: "pilao-de-madeira-com-socador-para-temperos-e-alho",
        name: "Pilão de madeira com socador",
      },
      {
        slug: "rolo-de-massa-de-madeira-macica-para-pao-e-pizza",
        name: "Rolo de massa de madeira maciça",
      },
      { slug: "colher-de-madeira", name: "Colher de madeira" },
      {
        slug: "prato-de-madeira-pinus-redondo-22cm-servir",
        name: "Prato de madeira pinus redondo",
      },
      { slug: "bandeja-de-madeira-natural", name: "Bandeja de madeira natural" },
    ],
  },
  {
    heading: "Toalhas de banho e rosto",
    category: "toalhas",
    products: [
      { slug: "toalha-colore-500g-80x150", name: "Toalha de banho Banhão 500g" },
      { slug: "toalha-sublimar", name: "Toalha branca para sublimação" },
    ],
  },
  {
    heading: "Roupas e meias",
    category: "roupas",
    products: [
      { slug: "camiseta-protecao-uv-50-manga-longa-unissex", name: "Camiseta proteção UV 50+" },
      { slug: "short-tactel", name: "Short tactel de secagem rápida" },
      { slug: "meia-termica-para-frio-intenso-canelada-unissex", name: "Meia térmica canelada" },
    ],
  },
] as const;

export const Route = createFileRoute("/atacado")({
  // Runs on the server for the first request, so the HTML the crawlers receive already has the real value.
  loader: async () => {
    const seed = await fetchSiteSeed();
    return {
      freeShippingCents: seed.settings?.free_shipping_threshold_cents ?? null,
      store: storeInfoFrom(seed.settings),
    };
  },
  head: ({ loaderData }) => ({
    meta: [
      { title: `${TITLE} | Alna` },
      { name: "description", content: buildDescription(loaderData?.freeShippingCents ?? null) },
      { property: "og:title", content: TITLE },
      {
        property: "og:description",
        content: buildDescription(loaderData?.freeShippingCents ?? null),
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: PAGE_URL },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
    // Identificação da empresa para o Google: só dados já exibidos publicamente no site.
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "ALNA",
          legalName: loaderData?.store.legalName || undefined,
          taxID: loaderData?.store.cnpj || undefined,
          url: PAGE_URL,
          email: loaderData?.store.email || undefined,
          telephone: loaderData?.store.phone
            ? `+55 ${loaderData.store.phone.replace(/\D/g, "").slice(-11)}`
            : undefined,
          address: {
            "@type": "PostalAddress",
            addressLocality: loaderData?.store.city || undefined,
            addressRegion: loaderData?.store.state || undefined,
            addressCountry: "BR",
          },
        }),
      },
    ],
  }),
  component: AtacadoPage,
});

// Botão principal da página: grande, cor de destaque e com a vantagem logo abaixo, para quem chega
// de um anúncio saber exatamente o que fazer.
function BigCta({ freeShippingText }: { freeShippingText: string }) {
  return (
    <div className="pt-4">
      <Button
        asChild
        size="lg"
        className="h-16 w-full rounded-xl bg-gradient-to-r from-[#15803d] to-[#166534] px-8 text-lg font-extrabold shadow-xl shadow-[#15803d]/30 transition-transform hover:scale-[1.02] hover:from-[#166534] hover:to-[#14532d] sm:w-auto sm:min-w-[22rem]"
      >
        <a href="https://alna.sale/orcamento">
          <ShoppingCart className="mr-3 h-6 w-6" />
          Pedir orçamento
          <ArrowRight className="ml-3 h-6 w-6" />
        </a>
      </Button>
      <p className="mt-3 text-sm font-semibold text-[#12294f]">
        5% de desconto a partir de R$ 250 · Frete grátis {freeShippingText} · Nota fiscal
      </p>
    </div>
  );
}

function AtacadoPage() {
  const { freeShippingCents, store } = Route.useLoaderData();
  const WHATSAPP_ATACADO_URL = whatsappAtacadoUrl(store.whatsappUrl);
  const freeShippingText = freeShippingFrom(freeShippingCents);
  const freeShippingFromText = freeShippingFrom(freeShippingCents);

  return (
    <LegalPageLayout title={TITLE}>
      <LegalSection heading="Compre em quantidade para o seu negócio">
        <p>
          A ALNA vende para quem compra em volume: lojas, restaurantes, padarias, lanchonetes,
          buffets e revendedores. São utensílios de madeira para cozinha, toalhas de banho e rosto,
          roupas e utilidades domésticas, e as condições abaixo valem para{" "}
          <strong>todos os produtos do site</strong>. Monte o pedido direto no site ou peça um
          orçamento para quantidades maiores.
        </p>
        <BigCta freeShippingText={freeShippingText} />
      </LegalSection>

      <LegalSection heading="Condições para compras em quantidade">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>5% de desconto automático</strong> em compras a partir de R$ 250,00, sem código.
          </li>
          <li>
            <strong>Frete grátis</strong> em compras {freeShippingText}, para todo o Brasil.
          </li>
          <li>
            <strong>Nota fiscal</strong> para pessoa física e para empresas (CNPJ).
          </li>
          <li>Pagamento por Pix ou cartão de crédito.</li>
        </ul>
        <p>
          Sem pedido mínimo: o desconto de 5% vale a partir de R$ 250,00 em produtos, e o frete
          grátis {freeShippingFromText}.
        </p>
      </LegalSection>

      <LegalSection heading="O que você encontra para revenda">
        <p>
          Todo o catálogo vale para compra em quantidade. Veja alguns itens de cada categoria, as
          variações disponíveis e o estoque de cada um:
        </p>
        {FEATURED_GROUPS.map((group) => (
          <div key={group.category}>
            <h3 className="font-semibold text-[#12294f]">
              <Link
                to="/loja"
                search={{ categoria: group.category }}
                className="hover:text-[#15803d] hover:underline"
              >
                {group.heading}
              </Link>
            </h3>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {group.products.map((product) => (
                <li key={product.slug}>
                  <Link
                    to="/produto/$slug"
                    params={{ slug: product.slug }}
                    className="font-semibold text-[#15803d] hover:underline"
                  >
                    {product.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
        <p>
          <Link
            to="/loja"
            search={{ categoria: undefined }}
            className="font-semibold text-[#15803d] hover:underline"
          >
            Ver todos os produtos da loja
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection heading="Como comprar em quantidade">
        <ol className="list-decimal space-y-1 pl-5">
          <li>
            Escolha os produtos (de qualquer categoria) e as quantidades na loja e adicione ao
            carrinho.
          </li>
          <li>
            Frete grátis e 5% OFF são condições separadas: o frete tem o próprio valor mínimo
            (informado acima) e o 5% OFF entra sozinho a partir de R$ 250,00.
          </li>
          <li>Informe o CEP no carrinho para ver o frete e o prazo de entrega.</li>
          <li>Finalize com Pix ou cartão. Se precisar de nota fiscal, é só avisar.</li>
        </ol>
        <p>
          Precisa de uma quantidade maior do que a disponível no site? Peça um orçamento na página{" "}
          <a
            href="https://alna.sale/orcamento"
            className="font-semibold text-[#15803d] hover:underline"
          >
            Orçamento
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection heading="Orçamento para a sua compra">
        <p>
          Prefere receber uma proposta? Monte o seu pedido na página{" "}
          <a
            href="https://alna.sale/orcamento"
            className="font-semibold text-[#15803d] hover:underline"
          >
            Orçamento
          </a>{" "}
          (sem sair do site) e nosso time responde pelo telefone ou e-mail informado.
        </p>
      </LegalSection>

      <LegalSection heading="Quem somos">
        <p>
          A loja é operada pela <strong>{store.legalName}</strong>, CNPJ {store.cnpj}
          {store.fullAddress ? `, com sede em ${store.fullAddress}` : ""}. Vendemos com nota fiscal
          e entregamos em todo o Brasil.
        </p>
        <p>
          Contato: WhatsApp{" "}
          <a
            href={WHATSAPP_ATACADO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#15803d] hover:underline"
          >
            {store.phone}
          </a>{" "}
          ·{" "}
          <a
            href={`mailto:${store.email}`}
            className="font-semibold text-[#15803d] hover:underline"
          >
            {store.email}
          </a>
          . Veja também{" "}
          <Link to="/sobre" className="font-semibold text-[#15803d] hover:underline">
            Sobre
          </Link>
          ,{" "}
          <Link to="/contato" className="font-semibold text-[#15803d] hover:underline">
            Contato
          </Link>
          ,{" "}
          <Link
            to="/politica-de-privacidade"
            className="font-semibold text-[#15803d] hover:underline"
          >
            Política de Privacidade
          </Link>
          ,{" "}
          <Link to="/termos-de-uso" className="font-semibold text-[#15803d] hover:underline">
            Termos de Uso
          </Link>{" "}
          e{" "}
          <Link
            to="/politica-de-troca-e-devolucao"
            className="font-semibold text-[#15803d] hover:underline"
          >
            Troca e Devolução
          </Link>
          .
        </p>
      </LegalSection>

      <LegalSection heading="Perguntas frequentes">
        <div>
          <h3 className="font-semibold text-[#12294f]">Tem pedido mínimo?</h3>
          <p>
            Não. O desconto de 5% é para compras a partir de R$ 250,00 e o frete grátis para compras{" "}
            {freeShippingText}.
          </p>
        </div>
        <div>
          <h3 className="font-semibold text-[#12294f]">A ALNA emite nota fiscal?</h3>
          <p>Sim, para CPF e para CNPJ. Informe o documento no checkout.</p>
        </div>
        <div>
          <h3 className="font-semibold text-[#12294f]">Vocês entregam em todo o Brasil?</h3>
          <p>
            Sim. O valor e o prazo do frete aparecem no carrinho e na página de cada produto quando
            você informa o CEP.
          </p>
        </div>
        <div>
          <h3 className="font-semibold text-[#12294f]">Quais as formas de pagamento?</h3>
          <p>Pix ou cartão de crédito em até 12x no cartão.</p>
          <p>
            Bandeiras de crédito aceitas: Visa, Mastercard, Elo, Diners Club, Discover, American
            Express e Hipercard.
          </p>
        </div>
        <div>
          <h3 className="font-semibold text-[#12294f]">
            Posso comprar uma quantidade maior do que a do site?
          </h3>
          <p>
            Sim. Na página{" "}
            <a
              href="https://alna.sale/orcamento"
              className="font-semibold text-[#15803d] hover:underline"
            >
              Orçamento
            </a>{" "}
            você informa o produto e a quantidade desejada, e nosso time responde pelo telefone ou
            e-mail informado.
          </p>
        </div>
      </LegalSection>
      <div className="mt-10 rounded-2xl bg-[#f0fdf4] p-6">
        <p className="text-lg font-bold text-[#12294f]">Pronto para montar o seu pedido?</p>
        <BigCta freeShippingText={freeShippingText} />
      </div>
    </LegalPageLayout>
  );
}
