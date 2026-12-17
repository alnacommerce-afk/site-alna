import { createFileRoute } from "@tanstack/react-router";

import { PrecificacaoPage } from "./index";

export const Route = createFileRoute("/admin/marketing/precificacao/kit")({
  head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
  component: () => <PrecificacaoPage aba="kit" />,
});
