import { createFileRoute } from "@tanstack/react-router";

import { PrecificacaoPage } from "./index";

export const Route = createFileRoute("/admin/marketing/precificacao/unid")({
  head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
  component: () => <PrecificacaoPage aba="unidade" />,
});
