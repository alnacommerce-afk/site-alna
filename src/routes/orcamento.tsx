import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2 } from "lucide-react";

import { QuoteForm } from "@/components/orcamento/quote-form";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { Button } from "@/components/ui/button";
import { freeShippingFrom } from "@/lib/free-shipping-setting";
import { fetchSiteSeed } from "@/lib/site-seed";
import { STORE_URL } from "@/lib/site-urls";

const PAGE_URL = `${STORE_URL}/orcamento`;
const TITLE = "Peça orçamento de utilidades e toalhas em quantidade";
const DESCRIPTION =
  "Orçamento para revenda e uso profissional: utensílios de madeira e toalhas, sem pedido mínimo e com nota fiscal. Preencha o formulário e nosso time responde.";

export const Route = createFileRoute("/orcamento")({
  // Roda no servidor na primeira visita: o texto e os dados da loja já chegam no HTML.
  loader: async () => {
    const seed = await fetchSiteSeed();
    return {
      freeShippingCents: seed.settings?.free_shipping_threshold_cents ?? null,
    };
  },
  head: () => ({
    meta: [
      { title: `${TITLE} | ALNA` },
      { name: "description", content: DESCRIPTION },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: PAGE_URL },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
  }),
  component: OrcamentoPage,
});

function OrcamentoPage() {
  const { freeShippingCents } = Route.useLoaderData();

  const beneficios = [
    "Sem pedido mínimo",
    "Nota fiscal em toda compra",
    `Frete grátis ${freeShippingFrom(freeShippingCents)}`,
    "5% de desconto automático a partir de R$ 250",
    "Nosso time analisa o pedido e responde pelo telefone ou e-mail que você informar",
  ];

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-[#12294f]">
      <SiteHeader />
      <section className="bg-white">
        <div className="mx-auto max-w-4xl px-4 py-10 text-center md:py-14">
          <h1 className="text-balance text-3xl font-extrabold leading-tight md:text-4xl">
            Peça orçamento de utilidades e toalhas em quantidade
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-[#12294f]/80 md:text-lg">
            Para revenda e uso profissional. Sem pedido mínimo, com nota fiscal, frete grátis{" "}
            {freeShippingFrom(freeShippingCents)} e 5% automático a partir de R$ 250.
          </p>
          <div className="mt-6">
            <Button
              asChild
              className="h-12 bg-[#15803d] px-8 text-base font-bold text-white hover:bg-[#15803d]/90"
            >
              <a href="#formulario">Pedir orçamento</a>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-8 md:py-10" aria-labelledby="titulo-beneficios">
        <h2 id="titulo-beneficios" className="sr-only">
          Vantagens
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {beneficios.map((texto) => (
            <li
              key={texto}
              className="flex items-start gap-3 rounded-lg border border-[#12294f]/10 bg-white p-4 text-[15px] font-medium"
            >
              <CheckCircle2 aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-[#15803d]" />
              <span>{texto}</span>
            </li>
          ))}
        </ul>
      </section>

      <section
        id="formulario"
        className="mx-auto max-w-5xl scroll-mt-24 px-4 pb-12"
        aria-labelledby="titulo-formulario"
      >
        <div className="rounded-xl border border-[#12294f]/10 bg-white p-4 shadow-sm md:p-8">
          <h2 id="titulo-formulario" className="mb-6 text-2xl font-extrabold">
            Monte seu orçamento
          </h2>
          <QuoteForm />
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
