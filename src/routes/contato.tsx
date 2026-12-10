import { createFileRoute } from "@tanstack/react-router";

import { LegalPageLayout, LegalSection } from "@/components/site/legal-page-layout";
import { STORE_URL } from "@/lib/site-urls";
import { useStoreInfo } from "@/lib/store-info";

const PAGE_URL = `${STORE_URL}/contato`;
const TITLE = "Fale com a ALNA";
const DESCRIPTION =
  "Dúvidas ou precisa de ajuda? Fale com a equipe da ALNA pelo WhatsApp ou Instagram.";

export const Route = createFileRoute("/contato")({
  head: () => ({
    meta: [
      { title: `Contato - ${TITLE}` },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:url", content: PAGE_URL },
    ],
    links: [{ rel: "canonical", href: PAGE_URL }],
  }),
  component: ContatoPage,
});

function ContatoPage() {
  const store = useStoreInfo();
  return (
    <LegalPageLayout title="Contato">
      <LegalSection heading="Dúvidas ou precisa de ajuda? Fale com a nossa equipe!">
        <p>
          Atendemos pelo WhatsApp, por e-mail e pelo Instagram. Conte com a gente antes, durante e
          depois da sua compra.
        </p>
        <a
          href={store.whatsappUrl || undefined}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center rounded-md bg-[#15803d] px-6 py-3 text-sm font-bold text-white transition-colors hover:bg-[#15803d]/90"
        >
          Falar no WhatsApp
        </a>
      </LegalSection>

      <LegalSection heading="Outros canais">
        <ul className="space-y-1">
          <li>
            WhatsApp: <a href={store.whatsappUrl || undefined}>{store.phone}</a>
          </li>
          <li>
            E-mail: <a href={`mailto:${store.email}`}>{store.email}</a>
          </li>
          {store.instagramUrl ? (
            <li>
              Instagram:{" "}
              <a href={store.instagramUrl} target="_blank" rel="noopener noreferrer">
                @{store.instagramHandle}
              </a>
            </li>
          ) : null}
          <li>
            {store.legalName} · CNPJ {store.cnpj}
          </li>
          {store.fullAddress ? <li>{store.fullAddress}</li> : null}
          {store.hours ? <li>Atendimento: {store.hours}</li> : null}
        </ul>
      </LegalSection>
    </LegalPageLayout>
  );
}
