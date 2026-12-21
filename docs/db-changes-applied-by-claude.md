# Mudanças de banco aplicadas direto no Supabase (fora de `supabase/migrations/`)

## 14/12/2026 — Tabela `orcamentos` + função `submit-quote` (página /orcamento)
- **Migração `orcamentos_pedido_site`:** tabela `public.orcamentos` (id, created_at, status `novo|em_contato|concluido|arquivado`, nome, telefone, email, cidade, uf, cep, observacoes, itens jsonb, consentimento_at, ip_hash, email_status `pendente|enviado|falhou`, email_error, email_sent_at). RLS ligado: sem política para anônimo; admin lê, atualiza e apaga (`has_role(auth.uid(),'admin')`). Índices em created_at, (ip_hash, created_at) e (email, created_at).
- **Função `submit-quote` v1** (verify_jwt false, em `supabase/config.toml`): valida, confere honeypot e limites, grava, envia o e-mail e registra o resultado. Usa `_shared/send-email.ts`, que ganhou o parâmetro opcional `replyTo` (os outros e-mails continuam com contato@alna.sale).
- **Testes feitos sem gravar nada:** telefone inválido (400), honeypot (200 sem gravar), produto inexistente (400). Linhas gravadas após os testes: 0.
- **Reversão:** `drop table public.orcamentos;` e excluir a função `submit-quote` no painel do Supabase. A mudança em `send-email.ts` é inofensiva (sem `replyTo` vale o padrão).

## 08/12/2026 — Pedido 79a722c7 marcado como tratado
`update orders set review_request_sent_at = now()` no pedido 79a722c7, sem enviar e-mail: o dono decidiu não disparar para compras antigas. Desfazer: `update orders set review_request_sent_at = null where id = '79a722c7-ea3b-40e9-bca5-fc60581b9750'`.

## 08/12/2026 — Função send-review-requests v5 (chave obrigatória)
Publicada com verificação da chave service_role no cabeçalho Authorization (sem a chave: 401). Sem mudança no banco.

## 08/12/2026 — Função send-review-requests v3 (só o link)
Publicada no Supabase (projeto ogxsdptftgxrujkfscvi), sem agendamento. O link do e-mail passou de /avaliar/<pedido> para /conta/avaliacoes. Nenhuma mudança no banco. Reversão: publicar de novo a versão 2 (link /avaliar/<pedido>).

## 16/11/2026 — Verificação obrigatória (somente código/dependência)
Tipo de `window.dataLayer` declarado em `src/lib/analytics/gtm.ts`; `@supabase/supabase-js` alinhado à versão 2.119.0 em package.json/bun.lock para resolver a dependência ausente no verificador. Nenhuma alteração no banco, política, função publicada ou medição comercial. Reversão: remover a declaração e restaurar a versão anterior da dependência, ciente de que os erros de verificação voltam.

Estas mudanças foram aplicadas pelo Claude via ferramenta de migração do Supabase em 01–07/10/2026. **Não estão em
`supabase/migrations/` de propósito**: se o Lovable tentasse reaplicar arquivos de migração que já existem no banco, a
publicação poderia falhar. Este documento é o registro do que existe no banco, para reconstruir se for preciso.
A versão aplicada de cada uma aparece na tabela de migrações do Supabase (nome entre parênteses).

## marketing_campaigns_and_order_utm (20261001120941)
Tabela `marketing_campaigns` (nome + `utm_campaign` único; só admin lê/escreve) e `orders.utm_campaign`.

## nps_feedback_text (20261007122331)
`orders.nps_feedback text` — texto que o cliente escreve na pesquisa quando dá nota de 0 a 5.

## google_review_stats (20261007124249)
Tabela `google_review_stats` (linha `id='default'`, `star_1..star_5`); só admin. Alimenta o quadro "Notas do Google"
em Admin > Marketing > NPS. Começou com `star_5 = 8`.

## coupon_min_order_and_alna5off (20261007134620)
`coupons.min_order_cents integer not null default 0`. O cupom `ALNA5%OFF` (5%) já existia desde 16/09/2026; a migração
só definiu o mínimo de R$ 250 (25000).

## coupon_usage_limits_and_alerts (20261007141752)
- `coupons`: `max_uses` (nulo = sem limite), `uses_count`, `show_on_site`, `alerted_5_at`, `alerted_1_at`.
- `orders.coupon_counted_at` + gatilho `orders_count_coupon_use` (função `count_coupon_use_on_paid`): conta **um uso
  quando o pedido é pago pela primeira vez** (paid/shipped/completed). O saldo `max_uses - uses_count` pode ficar
  **negativo** — a compra do cliente nunca é barrada. Avisa o admin por e-mail (função `coupon-alert-hooks`, via
  `pg_net`) quando restam 5, quando resta 1 e a cada uso além do limite.
- Gatilho `coupons_reset_alerts`: ao aumentar `max_uses`, os avisos de 5 e de 1 voltam a valer.
- Modelo de e-mail `coupon_alert`.
- Valores iniciais: `max_uses = 10` em `ALNA5%OFF`, `INDICA5%OFF` e `NOVIDADE5%OFF`; `show_on_site = true` em
  `ALNA5%OFF`; modelo `weekly_marketing` ligado a `NOVIDADE5%OFF` e `referral_reward` ligado a `INDICA5%OFF`.
  `ALNA10%OFF` (e-mail de carrinho abandonado) continua sem limite.

Cupons em uso: `ALNA5%OFF` (atacado, acima de R$ 250, divulgado no site com termômetro), `INDICA5%OFF` (indicação),
`NOVIDADE5%OFF` (e-mail semanal) e `ALNA10%OFF` (carrinho abandonado 24h).

## personal_cart_coupons (aplicada em 07/10/2026)
- `coupons.personal_for_email` e `coupons.auto_generated`: cupom pessoal do e-mail de carrinho abandonado de 24h.
- Regras (função `supabase/functions/_shared/personal-coupon.ts`): o cupom ligado ao modelo `cart_reminder_24h`
  (`ALNA10%OFF`, que segue ativo por causa dos panfletos) serve só de **molde** (percentual e mínimo). Cada e-mail
  recebe um código `VOLTA-XXXXXX` de **uso único**, amarrado ao e-mail do cliente, válido por **7 dias**.
  Se o cliente abandonar de novo com o código ainda válido e não usado, recebe **o mesmo código**; se o último foi
  emitido há menos de **30 dias** (venceu ou foi usado), o e-mail sai **sem cupom**; depois de 30 dias, código novo.
- O uso conta quando o pagamento é confirmado (mesmo gatilho dos outros cupons). Cupons automáticos não disparam os
  avisos de 5/1 uso ao admin. No `checkout-create`, cupom pessoal é estrito: outro e-mail, já usado ou vencido
  devolve erro explicado em vez de ser ignorado.
- `ALNA10%OFF` ganhou `max_uses = 10` (aviso e termômetro, nunca bloqueia), editável em Admin > Marketing > Cupons.
- O modelo de e-mail `cart_reminder_24h` agora usa os campos `{{chamada}}` (assunto) e `{{cupom_bloco_html}}` (some
  quando o cliente não tem direito a cupom novo).
- Admin > Cupons esconde os cupons automáticos e mostra o contador "X cupons pessoais gerados, Y já usados".

## pricing_coupon_and_shipping_pct (aplicada em 07/10/2026)
- `product_variants.coupon_avg_pct` e `product_variants.shipping_cost_pct` (padrão 0, por variação): entram no
  divisor da fórmula de preço em Admin > Marketing > Precificação, junto com imposto, cartão e margem:
  `preço = custo ÷ [1 − (imposto + cartão + margem + cupom + frete)%]`.
- ATENÇÃO: a Precificação **aplica o preço sozinha, na hora**, sempre que qualquer % muda (comportamento antigo da
  tela). Por isso "Aplicar a todos" e "Usar média real" nas colunas de cupom e de frete pedem uma confirmação que
  mostra o antes/depois da soma dos preços; os campos por linha são editáveis a qualquer momento.
- "Usar média real" nunca preenche sozinho. Média de cupom = descontos ÷ valor vendido (antes do cupom); média de
  frete = etiquetas pagas pela loja ÷ valor vendido em produtos (sem o frete que o cliente pagou, que financia
  a etiqueta, e já sem o cupom); ambas sobre pedidos pagos/enviados/concluídos nos últimos 90 dias
  (`src/lib/admin/sales-averages.ts`). A coluna "Frete até a capital" foi removida da tela.
- Telas novas/alteradas: Cupons (quadro "Média de uso do cupom" com 30/60/90 dias) e "Gasto com frete"
  (`/admin/marketing/gasto-frete`, 7 e 30 dias, etiqueta zerada quando o cliente pagou o frete).

## order_status_emails_and_survey_text (aplicada em 07/10/2026)
- `orders.shipped_email_sent_at`: marca que o e-mail "Pedido enviado" já saiu (garante 1 só por pedido; pedidos que
  já tinham código de rastreio foram marcados na hora, para ninguém receber aviso retroativo).
- Novos modelos de e-mail: `order_shipped` (código de rastreio), `order_cancelled` (pagamento recusado/cancelado, "nada
  foi cobrado") e `order_refunded` (estorno registrado). Editáveis em Admin > Marketing > Fluxo de E-mail.
- `post_purchase_nps` reescrito: assunto "Como foi a sua compra na ALNA, {{nome}}?", sem promessa de desconto por
  participar; botão "Responder a pesquisa".
- Quando sai cada e-mail: "enviado" quando a etiqueta é gerada e o código existe (se o código só aparecer depois,
  o `sync-delivery-status` envia nessa hora); "cancelado" em recusa de cartão/reprovação de risco (e em
  PAYMENT_DELETED só se o pedido já estava pago); "estorno" em PAYMENT_REFUNDED/PARTIALLY_REFUNDED. Todos só
  disparam na mudança de situação, então reenvio do webhook pela Asaas não duplica.

## order_prepared_and_posted_emails (aplicada em 07/10/2026) — substitui o "Pedido enviado" acima
- O e-mail "Pedido enviado" dizia "a caminho" cedo demais (a etiqueta só significa que o pacote foi embalado). Foi
  trocado por dois: `order_prepared` ("preparado para envio, será deixado no ponto de coleta", sai ao gerar a etiqueta,
  sem precisar de código) e `order_posted` ("já foi deixado no ponto de coleta" + código de rastreio + link
  `https://www.melhorrastreio.com.br/app/jet/<código>`, sai quando o Melhor Envio informa `posted_at`, na conferência
  de até 30 min). O modelo `order_shipped` foi apagado.
- Novas colunas `orders.prepared_email_sent_at` e `orders.posted_email_sent_at` (uma só mensagem de cada por pedido).
  `orders.shipped_email_sent_at` ficou sem uso (pode ser apagada depois). Pedidos já concluídos foram marcados para não
  receber nada retroativo.
- `sync-delivery-status` também reenvia o "preparado" se o envio na geração da etiqueta falhou (rede de segurança).

## sync_order_step_texts_and_cron_10min (aplicada em 07/10/2026)
- Regra do dono: status e textos do pedido iguais em todos os lugares (Minha Conta, página do pedido, admin, e-mails, mapa).
  Etapas e nomes padrão: "Pagamento confirmado" → "Pedido preparado para envio" (etiqueta gerada, aparece na hora) →
  "Deixado no ponto de coleta" (Melhor Envio informa `posted_at`) → "Pedido entregue".
- `track_order_events()` e os eventos já gravados (`label_generated`, `posted`) usam o novo texto.
- `sync-delivery-status` (cron `sync-delivery-status`, job 2) passou de `*/30` para `*/10 * * * *`: Minha Conta e e-mails
  chegam no máximo 10 min depois do Melhor Envio.
- Página do pedido (`/pedido/<id>`): mostra a linha do tempo assim que existe etiqueta (não espera mais o código de
  rastreio), consulta o Melhor Envio ao vivo pelo id do envio e deixou de expor o link "Ver etiqueta de envio" ao cliente
  (`get-order-status` não devolve mais `label_url`); ganhou o link "Acompanhar a entrega" (melhorrastreio, J&T).

## selo "Preparado para envio" (07/10/2026, só front-end)
- O pedido vira `shipped` ao gerar a etiqueta. Enquanto o ponto de coleta não bipar, o selo mostra **"Preparado para envio"**
  em Minha Conta (usa o evento `posted` de `order_events`) e em Admin > Pedidos (usa o status ao vivo do Melhor Envio:
  pending/generated/released). Depois do bip vira "Enviado"; entregue continua "Concluído". Sem mudança no banco.

## marketing_campaign_every_20_days (aplicada em 07/10/2026)
- **E-mail "Obrigado! Indique e ganhe 5%" (`nps_thank_you`) descontinuado**: modelo apagado; `submit-nps-survey` e `record-nps` não o enviam
  mais (a própria página da pesquisa agradece e mostra o link de indicação para nota 5+).
- **Lista de marketing:** nota **0 a 3 fica de fora; 4 a 10 entra** (quem já cancelou o recebimento não volta).
- **Campanha única a cada 20 dias** para TODA a lista (antes era um ritmo por pessoa: 15/20/15 dias). `send-weekly-marketing`
  (cron diário 10:00 UTC) só dispara quando passaram 20 dias de `site_settings.marketing_last_campaign_at` (relógio iniciado em
  07/10/2026 → 1ª campanha em 27/10/2026). Mostra os produtos publicados desde a campanha anterior (mais novos primeiro, até 6);
  sem novidades usa os produtos escolhidos no modelo; sem nenhum, espera. Lista vazia também espera sem gastar o ciclo.
- **Cupom:** o modelo `weekly_marketing` usa `RECOMPRA5%OFF` (estava em 10% por engano, corrigido para 5%, limite de 10 usos
  que só avisa). Modelo reescrito ("Chegaram novidades na ALNA para você") com botão "Ver todas as novidades".
- **Rodapé de cancelamento** (marketing e lembretes de carrinho): "Esta mensagem foi enviada para o e-mail X. Se não quiser
  receber esses e-mails da ALNA, cancele o recebimento AQUI." O clique em AQUI põe o e-mail na lista de cancelados e o remove de
  `marketing_subscribers` (função `unsubscribe-email`).
- E-mail da pesquisa (`post_purchase_nps`): assunto "Como foi sua compra, {{nome}}?" e texto humilde; SEM promessa de desconto
  (ainda não existe cupom por responder; ver pendência com o dono).

## e-mail de marketing redesenhado + menu "E-mail marketing" (07/10/2026)
- Layout do e-mail (`supabase/functions/_shared/marketing-email.ts`): saudação, bloco do cupom (botão verde com o código,
  leva a `https://store.alna.sale/loja?cupom=CODIGO`) e uma linha por produto, imagem e texto alternando de lado (imagem e botão
  "Ver produto" abrem a página do produto; texto = título, 1ª frase da descrição, preço). Modelo `weekly_marketing` reescrito.
- Link `?cupom=`: o site guarda o código (`src/lib/marketing/pending-coupon.ts`) e o carrinho o mostra já digitado no campo de
  cupom (o cliente ainda clica em Aplicar; o cupom é validado normalmente).
- Nova tela Admin > Marketing > **E-mail marketing** (`/admin/marketing/email-marketing`): troca do cupom da campanha (grava
  `email_templates.coupon_id` do `weekly_marketing`), produtos de reserva (`featured_product_ids`, usados só sem novidades),
  lista de quem está na lista de marketing e de quem saiu (`email_suppressions`), e a data da próxima campanha.
- PENDENTE de decisão do dono: até 3 cupons por pedido (hoje o carrinho, `checkout-create`, `validate-coupon` e o gatilho de
  contagem aceitam 1 só).

## marketing_email_campaigns + preço "de/por" + título que nunca repete + menu em gavetas (07/10/2026)
- Tabela `marketing_email_campaigns` (id, sent_at, subject único, recipients, product_count; RLS só admin): histórico das
  campanhas de e-mail marketing. ATENÇÃO: `marketing_campaigns` já existe e é a lista de campanhas UTM — não confundir.
- `send-weekly-marketing` escolhe, a cada campanha, um título que nunca foi usado (12 ideias, algumas com o nome do 1º produto;
  esgotadas, acrescenta a data) e grava no histórico; o campo "assunto" do modelo `weekly_marketing` deixou de valer (fica só
  como reserva). Preço do produto no e-mail = variação mais barata, com o preço "de" (`compare_at_price_cents`) riscado ao lado
  quando maior, igual à loja.
- Admin: "Anúncio" e "Marketing" viraram gavetas que recolhem/expandem com animação (abrem sozinhas na página atual e lembram a
  última escolha neste navegador). Tela E-mail marketing ganhou o quadro "Campanhas enviadas".

## até 3 cupons por pedido, somando (aplicada em 07/10/2026)
- Decisão do dono: até **3 cupons por pedido, os percentuais se SOMAM, sem teto** (só nunca passa de 100% do pedido).
  Cada cupom segue as próprias regras (valor mínimo, validade, pessoal/uso único); o que não cumpre o mínimo não desconta.
- Carrinho (`cart-context.tsx`): lista `coupons` (migra o antigo `coupon` único do localStorage); `eligibleCoupons` e
  `discountPercent`. Carrinho/checkout mostram cada cupom com "Remover", o campo continua até o 3º e o resumo mostra
  "Desconto (A + B + C = -X%)".
- `checkout-create` recebe `couponCodes[]` (aceita ainda `couponCode`), valida cada um no servidor e grava em
  `orders.coupon_code` a lista separada por VÍRGULA ("A,B,C"; por isso o código de cupom não pode ter vírgula — o cadastro em
  Cupons agora recusa).
- Gatilho `count_coupon_use_on_paid` percorre a lista: cada cupom ganha 1 uso (e seus próprios avisos de 5/1/estourou) quando o
  pedido é pago. Relatórios (média de cupom, Precificação, sales-report) já leem `discount_cents`/`coupon_code`, sem mudança.

## product_slug_redirects + endereço toalha-sublimar + vídeo Shorts (07/10/2026)
- Tabela `product_slug_redirects` (old_slug → product_id; leitura pública, escrita só admin) e gatilho
  `products_remember_old_slug`: toda troca de `products.slug` guarda o endereço antigo sozinha. A página do produto
  (`src/routes/produto/$slug.tsx`) redireciona (301) o endereço antigo para o atual.
- Produto "Toalha para Sublimação 70x140cm Branca": `toalha-de-time` → **`toalha-sublimar`** (o antigo redireciona).
  `/atacado` atualizado. O mapa do site (sitemap) é regenerado a cada publicação. Não há campo de slug no admin (por ora a troca
  é feita no banco).
- Vídeo do produto: campo "Vídeo" em Admin > Catálogo > (produto); na loja aparece o link "▶ Assistir vídeo do produto" logo
  abaixo das miniaturas das fotos e abre numa janela. Passou a aceitar links do YouTube Shorts (`youtube.com/shorts/ID`), /live e
  /embed; Shorts abre em formato vertical (9:16).

## vídeo dentro da galeria do produto (07/10/2026, só front-end)
- O vídeo (campo "Vídeo" do produto) agora é uma miniatura com botão de play na **2ª posição** da fila de fotos (ou a última,
  se o produto tem 1 só foto). Ao clicar, toca **no lugar da foto grande** (Shorts em formato vertical com faixas pretas), com
  autoplay; o player só é carregado nesse clique (não pesa a página). O link "▶ Assistir vídeo" e a janela foram removidos.
  Miniatura = imagem do próprio YouTube (Vimeo mostra um quadro azul com o play). Vale para todo produto com vídeo cadastrado.

## vídeo enviado como arquivo MP4 + capa (08/10/2026)
- Coluna `products.video_poster_url` (capa do vídeo). `products.video_url` agora aponta para o MP4 guardado no bucket
  `product-media` (`<produto>/video-<uuid>.mp4`; capa `<produto>/video-capa-<uuid>.jpg`, redimensionada a 640 px).
- Admin > Catálogo > produto: o campo de link (YouTube/Vimeo) foi REMOVIDO e substituído por "Enviar vídeo (MP4, até 8 MB; ideal
  ~3 MB)" ao lado de "Capa do vídeo (imagem)". Trocar/remover apaga os arquivos antigos do armazenamento. Link antigo de YouTube
  já cadastrado continua tocando até o MP4 ser enviado (o formulário mostra "link externo antigo").
- Loja: arquivo toca num `<video>` simples dentro da galeria (2ª miniatura = a capa), só baixado após o clique.

## /loja: ajustes de carregamento do LCP (08/10/2026, só front-end; nenhum espaço no back end)
- PageSpeed celular de 08/10/2026 (antes): Loja 70–81 (oscila), LCP 9,6 s, FCP 2,1 s, ~4 MB de peso; Home 99, Atacado 97, Checkout 96,
  Produto 94, Carrinho 91.
- Foto da modelo (continua o PNG de 590 KB — o dono decidiu NÃO converter para WebP): `fetchPriority="high"`, largura/altura
  declaradas (1344×752) e sem o fade de entrada (era a causa de 0,14 s de espera + 0,6 s de fade).
- Cartões de produto: só os 2 primeiros carregam logo (eram 6); os demais ficam em lazy.
- `<main>` envolvendo o conteúdo da página (acessibilidade). O cabeçalho e o rodapé ficam fora.
- PENDENTE de decisão do dono: contraste. O verde da marca #16a34a dá 3,3:1 (mínimo 4,5:1 para texto pequeno) no texto branco
  sobre verde (barra do topo, selos "OFF", "Loja ALNA") e no texto verde sobre branco (cupom, links). Opção: #15803d (≈5:1) só nos
  textos pequenos. Fotos dos cartões têm 1200 px mostradas a ~208 px (cópias menores usariam mais armazenamento; fica para depois).

## contraste: verde da loja mais escuro (08/10/2026, só front-end; nenhum espaço no back end)
- O verde da marca `#16a34a` dava 3,3:1 (mínimo 4,5:1 para texto pequeno). Em TODA a loja pública (fora do admin) passou para `#15803d`
  (≈5:1), o mesmo tom em textos, selos e botões, para não ficar dois verdes na mesma tela. Atacado: degradê do botão grande
  `#15803d → #166534`. A Home (alna.sale, pasta home-cloudflare) e os e-mails NÃO foram alterados (continuam `#16a34a`).
- Conferido por varredura de contraste em /loja, /produto, /atacado e /carrinho: 0 textos abaixo do mínimo.

## análise do JavaScript (08/10/2026)
- Base do cliente (gzip): `index` 98 kB (React + TanStack Router/Start/Query), `client` 56 kB (supabase-js), `awaited` 14 kB,
  `site-footer` 13 kB, `link` 13 kB… ≈ 240 kB em ~24 arquivos por página. Telas do admin (fluxo-email 66 kB, product-form 35 kB) são
  carregadas só no admin. Não vale trocar o supabase-js por `fetch` agora (refator grande, risco no checkout, ganho pequeno).

## Confiança da empresa para o Google Ads + verificação da página de atacado (08/10/2026)
- Contexto: conta Google Ads suspensa em 08/10/2026 por "phishing" (problema listado: página de destino não funciona); contestação nº
  6452280642 enviada em 08/10/2026 (ver memória project-google-ads-suspensao).
- **Home (alna.sale, `home-cloudflare/index.html`):** rodapé agora mostra "ALNA COMMERCE · CNPJ 57.135.009/0001-27 · Brusque, SC" e o
  link "Sobre"; o JSON-LD da organização ganhou `legalName` e `taxID`. Peso do HTML: 23.354 → 23.501 bytes (+147 B, +0,6%); 0 requisições
  novas, 0 JavaScript novo. Atualiza pelo Cloudflare Pages (git) — conferir o deploy.
- **/sobre (loja):** nova seção "Quem somos" (razão social, CNPJ, cidade, o que vende, atendimento, links para atacado e contato).
- **Verificação a cada 5 minutos:** cron `keep-warm-atacado` (`*/5 * * * *`, job 7) faz um GET em https://store.alna.sale/atacado
  (User-Agent "ALNA-keep-warm") para o servidor não ficar frio. Sem armazenamento (as respostas do pg_net são apagadas sozinhas).
  Para desligar: `select cron.unschedule('keep-warm-atacado');`. Não garante 100% (só aquece o ponto de atendimento mais próximo).
- Depois que a conta voltar: desligar a "expansão do URL final" da campanha para o Google usar só /atacado.

## identificação completa da empresa no site (08/10/2026, conforme o Cartão CNPJ)
- Cartão CNPJ (emitido 10/03/2026): nome empresarial **ALNA COMMERCE LTDA**, CNPJ 57.135.009/0001-27, ME, aberta em 03/09/2024, sócio-
  administrador Alexander dos Santos Machado, sede R. Luiz Rafael Flor, 450 (apto no complemento, NÃO publicado), Nova Brasília,
  Brusque/SC, CEP 88.352-553. Decisão do dono (opção A): mostrar o endereço SEM o apartamento.
- Novo `src/lib/company.ts` (constantes); rodapé da loja, /contato e /sobre mostram "ALNA COMMERCE LTDA · CNPJ · endereço" já no HTML
  do servidor (antes a razão social "ALNA COMMERCE" aparecia sem LTDA até o banco carregar). Home (alna.sale): rodapé e dados
  estruturados (JSON-LD com endereço e CEP) atualizados. Home: 23.354 → 23.636 bytes (+282 B, +1,2%), 0 requisições novas.
- Google Ads: a conta é paga por pessoa física (ALEXANDER DOS SANTOS MACHADO), o site é da LTDA; mudar o tipo do perfil de pagamentos
  exige falar com o suporte do Google Ads. Cloudflare: "Always Use HTTPS" ligado em alnacommerce.com (http agora 301 em 0,2 s).

## 08/10/2026 — Checkout: frete calculado ao digitar o CEP

- `src/routes/checkout.tsx`: o frete passa a ser calculado assim que o CEP tem 8 números (com ou sem hífen), sem precisar sair do campo;
  busca do endereço (ViaCEP) e cálculo do frete rodam ao mesmo tempo; respostas antigas são descartadas se o cliente continua digitando;
  CEP incompleto zera o frete (botão "Finalizar pedido" fica desabilitado até calcular); erro mostra "Tentar de novo".
  Nenhuma mudança de banco, nenhum arquivo/imagem novo; peso da página praticamente igual.
- Teste de pagamento com a conta Asaas nova (ALNA COMMERCE LTDA): pedido 79a722c7 (Pix R$ 20,26) criado 18:25 UTC e marcado Pago em ~1 min pelo webhook.

## 09/10/2026 — Horário de postagem em horário de Brasília

- Melhor Envio devolve `posted_at` sem fuso e em horário de Brasília (as datas da etiqueta vêm em UTC). Novo `_shared/melhor-envio-time.ts`
  (`postedAtToIso`, acrescenta -03:00); usado em `sync-delivery-status` (evento "posted" do histórico) e `get-order-status` (/pedido).
  Horário de entrega NÃO alterado (formato ainda não verificado).
- Banco (via execute_sql): evento `posted` do pedido b75dbe6a corrigido de 11:14 para 14:14 (Brasília), +3 h numa linha.
- Publicar no Lovable para valer; conferir com o pedido 79a722c7 quando for postado.

## 09/10/2026 — Carrinho abandonado (carrinho salvo + lembretes 1 h e 24 h + WhatsApp no admin)

- **Migração `abandoned_carts`** (apply_migration): tabela `abandoned_carts` (1 linha por e-mail em minúsculas; token do link; itens
  [{variantId, quantity}]; resumo/valor calculados no servidor; datas dos lembretes, `stopped_at`, `recovered_at`, `recovered_order_id`),
  RLS ligada, só o admin lê/atualiza/apaga (o público grava pela função com service role). Novos modelos de e-mail `abandoned_cart_1h`
  (sem cupom) e `abandoned_cart_24h` (cupom: copiado do modelo ligado a `cart_reminder_24h`; cada cliente recebe código pessoal VOLTA-xxxx).
- **Funções novas** (publicar no Lovable): `save-cart` (grava/atualiza/para; e-mail ou token), `get-saved-cart` (reabre o carrinho
  pelo link `/carrinho?c=<token>` com preço e estoque de agora), `process-abandoned-carts` (cron a cada 5 min — **agendar só depois de publicar**;
  1 h sem movimento → e-mail 1; 24 h → e-mail 2 com cupom; nada entre 22h e 8h de Brasília; apaga carrinhos com 90 dias sem movimento).
  `_shared/cart-items.ts` (dados ao vivo dos itens). `checkout-create` marca o carrinho salvo como `recovered_at` quando o pedido é criado.
- **Regras**: máx. 2 lembretes por ciclo; novo ciclo do mesmo e-mail só depois de 7 dias; quem comprou/criou pedido/pediu para sair não recebe;
  descadastro usa `unsubscribe-email?email=` (existente) e a lista `email_suppressions`; cupom segue a regra de até 3 cupons que somam.
- **Front**: `SaveCartBox` no carrinho (e-mail obrigatório, WhatsApp opcional, consentimento), captura no checkout ao confirmar o e-mail
  (com aviso), sincronização do carrinho a cada mudança (3 s de espera, só para quem salvou), restauração por `?c=`.
  Admin: nova tela Marketing > Carrinhos abandonados (carrinhos salvos + pedidos pendentes, botão WhatsApp com mensagem editável via wa.me,
  copiar link, números de recuperação); mapa de fluxos ganhou o Fluxo 9; política de privacidade atualizada.

### 09/10/2026 (tarde) — CORREÇÃO: ajuste do horário de postagem DESFEITO

- O commit fbab4f9 (ler `posted_at` da Melhor Envio como horário de Brasília) estava ERRADO e foi revertido. Prova: pedido 79a722c7 veio com
  `posted_at = 2026-10-08 23:16:25` mas o sistema já o registrara às 01:10:02 UTC (22:10 de Brasília): se fosse horário de Brasília, o evento
  estaria no futuro. Os dados só fazem sentido com o valor em **UTC** (como o código já tratava). A Melhor Rastreio parece exibir o mesmo número
  sem converter (os "14:14" do pedido b75dbe6a são 14:14 UTC = 11:14 de Brasília).
- Banco: evento `posted` do b75dbe6a voltado para 14:14:30 UTC (11:14 em Brasília), +3 h desfeitas.
- Lição: não concluir fuso horário só pela coincidência de dígitos entre duas telas; conferir com a ordem cronológica dos fatos.

## 09/10/2026 — Cupons aleatórios com modelo + novo Pix para pedido pendente

- **Migração `random_coupon_models_and_pix_regeneration`**: `coupons.is_model`, `model_label`, `source_coupon_id` (cada código aleatório
  guarda de qual modelo veio, para contar gerados/usados); `CARINHO_ABANDONADO` (5%) virou modelo e passou a ser o cupom dos DOIS e-mails de
  24 h (`abandoned_cart_24h` e `cart_reminder_24h`; antes usavam o ALNA10%OFF, cupom normal). `orders.pix_regenerated_count/_at`.
- **Código**: `resolveTemplateCoupon` devolve o `id`; `getPersonalCoupon` grava `source_coupon_id`; `validate-coupon` e `checkout-create`
  recusam cupom-modelo (cliente nunca usa o modelo direto). Admin > Cupons: seção "Cupons aleatórios para clientes" (porcentagem editável,
  gerados/usados no período) acima dos "Cupons normais"; a soma de até 3 cupons continua valendo para todos.
- **Nova função `regenerate-pix`** (publicar no Lovable): pedido Pix pendente sem QR Code pagável ganha uma nova cobrança na conta Asaas atual
  (cancela a antiga se ainda viva); máx. 3 por pedido, pedidos até 30 dias, uma geração por vez; falha da Asaas não consome tentativa.
  `OrderStatusPanel` chama sozinho quando não há QR ("Gerando o seu Pix...") e mostra mensagem + WhatsApp + novo pedido se falhar.

## 09/10/2026 (tarde) — Recompensa de indicação com cupom aleatório

- Banco (apply_migration `referral_reward_random_coupon_model`): `CARINHO_ABANDONADO` renomeado para `CARRINHO_ABANDONADO` (execute_sql);
  `INDICA5%OFF` virou o modelo `RECOMPENSA_INDICACAO` (sem acento de propósito: código de cupom); coluna `coupons.model_note` (aviso mostrado
  no admin); e-mail `referral_reward` passou a usar `{{cupom_desconto}}` e `{{cupom_validade}}` (antes "5% OFF" fixo).
- Código: `issueRewardCoupon` (código `INDIQUE-xxxxxx` novo a cada indicação paga, uso único, só para o e-mail do indicador, 30 dias, sem espera
  de 30 dias nem reaproveitamento); `getPersonalCoupon` agora olha só os cupons do MESMO modelo; `creditReferralReward` usa o modelo ligado ao
  e-mail (se desligado, mantém o código de reserva de 5%). Admin > Cupons: caixa própria "Recompensa de indicação" com gerados/usados.
- Pendente: textos "ganhe 5%" de Minha Conta (`src/routes/conta/index.tsx`) e da pesquisa (`src/routes/pesquisa/$orderId.tsx`) são fixos.

## 09/10/2026 (tarde) — Cupom aleatório do e-mail de marketing + % da indicação espelhada

- Banco (apply_migration `marketing_random_coupon_and_referral_percent_mirror`): `RECOMPRA5%OFF` renomeado para o modelo `CUPOM_EMAIL_MKT`
  (a pedido do dono: "CUPOM_EMAIL_MKT"); `site_settings.referral_reward_percent` + trigger `coupons_sync_referral_reward_percent` (copia a % do
  modelo `RECOMPENSA_INDICACAO` para site_settings sempre que ela muda); aviso `model_note` da indicação removido.
- Código: `send-weekly-marketing` gera, a cada campanha, um código `NOVIDADE-xxxxxx` por assinante (uso único, só para o e-mail, 20 dias);
  se o cupom ligado ao e-mail NÃO for modelo, continua enviando o mesmo código fixo para todos. `resolveTemplateCoupon` devolve `isModel`.
  Minha Conta e a pesquisa passam a mostrar a % de `site_settings.referral_reward_percent` (via `useSiteSettings`, sem requisição nova).
  Admin > E-mail marketing lista também os cupons-modelo ("aleatório por cliente").

## 09/10/2026 — Caixa "Salve seu carrinho" mais leve e e-mail levado ao checkout

- `save-cart-box.tsx`: WhatsApp fica escondido atrás de "Adicionar WhatsApp (opcional)" (aparece aberto se o cliente já tem telefone salvo);
  ao salvar, e-mail (e WhatsApp, se informado) vão para `saveCheckoutInfo`, então o checkout abre com e-mail e WhatsApp preenchidos; o campo
  "Confirme o e-mail" continua vazio de propósito. Sem mudança de banco.

## 09/10/2026 — Pop-up de boas-vindas na /loja (cupom BOAS_VINDAS) + WhatsApp "enviado" no admin

- **Migração `welcome_coupon_popup`** (+ execute_sql do gatilho): cupom-modelo `BOAS_VINDAS` (2%, uso único por e-mail, 30 dias, só quem nunca comprou),
  `site_settings.welcome_coupon_percent` (espelho da %, `null` se o modelo for desativado = pop-up some; gatilho
  `coupons_sync_referral_reward_percent` agora também reage a `active`), e-mail editável `welcome_coupon` (ligado ao modelo),
  `abandoned_carts.whatsapp_contacted_at`.
- **Função nova `welcome-coupon`** (publicar): valida o e-mail, tira da lista de bloqueados, entra em `marketing_subscribers` (source `popup_loja`),
  recusa o cupom se o e-mail já comprou ou já recebeu o de boas-vindas, gera `BEMVINDO-xxxxxx`, envia o e-mail e devolve o código.
- **Front**: `/loja` monta `WelcomePopupLoader` (só a lógica leve, ~0,6 KB gzip, entra na 1ª carga); o cartão do pop-up (`welcome-popup.tsx`, ~2,2 KB gzip)
  só é baixado quando vai aparecer: página carregada + navegador ocioso + 8 s + interação humana (rolagem/clique/toque/tecla). Cartão pequeno,
  sem fundo escuro, só pede e-mail (WhatsApp só no checkout), fechar = 14 dias sem aparecer, pegar o cupom = nunca mais. Cupom fica pendente no
  carrinho e o e-mail vai para o checkout. Mesma página para todos (sem identificar robô do Google).
- **Admin**: Carrinhos abandonados: botão WhatsApp marca `whatsapp_contacted_at` (1 mensagem manual por carrinho; depois mostra "Enviado dd/mm hh:mm");
  contador "WhatsApp enviados". Fluxo 10 no mapa de e-mails.

## 09/10/2026 (tarde) — CORREÇÃO: colunas novas de site_settings sem permissão de leitura pública

- Ao publicar `referral_reward_percent` (commit 2812bd5) e depois `welcome_coupon_percent`, o `useSiteSettings` passou a pedir colunas SEM `GRANT SELECT`
  para `anon`/`authenticated` (a tabela usa permissão por coluna). Resultado: a consulta de configurações falhava na loja inteira (frete grátis a partir de,
  rodapé, % da indicação, pop-up) até a correção. Corrigido com `grant select (referral_reward_percent, welcome_coupon_percent) on public.site_settings
  to anon, authenticated;` e conferido ao vivo (REST devolve as 3 colunas; o pop-up aparece).
- REGRA daqui para frente: toda coluna nova de `site_settings` lida pela loja precisa de `GRANT SELECT (coluna) ... TO anon, authenticated` na MESMA
  migração, e eu devo testar a leitura pública (REST com a chave anônima) antes de mandar publicar.
- Teste ao vivo do pop-up: só aparece depois de carga + 8 s + interação; envio com e-mail que já tem cupom mostra "Seu cupom já foi enviado".
  Cupom e linha de lista de teste apagados.

## 09/10/2026 (tarde) — "Salve seu carrinho" só para quem ainda não deixou e-mail

- Sem mudança de banco. `saved-cart.ts`: flag de consentimento aos lembretes (`alna_saved_cart_consent`), definida ao salvar pela caixa/checkout e ao
  pegar o cupom no pop-up (texto do pop-up agora diz "novidades e até 2 lembretes do seu carrinho"); `canAutoSaveCart/autoSaveCart` guardam o carrinho sozinhos
  quando e-mail e consentimento já existem e o cliente não pediu para sair. `cart-context.tsx`: carrinho com itens + e-mail conhecido = salvo sozinho 3 s depois
  da mudança. `SaveCartBox`: some enquanto o carrinho está sendo guardado sozinho; fica visível (com e-mail pré-preenchido) só para quem nunca deixou e-mail.
  Quem clicou em "Não quero lembretes" não é salvo sozinho de novo.
- Reavaliar em 7-10 dias (Admin > Carrinhos abandonados) se a caixa ainda faz falta.

## 09/10/2026 (tarde) — Pop-up de boas-vindas centralizado e só fecha no X

- `welcome-popup.tsx`: cartão no centro da tela (celular e computador), fundo escurecido leve, texto "Seja bem-vindo ao nosso site! 💚 / Preparamos um mimo
  para você que vem pela 1ª vez: um cupom de X% de desconto. É só deixar seu e-mail." (X lido do cupom BOAS_VINDAS), botão "Quero meu mimo". Fecha SOMENTE
  pelo X (clique fora e Esc não fecham; link "Agora não" removido). Rolagem do fundo travada enquanto aberto. Continua só após carga + 8 s + interação humana.
- `saved-cart.ts`: evento `alna-saved-cart-changed`; `SaveCartBox` acompanha o salvamento automático e mostra "Carrinho salvo para ...".
- Teste ao vivo do salvamento automático (e-mail + consentimento + mudança no carrinho): linha criada em `abandoned_carts` em ~3 s; linha de teste apagada.

## 09/10/2026 (noite) — DESFEITO: fotos de capa da /loja em 480 px

- O dono não gostou do ajuste; commit 3fe288c revertido em d2a59bf (volta a usar a foto original nos cartões). `src/lib/site-images.ts` removido. Sem mudança de banco. Publicar no Lovable para valer, caso o ajuste já tenha sido publicado.

## 09/10/2026 (noite) — Banner do topo da /loja compactado SEM perda (mesmo PNG, mesmas medidas)

- `src/assets/brand/hero-ambassador-cutout.png`: 590.237 → 230.417 bytes (−61%), recodificado só com compressão melhor (Pillow, `optimize`, nível 9). Conferido: **mesmo formato (PNG RGBA),
  mesmas dimensões (1344×752) e todos os pixels idênticos** (diferença zero) — posição, zoom e aparência não mudam, pois o código da página não foi tocado. Único item removido: o bloco
  de metadados `caBX` (credencial de conteúdo do gerador de imagem), que não afeta a exibição. Reverter: `git revert` deste commit (o PNG antigo fica no histórico).
- Dono pediu (09/10) "deixar as imagens como estava, só compactar a imagem de capa": os cartões dos produtos voltaram a usar a foto original (ajuste anterior desfeito em d2a59bf).

### CORREÇÃO (09/10/2026, noite) sobre o banner do topo
- Eu disse que o PNG "estava mal comprimido": **estava errado**. O arquivo original (590 KB) continha um bloco `caBX` de **356 KB** = "credenciais de conteúdo" (C2PA) assinadas pelo gerador de imagem
  (Eleven Labs / fal.ai), declarando que a imagem foi criada/editada com IA (`trainedAlgorithmicMedia` / `compositeWithTrainedAlgorithmicMedia`). A economia veio quase toda da retirada desse bloco.
- Esse bloco NÃO é fator de indexação/ranking (nenhuma fonte do Google diz isso); serve para transparência/rotulagem de IA ("About this image"; a política do Merchant Center pede o campo IPTC
  DigitalSourceType em imagens geradas por IA — vale para imagens de PRODUTO do feed, o banner não é). Regravar o bloco antigo no arquivo novo o deixaria "adulterado" (a assinatura guarda o hash dos pixels/bytes).
- Solução adotada a pedido do dono ("se influencia, deve manter"): o PNG novo (230.857 bytes, pixels idênticos, 1344×752) leva um bloco XMP leve (+440 bytes) com
  `Iptc4xmpExt:DigitalSourceType = compositeWithTrainedAlgorithmicMedia`, o rótulo padrão de IA. Perde-se só a assinatura criptográfica C2PA. O original com a credencial completa continua no git:
  `git show 9b7cb01^:src/assets/brand/hero-ambassador-cutout.png > hero-original.png`.

## 12/10/2026 — Frete grátis acompanha as Configurações (sem valor de R$ 100 embutido)

- Migração `free_shipping_default_150`: padrão da coluna `site_settings.free_shipping_threshold_cents` 10000 → 15000.
- `supabase/functions/_shared/free-shipping.ts` (novo) usado por `calculate-shipping` e `checkout-create` (publicar no Lovable para valer). `src/routes/admin/configuracoes.tsx`: sem "100,00" embutido, campo vazio não salva, texto de ajuda.
- `home-cloudflare/index.html`: selo "Frete grátis acima do valor mínimo" (23.636 bytes antes; ver tamanho depois no commit). A Home é estática: o dono precisa publicar a pasta no Cloudflare (ver `home-cloudflare/README.md`).

## 12/10/2026 — /atacado lê o frete grátis das Configurações (no servidor)

- `src/lib/free-shipping-setting.ts` (novo) + `src/routes/atacado.tsx`: `loader` busca `site_settings.free_shipping_threshold_cents` no servidor (cache em memória de 60 s, sem valor embutido) e a meta description/og:description e os textos da página usam esse valor; sem valor → "acima do valor mínimo da loja". Sem mudança de banco. Publicar no Lovable; conferir o HTML ao vivo com `curl` (descrição e "Frete grátis acima de R$ …").
  Custo: 1 consulta leve ao banco no servidor (no máximo 1 por minuto por instância) na página que recebe os anúncios; medir o PageSpeed do `/atacado` (referência 97) depois.

## 12/10/2026 — Relatório do FinMarket: tabelas de preço/pagamento por pedido

- Migração `order_pricing_and_payment_snapshots` (aplicada via MCP): `order_item_pricing` (por item: cost_total_cents, tax_rate_pct, card_fee_pct, margin_pct, coupon_avg_pct, shipping_cost_pct, discount_pct, compare_at_price_cents, pricing_estimated) e `order_payment_snapshot` (por pedido: pix_discount_pct, card_fee_pct, card_fee_fixed_cents, gateway_fee_cents, net_received_cents, gateway_synced_at). RLS ligada **sem políticas** e `revoke all` de anon/authenticated (só a chave de serviço lê). Preenchimento retroativo dos 8 pedidos existentes (pagamento exato; itens com `pricing_estimated = true`).
- Código (publicar no Lovable para valer): `sales-report` (reescrito), `checkout-create` (grava a "foto" em segundo plano, sem atrasar/impedir o pedido), `asaas-webhook` (trava `pending → paid` + grava taxa/líquido de cobrança única). Doc: `docs/sales-report-finmarket.md`.

## 06/10/2026 (registrado em 12/10) — pagamento, enum e permissões de site_settings
- **`20260928010000_add_refunded_to_order_status`** (apply_migration): `alter type order_status add value 'refunded'`. Reverter: valores de enum não se removem; não é preciso.
- **`20261006000000_payment_health_check`** (apply_migration): tabela `payment_health_status` (`check_name` PK, `ok`, `detail`, `checked_at`, `last_alert_at`; RLS: só admin lê; funções gravam com service role) e cron `payment-health-check` (`0 */6 * * *`, chama a função pública `payment-health-check`). Reverter: `select cron.unschedule('payment-health-check');` e `drop table public.payment_health_status;`.
- **`20261006010000_site_settings_private_columns`** (apply_migration): `revoke select on site_settings from anon, authenticated` + `grant select (id, store_name, cnpj, razao_social, phone, whatsapp, email, address_city, address_state, business_hours, instagram_handle, facebook_url, updated_at, free_shipping_threshold_cents, ga4_measurement_id)`; função `get_site_settings_admin()` (SECURITY DEFINER, só admin, `execute` só para `authenticated`). Colunas liberadas depois (`referral_reward_percent`, `welcome_coupon_percent`) vieram em GRANTs próprios. Reverter: `grant select on public.site_settings to anon, authenticated;` (volta a expor e-mail do admin e endereço de origem).
- Funções publicadas direto no Supabase (fora do Lovable): `payment-health-check` (nova), `checkout-create` e `asaas-webhook` (alerta de pagamento). Os arquivos estão no repositório.

## 12/10/2026 — assuntos de e-mail (execute_sql, só dados)
- `update email_templates set subject = ...` em 3 modelos: `welcome_coupon` ("Seu mimo de boas-vindas chegou"), `abandoned_cart_24h` ("Guardamos o seu carrinho na Alna"), `abandoned_cart_1h` ("Você deixou itens no carrinho"). Textos antigos e motivo em `DECISOES.md` ("Assuntos dos e-mails"). Nenhum código e nenhuma função alterados.

## 13/10/2026 — textos dos e-mails de carrinho (urgência falsa)
- `update email_templates` (sem migração): `abandoned_cart_24h` ("ainda hoje" → "quando quiser"); `cart_reminder_24h` (assunto "Seu pedido ainda está pendente na Alna" e corpo "ainda está aguardando o pagamento"). SQL de reversão em `docs/DECISOES.md` (seção "13/10 — pendências decididas pelo dono"). Sem código nem publicação.

## 16/10/2026 — Variações primária e secundária (fase 1: banco)
- Migração `variant_primary_secondary_fase1` (apply_migration, projeto ogxsdptftgxrujkfscvi): `product_variants.parent_variant_id uuid` (FK para a primária, `on delete restrict`), `product_variants.cover_image_path text` (foto de capa da secundária), índice em `parent_variant_id`; função + trigger `check_variant_parent` (a primária precisa ser do mesmo produto e não pode ter outra primária: só dois níveis); permissões de coluna: `select` para anon/authenticated e `insert`/`update` para authenticated nas duas colunas.
- Efeito imediato: nenhum na loja (a página do cliente ainda não lê as colunas novas). Dados existentes: nenhuma linha com primária (0 de todas as variações).
- Reverter (se preciso): `drop trigger trg_check_variant_parent on public.product_variants; drop function public.check_variant_parent(); alter table public.product_variants drop column parent_variant_id, drop column cover_image_path;`
- Código da fase 1 (mesmo commit): `src/components/admin/product-form.tsx`, `src/lib/admin/product-schema.ts`, `src/integrations/supabase/types.ts`.

## 05/11/2026 — pedidos do titular (LGPD)
- Migração `20261105000000_lgpd_data_requests` (apply_migration, projeto ogxsdptftgxrujkfscvi): tabela `data_requests` (protocolo, tipo, nome, e-mail, WhatsApp opcional, detalhes, status, datas); RLS ligado: anon/authenticated só inserem com status `recebido`; só admin lê e altera; função `create_data_request` (security definer, execute para anon/authenticated) grava e devolve o protocolo.
- Verificação: chamada da função testada dentro de bloco que dá erro de propósito (a linha não fica gravada).
- Aviso do advisor (esperado): `create_data_request` é executável por anon, porque é o formulário público.
- Reverter (se preciso): `drop function public.create_data_request(text,text,text,text,text); drop table public.data_requests;`

- **10/11** — `site_settings` (id `default`): `instagram_handle` alterado de `store.alna.sale` para `alna.sale` (pedido do dono; update de 1 linha, reversível).

## 11/11/2026 — lista negra, UTM no carrinho e agendamento do relatório de marketing
- Migração `lista_negra_e_utm_no_carrinho`: tabela `public.blocked_emails` (e-mail, motivo, criado_em) com RLS (só admin lê, inclui e remove); coluna `abandoned_carts.utm_campaign`.
- `cron.schedule('relatorio-marketing-13h-brasilia', '0 16 * * *', ...)`: chama `relatorio-diario` com `modo: "marketing"`. O job existente das 21h UTC continua como estava (modo padrão `setores`).
- Edge functions publicadas: `save-cart` (versão 21, lista negra e `utm_campaign`) e `relatorio-diario` (versão 8, modos marketing e setores).

## 11/11/2026 — trava da lista negra no pedido
- Migração `lista_negra_bloqueia_pedido`: função `public.bloqueia_pedido_lista_negra()` e trigger `orders_lista_negra` (BEFORE INSERT em `orders`) que recusa pedido de e-mail presente em `blocked_emails`. Testado com inserção revertida.

## 13/11/2026 — troca para o novo fluxo do GA4
- `site_settings` (id `default`): `ga4_measurement_id` de `G-DP9VE6XSRF` para `G-HXX69DW2QK`; `ga4_property_id` de `554769095` para `564286365`. Update de 1 linha, reversível (valores antigos acima). Dono confirmou o fluxo e o ID da propriedade.

## 21/11/2026 — coluna "margem p/ promo" na precificação
- Migração `margem_promo_pct` (arquivo `supabase/migrations/20261121000000_margem_promo_pct.sql`): `product_variants.margem_promo_pct numeric not null default 0`. Aditiva; não altera preço existente (todas as variações ficaram em 0). Reversível: `alter table public.product_variants drop column margem_promo_pct;`.

## 24/11/2026 — cartão recusado: nova tentativa na fatura e e-mail de recusa
- Migração `order_card_retry_invoice_and_refused_email`: `orders.invoice_url text` (link da fatura da Asaas, só pedidos de cartão no modo Asaas) e `orders.refused_email_sent_at timestamptz` (marca o e-mail de recusa, enviado uma vez por pedido). Template novo `email_templates.id = 'order_refused'` (assunto "O cartão não foi aprovado — tente outro cartão #...", botão "Tente novamente pagar seu pedido" para `/pedido/<id>`). Reversível: `alter table public.orders drop column invoice_url, drop column refused_email_sent_at; delete from public.email_templates where id = 'order_refused';`.
- Código (precisa de publicação das funções pelo dono): `checkout-create` (grava `invoice_url`), `asaas-webhook` (e-mail de recusa com a claim), `get-order-status` (devolve `invoice_url`), `_shared/notify-order-status.ts` (`notifyCardRefused`). Site: página do pedido mostra o botão para pedidos de cartão pendentes com fatura.

## 07/12/2026 — cobertura da taxa do cartão em R$ (desconto da loja)
- Migração `card_fee_fixed_cents` (arquivo `supabase/migrations/20261207000000_card_fee_fixed_cents.sql`, aplicada no projeto ogxsdptftgxrujkfscvi): `product_variants.card_fee_fixed_cents integer not null default 100 check (>= 0)`; `order_payment_snapshot.coverage_cents integer` e `store_discount_cents integer`. Aditiva. Reversível: `alter table public.product_variants drop column card_fee_fixed_cents; alter table public.order_payment_snapshot drop column coverage_cents, drop column store_discount_cents;`.
- Atenção: ao abrir a Precificação, o recálculo automático grava os novos preços (cobertura de R$ 1 no lugar do % de cartão), como já acontecia com os demais %.
- Função publicada: `checkout-create` versão 107 (verify_jwt false).

## 07/12/2026 — avaliações ligadas ao pedido (migração `product_reviews_from_orders`)
- Migração aplicada no projeto ogxsdptftgxrujkfscvi; arquivo no repositório: `supabase/migrations/20261207010000_product_reviews_from_orders.sql`.
- `product_reviews.order_id uuid references orders(id) on delete set null`, `product_reviews.approved boolean not null default false` (avaliações antigas marcadas como aprovadas); índice único `(order_id, product_id)` quando há pedido; `orders.review_request_sent_at timestamptz`; modelo de e-mail `email_templates.id = 'review_request'`.
- Funções publicadas: `review-order` (v1, verify_jwt false, pública: lista e grava avaliações) e `send-review-requests` (v2, verify_jwt false, exige a chave de serviço no cabeçalho; não agendada).
- Reversão: ver o bloco de DECISOES desta data.

## 07/12/2026 — marcação manual de 2 pedidos (e-mail de avaliação)
- Por ok do dono: `orders.review_request_sent_at = now()` nos pedidos `c3c0c336-001a-451b-a160-f8b692f16d07` e `b75dbe6a-99ae-438f-9c7b-8f59b966e099` (mesmo cliente do pedido `79a722c7`, que receberá o único e-mail). Reversível: `update orders set review_request_sent_at = null where id in (...)`.

## 09/12/2026 — Fecha gravação pública de site_settings (chave anon)
- Por ok do dono. `revoke insert, update, delete, truncate on public.site_settings from anon` (também em `supabase/migrations/20261209230000_revoke_anon_meta_pixel_write.sql`). A leitura pública (SELECT) continua; admin e funções não usam a chave anon para escrever.
- Conferido: a leitura pública do Meta Pixel ID ainda retorna o valor. Não houve escrita de teste.
- Desfazer (não recomendado): `grant insert, update, delete, truncate on public.site_settings to anon;`

## 09/12/2026 — Opções de quantidade por produto (migração `product_quantity_options`)
- **Aplicada no projeto Site-Alna (ogxsdptftgxrujkfscvi)** via apply_migration. Arquivo: `supabase/migrations/20261209240000_product_quantity_options.sql`.
- **Mudanças:** coluna `products.quantity_options_enabled` (boolean, padrão `false`); tabela nova `product_quantity_options` (product_id, units > 0, active, única por produto+unidades) com RLS: leitura pública só das ativas, escrita só para admin (`has_role`).
- **Efeito imediato:** nenhum. Nenhuma opção existe e a função vem desligada em todos os produtos. O preço não é guardado: é N × preço unitário da variação.
- **Reversão:** `drop table public.product_quantity_options; alter table public.products drop column quantity_options_enabled;`

## 10/12/2026 — Variação com kit (migração `variacao_com_kit`)
- **Aplicada no projeto Site-Alna (ogxsdptftgxrujkfscvi)**. Arquivo: `supabase/migrations/20261210000000_variacao_com_kit.sql`.
- **Mudanças:** `product_variants.kit_of_variant_id` e `kit_units` (com checks); gatilhos de estoque inicial do kit, sincronização do kit quando a base muda, e `debit_stock_on_paid` reescrito para debitar N unidades da base por item de kit.
- **Teste:** em transação revertida (DO com RAISE): base 14 → kit 15 = 0; base 30 → kit 15 = 2; venda de 1 kit → base 15 e kit 1. Nada persistido.
- **Efeito imediato:** nenhum (nenhum kit cadastrado).
- **Reversão:** remover os gatilhos, recriar `debit_stock_on_paid` anterior e dropar as colunas `kit_*`.

## 10/12/2026 — Kit acompanha o preço da base (migração `kit_preco_segue_base`)
- **Aplicada no projeto Site-Alna (ogxsdptftgxrujkfscvi)**. Arquivo: `supabase/migrations/20261210010000_kit_preco_segue_base.sql`.
- **Mudanças:** `kit_initial_stock` grava preço e custo × N ao criar; novo gatilho `product_variants_sync_kit_prices` propaga preço e custo da base aos kits.
- **Teste:** em transação revertida (base 100 → kit 1500; base 101 → kit 1515). Nada persistido.
- **Efeito imediato:** nenhum (nenhum kit cadastrado).

## 10/12/2026 — Desconto por kit (migrações `kit_desconto` e `kit_desconto_recalc`)
- **Aplicadas no projeto Site-Alna (ogxsdptftgxrujkfscvi)**. Arquivo: `supabase/migrations/20261210020000_kit_desconto.sql` (o recálculo do gatilho está no mesmo arquivo; no banco foi aplicado separadamente como `kit_desconto_recalc`, com o mesmo SQL).
- **Mudanças:** coluna `kit_discount_pct` (0 a 99); `kit_initial_stock` e `sync_kit_prices` passam a aplicar o desconto; novo gatilho `product_variants_kit_recalc_price` (recalcula o kit quando muda o desconto ou as unidades).
- **Reversão:** dropar os gatilhos `product_variants_kit_recalc_price`; recriar as funções sem o desconto; dropar a coluna `kit_discount_pct`; recalcular os kits com desconto zero.
- **Teste:** transação revertida (900 / 909 / 1010).


## 10/12/2026 — Precificação por margem (migração 20261210030000_precificacao_margem)
- Criadas: `price_history`, `price_proposals`, `price_alerts`, `price_sync_lock`, `price_settings` (interruptor `auto_apply_prices` = false).
- Funções: `try_acquire_price_sync_lock()` e `release_price_sync_lock()` (somente service_role).
- RLS: somente admin em price_settings, price_proposals, price_alerts e leitura de price_history.
- Edge function `sync-skus` publicada (versão 85), verify_jwt false como antes (chamada pelo cron sem autenticação).
- Dados alterados por teste: 5 sincronizações reais (mesmo resultado) geraram 73 propostas pendentes e 292 superseded; nenhum preço de variação foi gravado pela sincronização. Alertas duplicados removidos (1 restante).
- Preço gravado pela tela antiga às 13:24 UTC: Socador (SOCA_FEIJAO_1) = R$ 4,58. Não revertido (sem aprovação do dono).

- 10/12/2026 (depois): sync-skus versão 87 sem fila de aprovação. 73 preços gravados por sincronização manual (origem sync_manual em price_history); propostas pendentes marcadas como superseded. price_settings.auto_apply_prices deixou de ser lido pela função (tabela mantida, sem uso).

- 10/12/2026 (pedido 9638): recálculo pela fórmula em 4 variações (toa 3386→3476; UV_M_1 2396→2480; FITA_ADESIVA_300M_1 2020→2102; placeholder "0" 2947→3036), com linhas em price_history (origem recalculo_manual). SKU do placeholder da Toalha Flower (id 9a104b98-5b96-46db-bee2-cd1dd96899f4) trocado de "0" para nulo. Para desfazer: restaurar sku "0" e preços anteriores listados acima.
- 10/12/2026 12:02: Edge Function checkout-create publicada (versão 115, com barreira de preço zero/sem custo). Ponto de retorno: versão 113, código do commit ad765f2 (sem barreira). Para reverter: publicar de novo os arquivos de ad765f2.

## 10/12/2026 — Endereço completo da loja (migração 20261210040000_site_settings_endereco_completo)
- Colunas novas em `site_settings`: `address_street` (rua e número), `address_neighborhood` (bairro), `address_zip` (CEP). Cidade e UF já existiam.
- Valores gravados: R. Luiz Rafael Flor, 450 · Nova Brasília · 88352-553 · Brusque · SC (endereço oficial do dono).
- Leitura pública: grant de SELECT nas três colunas para `anon` e `authenticated` (a leitura do site é por coluna).
- Aplicada no banco de produção pelo MCP do Supabase; o arquivo acima guarda o mesmo SQL.

- 10/12/2026 (rodada 4): `product_images.alt_text` de 11 fotos do produto `toalha-colore-500g-80x150` corrigido (texto apenas; sem mudança de arquivo, preço ou estoque). Identificadas por `storage_path`.

## 11/12/2026 — ALNA10%OFF desativado
- `update public.coupons set active = false where code = 'ALNA10%OFF'`. Efeito: cupom não aceita mais no checkout. Nenhum pedido alterado. Reversível (`active = true`).

## 11/12/2026 — ALNA10%OFF reativado (reversão)
- O dono reativou `ALNA10%OFF` pelo admin. Conferido: `active = true`. A desativação anterior feita por mim (mesma data) foi desfeita pelo dono; não há escrita adicional no banco.

## 14/12/2026 — Pedido de teste do orçamento (autorizado pelo dono)
- Um pedido enviado por `submit-quote` com nome "TESTE Orcamento Claude" (id de6fa9b2-377a-44b5-98aa-f292c487001c). O Resend aceitou o e-mail para contato@alna.sale (provider 01a27563-92f2-7b2b-91e4-418c1cc7042f). Recebimento na caixa: ainda não confirmado pelo dono.
- Linha marcada como `arquivado`. Para apagar: `delete from orcamentos where id = 'de6fa9b2-377a-44b5-98aa-f292c487001c';` (só após o dono confirmar).
- **Confirmado pelo dono em 14/12/2026:** o e-mail de teste chegou em contato@alna.sale (recebimento real provado).

## 16/12/2026 — kit: unidades editáveis (projeto ogxsdptftgxrujkfscvi)
- Migração `20261216120000_kit_editar_unidades.sql` aplicada: nova função `kit_recalc_on_units_change` e trigger `product_variants_kit_units_recalc` (BEFORE UPDATE OF kit_units, só em kits). Recalcula estoque, custo, extras, frete e peso; bloqueia se houver pedido com status `pending` contendo o kit.
- Teste com rollback em kit real; nenhum dado de produção foi alterado.

## 16/12/2026 — Kit: preço inclui frete do estado, nome automático, frete diário (projeto ogxsdptftgxrujkfscvi)
- Migração `20261216150000_kit_frete_preco_nome.sql` aplicada: colunas `kit_state_uf`, `kit_freight_cents`, `kit_freight_checked_at` em `product_variants`; índice único `product_variants_kit_base_units_key` (um kit por base e quantidade); função `kit_price_cents` = round((base × unidades + frete) × (1 − desconto)/100).
- Funções reescritas: `kit_initial_stock` (insert: preço com frete e nome "NOME X N UNID"), `kit_recalc_price_on_change` (desconto, unidades ou frete), `kit_recalc_on_units_change` (também atualiza o nome), `sync_kit_prices` (usa o frete guardado). Nova: `sync_kit_names` + trigger `product_variants_sync_kit_names` (renomear a base renomeia os kits).
- Efeito imediato: nenhum kit existente muda de preço (frete ainda nulo = 0).
- Edge function `refresh-kit-freight` publicada (versão 2, verify_jwt desligado). Testada: resposta `{kits:0}`.
- Cron `refresh-kit-freight-daily` criado: `15 9 * * *` (06:15 de Brasília), `net.http_post` sem autenticação, mesmo padrão do `sync-skus-daily`.
- `src/integrations/supabase/types.ts`: incluídas as três colunas novas (tipos do cliente).

## 16/12/2026 (23:10) — Range do frete e integração Discord
- **Migração `shipping_alert_range_pct`:** coluna `site_settings.shipping_alert_range_pct` (numeric, padrão 10, entre 0 e 100). Aplicada no banco.
- **Linha `integration_connections` `discord_kit_frete`:** "Discord — avisos do frete dos kits", status pending. Aplicada no banco. A URL do webhook fica no Vault, colada pelo dono em /admin/configuracoes/conexoes.
- **Função `refresh-kit-freight` (versão 3):** compara a cotação com a anterior e avisa no Discord quando passa do range. Publicada no Supabase. Nenhum kit foi recalculado manualmente.

## 16/12/2026 (23:55) — Kit: margem, imposto e cartão (substitui o desconto)
- **Colunas novas em `product_variants`:** `kit_margin_pct` (padrão 10), `kit_tax_pct` (preenchido com o imposto do SKU base), `kit_card_cents` (padrão 100 = R$ 1,00).
- **Funções novas:** `kit_price_v2` e `kit_price_from_base`. Reescritas: `kit_initial_stock`, `kit_recalc_price_on_change`, `sync_kit_prices`. Gatilho `product_variants_kit_recalc_price` refeito para as colunas novas.
- **Recalculo:** os 46 kits existentes tiveram o preço recalculado (mín. R$ 98,43, máx. R$ 804,13). Sem kit com preço zero.
- **Desfazer:** o desconto antigo continua em `kit_discount_pct`; para voltar, reaplicar a função antiga `kit_price_cents` e os gatilhos anteriores (migração 20261216150000).

## 16/12/2026 (00:05) — Kit: margem só sobre o produto
- **Função `kit_price_v2`:** assinatura nova (produto, frete do estado, margem, imposto, cartão). Fórmula: (produto × (1 + margem) + frete + cartão) ÷ (1 − imposto). Versão anterior removida.
- **Função `kit_price_from_base`:** recriada para chamar a nova `kit_price_v2`. Os gatilhos não mudaram.
- **Recalculo:** os 46 kits existentes foram recalculados. Kit BANJ_MAD_1 (10 un.): R$ 223,63.
- **Migração:** `supabase/migrations/20261221130000_kit_margem_so_produto.sql`.
