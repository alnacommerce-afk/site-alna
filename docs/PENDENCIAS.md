# Pendências e ponto de retomada — loja ALNA

**22/12/2026 — alnacommerce.com removido do Cloudflare pelo dono (feito em 22/12, ver DECISOES.md).** Pendências que sobram: (1) revisar as contestações do Google Ads que citam o redirecionamento (nada enviado); (2) confirmar a data de vencimento do domínio no eNom; (3) o próprio Cloudflare mostra um alerta de configuração TLS insegura em store.alna.sale (ecdsa p256, desde 13/12), ainda não analisado.

**Histórico do caso (antes da remoção):**
- **Aviso do Cloudflare (recebido pelo dono em 22/12):** alnacommerce.com "parou de usar seus servidores de nomes" (agora dns1–5.name-services.com). Estado "movido": sem assinatura paga, o domínio é **excluído automaticamente após 7 dias**. Cloudflare pede para restaurar os NS (julissa/morgan.ns.cloudflare.com) no registrador, se foi engano.
- **Verificado por curl/nslookup em 22/12 (17:59 UTC):** `https://alnacommerce.com/` responde 200 com uma página que manda para `/lander` (página de estacionamento). **Não há mais redirecionamento 301 para alna.sale.** Antes, o redirecionamento existia.
- **Conflito com o Google Ads (não resolvido):** as contestações já enviadas e os rascunhos afirmam que alnacommerce.com redireciona para alna.sale (ex.: `ENVIADA-4a-contestacao-2026-11-26.md`, linha de conferências de 26/11; `RASCUNHO-3a` e `EVIDENCIAS.md`). Essa afirmação deixou de ser verdadeira em 22/12. **Nenhuma contestação nova pode citar o redirecionamento sem reconferir.** O destino antigo da campanha pode ter sido alnacommerce.com (hipótese do dono, não confirmada).
- **Decisão pendente do dono:** (a) **restaurar** os NS no registrador para o Cloudflare, para voltar o 301 para alna.sale (o caminho mais seguro enquanto o Google Ads está em análise); ou (b) **deixar excluir** em ~7 dias e aceitar que o domínio fica parado (e atualizar os documentos da contestação). Antes: confirmar no registrador a data de vencimento do domínio (não verificado).
- **Não verificado:** qual registrador usa dns1–5.name-services.com (nome do provedor não confirmado); data de vencimento do domínio.

**21/12/2026 — E-mails de alna.sale (estado verificado no painel do Cloudflare e no DNS público; ver DECISOES.md, 21/12).**
- **Como está (21/12, conferido no painel de Routing rules pelo print do dono):** cinco regras Active, todas encaminhando para a caixa Gmail do dono: `contato@`, `commerce1@`, `commerce2@`, `commerce3@` e `desenvolvedor@` (alna.sale). Catch-all desligado: endereço sem regra é recusado. Criadas pelo próprio dono: `commerce1@`, `commerce2@`, `commerce3@` e `desenvolvedor@` em 21/12/2026; `contato@` é anterior (dono: não foi criada hoje). **Falta:** a data exata de criação de `contato@`. **Prova encontrada (21/12):** a aba "Registro de atividade" mostra e-mails de `contato@alna.sale` recebidos e "Encaminhado" há 18 dias. Logo, a regra já existia em 03/12/2026 no máximo (data de criação exata: ainda não informada). Link direto da aba (confirmado: abriu a tela com o print de 21/12): https://dash.cloudflare.com/aa346234842e0aa45bffea40f989b07f/email-service/routing/d244541d9025f04b3362267f2a7d1620/activity-log . A lista da tela mostra só os últimos e-mails (o mais antigo visível tem 18 dias); a data da primeira entrada não foi conferida além disso.
- **Pendente do dono:** confirmar se quer usar as caixas para algo além de receber (responder como `commerce@`, por exemplo, não é possível só com Email Routing).
- **Como criar um endereço novo** (caminho conferido na documentação oficial da Cloudflare, https://developers.cloudflare.com/email-service/get-started/route-emails/ ; confirmar no painel antes de agir):
  1. Compute > Email Service > Email Routing > alna.sale.
  2. Destination addresses: cadastrar o e-mail de destino e clicar no link de verificação que chega nele. Sem destino verificado, a regra não é criada.
  3. Routing rules > Create routing rule: em "Email pattern" o nome (ex.: `suporte`) e o domínio; "Action" = Send to an email; "Destination" = o destino verificado; Save.
- **Limite importante:** o Email Routing só **encaminha** e recebe. Não consta na documentação que ele permita enviar "como" o endereço. Responder em nome de `suporte@` depende de outra solução, **não verificada**.
- **Custo:** não verificado. A documentação diz que o recurso existe nos planos Free e pagos; o preço não foi conferido.
- **Pendente do dono:** registrar quando `contato@` foi criada (data e quem criou); confirmar se ainda existe alguma caixa na Hostnet e se o plano de R$ 29,90 ainda é cobrado. Não alterar DNS (MX, SPF) sem conferir antes.

**16/12/2026 — Revisão de privilégios públicos do banco (só leitura; nada alterado):**
- A chave pública (anon) tem privilégio de INSERT, UPDATE, DELETE e TRUNCATE em 27 tabelas públicas (padrão do Supabase). A RLS bloqueia quase tudo para anon, porque as políticas de escrita exigem `has_role(auth.uid(), 'admin')` (função SECURITY DEFINER; para anon retorna falso).
- Exceções reais de escrita pública pela RLS: `data_requests` (INSERT, formulário LGPD, com status "recebido") e `restock_notifications` (INSERT com user_id nulo, aviso de reposição). `referral_codes` exige auth.uid = user_id, então anon não escreve.
- TRUNCATE ignora a RLS. Não é exposto pela API REST, mas o privilégio não deveria existir.
- Leitura pública intencional: categorias, produtos publicados, variações, site_settings (só colunas com SELECT para anon; e-mail de aviso e endereço de origem não são lidos por anon).
- **Pendente de ok do dono:** revogar INSERT/UPDATE/DELETE/TRUNCATE de anon em todas as tabelas públicas, mantendo INSERT só em `data_requests` e `restock_notifications`. Sem impacto esperado no site, porque nenhuma escrita pública além dessas duas existe no código.
- **Pendente:** `product_reviews` tem leitura pública com `true` (avaliações escondidas também ficam legíveis). Corrigir junto.

**14/12/2026 (fim da tarde) — Página de orçamento publicada (autorização do dono).** Detalhes em `DECISOES.md` (mesma data, "PUBLICADO").
- **Verificado ao vivo:** `alna.sale/orcamento` 200, sem redirecionamento; `alna.sale/atacado` 200; `store.alna.sale/atacado` 200; `store.alna.sale/orcamento` 200; botões "Pedir orçamento" do atacado (loja) apontam para `https://alna.sale/orcamento`. Teste de envio aceito (tela de agradecimento) e e-mail enviado pelo Resend com CEP e telefone formatados. Lead gravado em `orcamentos` (status "novo") e depois arquivado como teste.
- **Medições (14/12, ao vivo, 5x cada):** desktop: FCP 144–296 ms, carregamento 104–283 ms; celular emulado no navegador: FCP 120–232 ms, carregamento 105–199 ms. **Limite:** a emulação não reduz CPU nem rede do celular; a meta de 0,5 s no celular está provavelmente atendida, mas o teste real num aparelho ainda falta. Peso da página: HTML ~5,6 KB transferido; o catálogo só baixa quando a seção do formulário aparece.
- **Trava de deploy da Home:** continua pendente. Enquanto não for feita no painel do Cloudflare, cada push no `main` republica a Home. Recomendado: desligar a publicação automática em Build > Branch control.
- **Não verificado:** Admin ao vivo (exige login de admin); chegada do e-mail na caixa de contato@alna.sale; Reply-To; cookies em sessão limpa.
- **Mesa Bandeja (divergência de preço reportada):** não reproduzida em 14/12. Banco e busca ao vivo mostram "a partir de R$ 21,73" e "R$ 21,30/un no kit" nas duas páginas. O valor R$ 53,97 / R$ 26,42 não foi encontrado em código nem no banco. Falta o print/URL do dono.
- **Pendentes da lista de 14/12:** item 3 (checkout: botão já mostra o total como "Finalizar pedido · R$ X", texto diferente do pedido) e item 4 (alt "azul-marinho" nas fotos do Banhão; a variação Rosa não foi ligada a uma foto). Varredura do catálogo inteira ainda não feita.

**14/12/2026 (tarde) — Conferência ao vivo após a publicação (store.alna.sale, navegador desta sessão).**
- **Verificado com prova:** (1) Bandeja → Mesa pelos relacionados: "MESA" marcada, "Total: R$ 21,73", botão ativo. (2) Selo "a partir de R$ X/un no kit" na grade da loja (ex.: R$ 8,17/un e R$ 21,30/un). (3) Atacado ao vivo com "Pedir orçamento" apontando para /orcamento. (4) Checkout 1366x768: total em y 496–520 e botão em y 540–576, dentro da primeira dobra. (5) Checkout 1920x1080: total em y 544–568 e botão em y 588–624. (6) Cenário R$ 150 (7 un., subtotal R$ 152,11): frete grátis, sem 5%. (7) Cenário R$ 250 (12 un., subtotal R$ 260,76): desconto 5% (−R$ 13,04), frete grátis, total R$ 247,72. (8) Parcelas: "1x a 12x de R$ Y · total R$ 247,72" (mesmo total do Pix, sem "última de"). (9) Busca "rosa": 1 produto, Toalha Banhão, "Variação: Rosa", R$ 34,97; foto rosa conferida na captura. (10) Home: botão do WhatsApp no cabeçalho branco; sem "Cotar no WhatsApp" na loja. (11) Pixel: sem script do Meta e sem fbq nesta sessão antes de consentimento.
- **Não verificado (sem prova):** (a) cookies em sessão realmente limpa (o navegador desta sessão não foi zerado); a caixa "Marketing" desmarcada não foi aberta na tela; (b) "a partir de" nos relacionados e na vitrine (só a grade e a busca foram lidas); (c) WhatsApp em produto e atacado (o atacado não foi lido linha a linha); (d) checkout com CEP real que preenche o endereço (só o frete do carrinho foi lido, CEP 01001-000).
- **Observação:** o branch local `orcamento-alna-sale` tem 3 commits que não estão no `main` (0dc4880, b41a4e8, b367f2d), feitos em outra sessão. Não foram mesclados nem publicados por esta conferência.
- **Limpeza:** o carrinho deste navegador ficou com 12 un. da Mesa (só localStorage, sem pedido). Nada foi comprado nem enviado.
**14/12/2026 — Consolidação de campanhas (aprovada pelo dono; NADA publicado).** Página `alna.sale/orcamento` a construir como página própria; `/atacado` e a URL final do Google Ads ficam intocáveis até a conta voltar (ver `DECISOES.md`, 14/12).
- **Trava de deploy da Home (a decidir pelo dono):** o Cloudflare Pages publica `alna.sale` a cada push no `main`. Proposta: no painel do Cloudflare, Build > Branch control, desligar "Enable automatic production branch deployments" (referência: https://developers.cloudflare.com/pages/configuration/git-integration/ ; não li a página inteira, então confirmar no painel antes). Assim, push no `main` não muda o ar, e a Home só sobe quando o dono disser "publique". Não verificado no painel (o acesso é do dono).
- **Já no ar por causa do push anterior:** `alna.sale/orcamento` redireciona para a loja (regra em `home-cloudflare/_redirects`, commit 56ee198). Vai mudar quando a página própria for publicada.
- **Medições (14/12, desktop, 5x):** Home FCP 160–340 ms, carregamento 133–536 ms; `/atacado` FCP 164–248 ms, carregamento 127–209 ms; `store.alna.sale/orcamento` FCP 256–2056 ms (variável). Mobile ainda não medido.
- **Em aberto:** alna.cc sem registro DNS (Hostnet, desde 10/12).

**14/12/2026 — Publicação no Lovable (autorizada pelo dono) e conferência ao vivo.** Commit `c627bf1` no `main` (atacado + selo do kit na grade). Projeto Lovable "SITE ALNA" (`09ab1d1e-…`) estava no commit `c627bf1`; publicação disparada pela API (deployment `f72f5e91-…`, status "pending"; a API não confirma a conclusão).
- **Verificado ao vivo (14/12):** página da Mesa mostra "R$ 21,30 cada unidade", economia de R$ 4,35 (2%) e "Frete grátis" no kit (lote 2 já está no ar).
- **NÃO verificado / sem prova:** (1) `store.alna.sale/atacado` ainda mostra o botão antigo "Ver produtos e montar meu pedido" na checagem das 14/12 — refazer a conferência; (2) selo "a partir de R$ X/un no kit" na grade; (3) Bandeja → Mesa pelos relacionados (total R$ 21,73, botão ativo); (4) checkout 1366x768 e 1920x1080, cenários R$ 150 e R$ 250 com CEP; (5) parcelas 1x–12x; (6) busca "rosa"; (7) "a partir de" na grade, busca, relacionados e vitrine; (8) WhatsApp discreto; (9) cookies em sessão limpa.
- **Fora deste lote:** `npm run` tsc mostra erros de tipo pré-existentes em `src/routes/admin/orcamentos.tsx` (tipos do Supabase), que o build ignora; o build passa.

**14/12/2026 — Página de orçamento /orcamento (no `main`, NÃO publicada no Lovable).** Detalhes em `docs/DECISOES.md` (14/12, orçamento).
- **Feito no código:** página /orcamento (hero, vantagens, formulário com categorias em acordeão vindas do banco, resumo, popup "Confirma as informações?" com Editar/Enviar, estados de sucesso e erro); link "Orçamento" no cabeçalho da loja, na Home e em /atacado; Admin > Orçamentos (status "novo" por padrão); tabela `orcamentos`; função `submit-quote` publicada (v1).
- **Verificado de verdade:** `/orcamento` renderiza com categorias do banco; botão desabilitado com a lista do que falta; acordeão fecha o anterior; seleção persiste; máscaras de CEP e telefone; popup com os dados certos; Editar preserva tudo; popup cabe em 375 px sem estouro horizontal; validação e honeypot da função (sem gravar nada); 7 testes unitários da validação; build.
- **NÃO verificado (sem prova):** (1) **recebimento real do e-mail em contato@alna.sale** e o título/Reply-To no inbox; (2) envio completo com gravação (Enviar, popup de sucesso, botão Fechar indo para alna.sale); (3) popup de erro e "Tentar de novo" com falha real; (4) Admin > Orçamentos ao vivo (exige login de admin); (5) redirecionamento alna.sale/orcamento (a regra está em `home-cloudflare/_redirects`, mas o domínio ainda pode estar no Lovable).
- **Pré-requisito de e-mail:** DNS conferido em 14/12 por consulta pública: DKIM do Resend (`resend._domainkey.alna.sale`) publicado; SPF do subdomínio de envio (`send.alna.sale`) publicado; SPF da raiz não cita o Resend, mas o alinhamento vem do subdomínio. Isto não prova a entrega; só o teste real prova.
- **Aguarda o dono:** (a) autorizar **um** pedido de teste real (grava 1 linha "TESTE" em `orcamentos` e manda 1 e-mail para contato@alna.sale; eu marco o teste como "concluido" depois); (b) autorizar a publicação no Lovable (a página só fica visível para o público depois disso); (c) confirmar as decisões listadas em DECISOES (principalmente: falha de e-mail mostra sucesso ao cliente).

**14/12/2026 — Lote 2 da alna.sale no `main` (commit 9a12f32), NÃO publicado no Lovable.** Detalhes em `docs/DECISOES.md` (14/12, lote 2).
- **Feito no código:** Mesa Bandeja abre com MESA e total R$ 21,73 (causa: seleção herdada ao trocar de produto); checkout no computador com total na primeira tela (1366x768); parcelas "Nx de R$ Y · total R$ T"; kits com preço por unidade e economia; selos de frete e 5% por opção; "a partir de" onde há divergência; WhatsApp discreto (faixa verde do rodapé removida; "Cotar no WhatsApp" removido).
- **Verificado:** troca Bandeja → Mesa no desenvolvimento; checkout em 1366x768; 44 testes unitários; build.
- **Não verificado:** checkout em R$ 150 e R$ 250 com CEP; 1920x1080; busca "rosa" e "a partir de" na tela; cookies em sessão limpa; visual em produção.
- **Aguarda o dono:** (1) autorizar a publicação no Lovable (só depois disso a loja ao vivo muda); (2) decidir a página de atacado (ainda diz "Fale pelo WhatsApp…" e tem botão verde; fora deste lote); (3) decidir arredondamento das parcelas (aceito pelo dono: o total exibido é o que vale); (4) nome exato do produto "Cabos de Madeira para Colher de Pedreiro" (não existe no banco).

**10/12/2026 — checkout-create v115 publicada** (barreira de preço zero/sem custo ativa). Pendentes: confirmar CEP em janela anônima; decidir se Collore muda de título para aparecer na busca; conferir celular.
**11/12/2026 (pedido 9638):** (a) Toalha Collore: está na grade como "Toalha de Banho Banhão 500g" a R\$ 34,97 (cores vendáveis); o R\$ 34,76 era do registro-pai "toa" (não vendável). Não há bloqueio de vitrine. (b) CEP 01001000: não está no código, no banco nem nos 68 bundles ao vivo; no campo de CEP desta sessão ele vem vazio. Hipótese: preenchimento automático do navegador do dono. Para confirmar: o dono testa em janela anônima do Chrome. (c) Barreira de preço zero: pronta e testada em leitura; publicar a função exige o OK do dono na CLI do Supabase (modo agente bloqueou o --yes).
**10/12/2026 — Divergências admin × loja (pedido 9638). Pendente de publicação no Lovable:** guarda de preço zero na página do produto, mensagem de cupom no carrinho e mensagem da Precificação. **Pendente de decisão:** a barreira de venda sem custo no servidor (checkout-create) precisa publicar a função completa com os 8 arquivos _shared; não foi feita para não quebrar o checkout. **Pendente do dono:** conferir se o Socador R\$ 5,29 e as 21 variações fora da regra estão certos.

**10/12/2026 — Precificação por margem (no ar pela sincronização; tela publicada pelo dono):**
- Fórmula única em `supabase/functions/_shared/price-formula.ts`, usada pela sincronização (`sync-skus`, versão 90) e pela tela Precificação. Sem fila de aprovação: o preço calculado é gravado direto, com histórico em `price_history` e alertas em `price_alerts`.
- Aplicado: 73 preços subiram (ex.: Socador R$ 4,58 → R$ 5,29); ESTILETE_1 desbloqueado (R$ 3,08 → R$ 3,78). Segunda sincronização: nenhuma alteração.
- Cobertura: 74 variações ligadas ao FinMarket seguem a regra; 21 não (10 sem SKU, 11 com SKU que não existe no FinMarket) mantêm o preço atual.
- **Aguarda o dono:** (1) escolher entre R$ 3,78 (fórmula atual) e R$ 3,79 (planilha) para o ESTILETE_1, com a regra do maior preço que mudaria 31 produtos em 1 a 2 centavos; (2) decidir o que fazer com as 21 variações fora da regra; (3) confirmar o valor de venda do Socador (R$ 5,29).
- **Pendente do Claude:** conferir a tela Precificação ao vivo depois da publicação (exige login do dono).

**09/12/2026 — Resumo do dia (ajustes da loja, todos publicados e conferidos ao vivo, salvo onde indicado):**
- **Checkout:** "1 item"/"2 itens" no resumo (`2c0c3b9`); totais dentro de "Resumo do pedido" e "Finalizar pedido" dentro de "Forma de pagamento" (`bc70242`). Conferido ao vivo.
- **Produto:** sem "(-4%)" no PIX; "Ainda sem avaliações" quando não há avaliação; caixa "Forma de pagamento" removida (`456937e`); só uma variação marcada por vez, a primeira pré-marcada (`521d97b`); botão "Ver meu carrinho" de largura total logo abaixo de "Adicionar ao carrinho" (`6f75d4a`, `b85c22d`). Conferido ao vivo (navegador de teste, computador, não celular real).
- **Home:** banner "Até X% OFF" agora vem do maior "Desconto no anúncio" publicado; some quando for zero. Hoje as 86 variações estão em 0%, então está oculto. Conferido ao vivo. **Pendente:** o link "Garanta o desconto do mês" da campanha continua; o dono decide se segue o mesmo cadastro.
- **Meta Pixel ID:** movido para Configurações > Conexões de API (`6b816a0`). **Não conferido ao vivo:** a tela admin exige login do dono; o pixel só carrega com consentimento de marketing.
- **Permissão de gravação pública fechada (aprovado pelo dono, 09/12):** a chave pública tinha privilégio de INSERT/UPDATE/DELETE/TRUNCATE na tabela `site_settings` (a RLS já bloqueava a escrita de quem não é admin). Revogado para `anon` (migration `20261209230000_revoke_anon_meta_pixel_write`); a leitura continua, e o pixel segue sendo lido pelo site. Conferido: a leitura pública ainda retorna o ID. **Correção:** no resumo anterior eu tinha dito que a chave pública podia alterar o pixel; a RLS impedia isso, mas o privilégio era excessivo.
- **Pendências anteriores que seguem abertas:** restringir a leitura pública de `product_reviews` às avaliações aprovadas; publicar as avaliações de teste em Marketing > Avaliações; ativação automática do e-mail de avaliação (precisa da chave service_role/secret no Vault e do ok do dono); "sem juros" no checkout (dono decidiu manter, ver `docs/DECISOES.md`).

**08/12/2026 — Avaliações visíveis:** as 3 avaliações de teste do dono estão com `approved = false` (escondidas). Publicar em Marketing > Avaliações. Pendente: restringir a leitura pública de `product_reviews` (hoje a política "Public can read reviews" deixa ler também as escondidas); e decidir se o checkout mantém "(-4% nos produtos)".

**08/12/2026 — Avaliações em /conta:** aba "Avaliações" criada; e-mail de avaliação aponta para /conta/avaliacoes. Pendente: ok do dono para o envio do e-mail ao cliente do pedido 79a722c7 (precisa da chave de serviço do Supabase ou disparo pelo painel) e para a ativação automática (mesma chave). NPS: sem mudança.

**07/12/2026 — Avaliação do cliente após a entrega (item 7):**
- Código pronto e no repositório: página `/avaliar/<pedido>`, avaliações só aparecem na vitrine após aprovação (`approved`), migration `20261207010000_product_reviews_from_orders`. Funções `review-order` e `send-review-requests` publicadas no Supabase (esta última **não agendada**).
- **Texto do e-mail aprovado pelo dono** (registrado em `docs/DECISOES.md`). Hoje: 3 pedidos entregues, 1 cliente, nenhum enviado.
- **Aguarda o dono:** (1) ok para enviar a esse cliente; (2) ok para ativar o envio automático (hora em hora); (3) decidir sobre o e-mail de NPS (+1 dia após a entrega), que pode chegar junto.
- **Pendente do Claude:** conferir `/avaliar` no navegador; criar tela de aprovação de avaliações no admin (hoje só por SQL).

**21/11/2026 — Precificação e checkout (estado atual):**
- No ar: tela de precificação com coluna "Margem p/ promo" (padrão 0). Desconto no anúncio em 0% em todas as variações (até o Google entender).
- Commits no GitHub (`0a81b91`, `cf37825`): imposto somado por cima do valor de venda; checkout com a taxa da Asaas paga pelo cliente (cartão e Pix), taxas lidas pela API.
- Front publicado no Lovable e conferido ao vivo (21/11). Função `checkout-create` publicada na Supabase (21/11, 18:14, via Supabase CLI).
- Falta: fazer um pedido pequeno de teste (Pix e cartão) e conferir se o valor cobrado bate com o total mostrado e se a loja recebe o valor do anúncio.
- Divergência a confirmar: a API informa validade da promoção até 08/01/2027; a tela da conta mostra 14/12/2026. O código segue a API.
- Preços: quando a precificação for aberta depois da publicação, 66 produtos descem em média R$ 0,37 (medido antes).
- Google (Merchant Center, conta 5856969666): aviso de Deturpação, recebido por e-mail em 21/11 às 23h17 e ainda ativo. O botão "Discordo desse problema" ficou ativo depois de "Confirmar dados". **Análise solicitada pelo dono em 21/11/2026 (Merchant Center mostra "A análise foi solicitada em 21 de nov. de 2026").** Não pedir de novo enquanto ela estiver em andamento (cada pedido conta; limite de três). Aguardar o resultado; se recusada, aguardar antes de pedir outra. Pendente: conferir se o feed de produtos (Fontes de dados) está com o mesmo preço da loja (ex.: toalha R$ 28,57).
- Conferido em 21/11 (ao vivo):
  - Política de troca: `https://store.alna.sale/politica-de-troca-e-devolucao` responde 200 e traz razão social, CNPJ e endereço; prazo de 7 dias, frete de devolução por nossa conta, Código de Defesa do Consumidor. (O endereço `/troca-e-devolucao` que citei antes dá 404; o correto é o primeiro.)
  - Preço riscado: nenhuma das 71 variações tem preço "de" nem desconto no anúncio (0% em todas, confirmado no banco).
  - Margem p/ promo: **todas as 71 variações estão com 20%** (confirmado no banco). Isso muda o preço da loja inteira: a toalha passou de R$ 19,89 para R$ 28,57. Precisa ser confirmado com o dono se é o que ele quer.

**16/11/2026 — Análise de visitantes:** site publicado: `/loja` e camiseta UV retornam 200 e mostram produtos; `/admin` leva ao login. Fundamentos de busca aprovados na verificação atual. Search Console disponível sem propriedade verificada que cubra a loja; não foi possível confirmar desempenho/indexação. Prioridade proposta: confirmar descrição da camiseta (título unissex, embalagem feminina), depois divulgar produtos existentes para interessados reais com links identificados. Aguardar aprovação e confirmação do produto; nenhuma alteração comercial aplicada. Plano curto salvo em Files. Correções obrigatórias da verificação aplicadas; resultado `build OK` às 10:54:44 UTC. Não houve publicação nesta sessão.

**Atualização 11/11 a 12/11/2026 (sessão do checkout e dos relatórios):** (a) **Pagamento:** a escolha Pix ou cartão feita no produto agora chega ao checkout (commit `3cce2c7`, enviado ao GitHub). **Falta publicar a loja no Lovable** para ir ao ar (junto com UTM no carrinho e a tela Lista negra). Teste local: cartão marcado no checkout. (b) **Relatórios do Discord:** a mensagem das 13h (marketing) e a das 18h (setores) foram reescritas em blocos e parágrafos (ACESSOS, LINK UTM, COMPRAS, NOTIFICAÇÃO, CONTATAR; e auditoria e velocidade, setores, pendências). Código em `supabase/functions/relatorio-diario/index.ts`, commit feito e enviado, **publicado no Supabase** (versão 9; data e autor não registrados; verificado em 16/11, código igual ao commit 5b30aff; agendamentos das 13h e 18h com status succeeded). Testado com serviços simulados (13h e 18h geram as mensagens; GA4 fora do ar não quebra o relatório). Velocidade medida do computador de desenvolvimento não representa o cliente; usar PageSpeed. Pendências do dono: (1) publicar a loja no Lovable; (2) conferir no Discord a mensagem das 13h e das 18h (o Claude não tem acesso ao canal do webhook); (3) o banner de frete grátis da Home ganhou o logotipo (commit 781c4ad); a Home ainda precisa ser publicada para aparecer; (4) decidir sobre o johnsmith003 e os e-mails `storebotmail` (lista negra só com ok do dono). Anterior — **Atualização 06/11 a 10/11/2026 (sessão da Home e /atacado):** (a) Home no celular: card "Frete grátis" e selo "ALNA" com espaço reduzido pela metade; pulso discreto no botão "Veja todos os produtos" (verde mantido); rodapé em coluna, sem e-mail e sem "Contato"; selo acima do título agora "Oferta especial". (b) /atacado: selo "Ofertas especiais"; botões do convite no mesmo estilo e pulso da Home; "Falar no WhatsApp" removido do bloco principal (o WhatsApp segue no cabeçalho). (c) Regra do dono: o "20% OFF" é real, sem data de fim; cada mês há leitura de mercado e o desconto é definido; a auditoria confere o desconto do mês. Commits: `22075bd`, `81178ff`, `726d7e4`, `80e7ad5`, `b5e0bc3`, `76a8c10` (enviados; `76a8c10` traz o trabalho de 07/11: relatório das 18h, migração `auditoria_resumo`, `docs/auditorias/`). **Pendente do dono:** (1) decidir se aplica a migração `auditoria_resumo` no banco e publica a função `relatorio-diario`; (2) decidir a cor do botão (verde 3,3:1 de contraste; sugestão #15803d); (3) rótulo "Toque para ver os produtos"; (4) teste A/B do amarelo; (5) "Contato" no cabeçalho da Home (continua); (6) conferir o rodapé da loja (store.alna.sale).

**Última atualização: 01/12/2026 — Alerta da Asaas: o link do e-mail agora aponta para `/admin/configuracoes/conexoes` (commit a ser feito; `supabase/functions/_shared/payment-alert.ts`). A Asaas não estava fora: a API respondeu em menos de 0,5 s, e só a checagem das 12:00 UTC deu timeout. Teste do Pix pelo dono: QR code gerado corretamente (R$ 37,24). **Publicado em 01/12:** a função `payment-health-check` foi publicada no Supabase (versão 39, sem exigir login); o link novo já está no código publicado. Anterior — 22/11/2026 — Home: carrossel com um banner por setor (Cozinha, Toalhas e banho, Roupas, Ferramentas), cada um para `/loja/<setor>`, em `home-cloudflare/index.html` (commit ec42b86 e o commit seguinte desta data, ver `git log`). Ajustes desta data: no celular a imagem aparece inteira e o texto fica abaixo dela (sem cobrir rosto); qualquer ponto do banner leva ao setor; botões pulsam; faixa degradê entre os banners. Menu do computador: sem "Carrinho" e sem "Minha conta" de texto (commits `b7a2a29` e `be4e8f2`; os ícones de conta e carrinho continuam; no celular os dois seguem no menu). Ver `docs/DECISOES.md` (22/11). **Pendente do dono:** conferir no celular, depois de publicar, e confirmar que o rosto da embaixadora é fiel à foto oficial; decidir se o banner de Ferramentas fica com a oficina (atual) ou com a cena da caixa com fita (gerada, sem uso). **Pendente do Claude:** medir a Home no celular (PageSpeed) depois de publicar. Anterior — 07/11/2026 (auditoria semanal) — (1) alna.cc sem www: o dono testou e funcionou; a checagem do Claude pegou ~1 em 2 acessos com erro. Causa: o DNS de `alna.cc` tem registros extras (IPs 45.55.107.236, 104.156.247.183, 108.61.89.136 e IPv6) que não são da loja; o IPv6 responde 403 e o TLS entrega certificado de outro domínio (`*.f1.k8.com.br`). Pedir à Hostnet para deixar só o registro que redireciona para `www`. O certificado de `www.alna.cc` foi renovado (vale até 17/01/2027). (2) Relatório das 18h: a seção de setores lia a tabela `agent_task`, parada desde 19/10; corrigido — agora a parte "AUDITORIA DIÁRIA (automática)" traz itens A1 a A6 numerados (páginas, pedidos, carrinhos, agendamentos, registro dos setores, estoque 100). Testado com envio em 07/11. (3) Pedido 8433b1a9 segue PENDING desde 15/09 (R$ 59,40): decisão do dono pendente. (4) Nenhum pedido novo no banco desde 17/10; aguardando o pedido de teste que o dono vai fazer. (5) 64 de 71 variantes com exatamente 100 unidades (lista no relatório da auditoria), aguardando confirmação do dono. (6) RAG: parado; falta decidir o provedor de embeddings e a chave da LLM (ver `docs/planos/rag-base-conhecimento.md`). Anterior — 06/11/2026 — Home no celular: espaço entre o card "Frete grátis" e o selo "ALNA" reduzido pela metade; pulso discreto no botão "Veja todos os produtos" (verde mantido). Commit `22075bd`, enviado ao GitHub em `af04994` (merge com 6 commits remotos). Pendente do dono: rótulo "Toque para ver os produtos" e teste A/B de cor (amarelo) — ver `docs/planos/cta-hero-mobile-2026-11-06.md`. Ponto de atenção: texto branco sobre o verde tem contraste 3,3:1 (abaixo do mínimo para texto pequeno; sugestão #15803d ≈ 5:1, aguarda o dono). Anterior — 29/10/2026 — site (home no celular): banners com texto sobre a foto, cabeçalho em uma linha, WhatsApp com logo oficial, conta e carrinho só no menu, banner principal 14 px mais alto no topo. Publicado no GitHub; a home é HTML estático, então vale só depois da publicação na home. Pendente: texto 68x140 no admin; ícones de divergência no admin do catálogo; explicar a soma de descontos no atacado; menu da home com "Categorias" e "Loja" repetidos.** Anterior — 28/10/2026 — site: ajustes de cabeçalho, produto e frete aplicados (ver `docs/DECISOES.md`, seção "Site: cabeçalho, produto e frete (28/10)"); pendências do site em `docs/planos/auditoria-ponta-a-ponta-2026-10-28.md`.** Google Ads — 14/10/2026: 3ª contestação (6452570506) recusada em 13/10, confirmada pelo dono. Próxima avaliação em 20/10, só com fato novo.** Este arquivo existe para qualquer sessão (em qualquer máquina) retomar exatamente de onde parou.
Ao começar uma conversa: ler este arquivo, `AGENTS.md`, a memória (`MEMORY.md`) e, se o assunto for Google Ads, `docs/google-ads-contestacao/STATUS.md`.
Ao terminar algo ou receber novidade do dono: atualizar aqui (e no STATUS.md do Google Ads), commit + push + espelho no Drive.

O dono pediu (09/10/2026) que o Claude atue como **sócio**: o que mais pesa agora é **reativar o Google Ads** (tráfego comprando) e **deixar o site rápido e
convertendo**. Prioridade 1 e 2 abaixo.

---

## PRIORIDADE 1 — Google Ads suspenso (campanha de atacado parada)
Painel completo: `docs/google-ads-contestacao/STATUS.md` (protocolo no `README.md`, texto em `RASCUNHO-2a-contestacao.md`, fatos em `EVIDENCIAS.md`).
Conta **635-244-4697** (informacoes.asm@gmail.com) suspensa por "phishing"; 1ª contestação recusada em 08/10; **2ª enviada em 13/10/2026 (~10:30) e RECUSADA no mesmo dia (~11:15; e-mail sem motivo; "afeta contas vinculadas"). 3ª ENVIADA (nº 6452570506) em 13/10/2026 e **RECUSADA no mesmo dia**; decisão: parar de reenviar, 4ª só com informação nova e após ≥ 20/10 (~12:19) com o texto final (conta 962 declarada e campanhas removidas, história dos domínios, Search Console/Navegação segura limpos) — recusada, confirmado pelo dono em 14/10.** **05/11: alna.cc sem www continua 403 e com erro de certificado (só `www.alna.cc` redireciona); cobrar a Hostnet; conferir a URL final do Grupo de recursos 1 da campanha 635 (ver STATUS.md).** Não cancelar a conta, não criar conta nova, não reenviar às pressas (3ª só com informação nova). Plano em `STATUS.md` ("2ª CONTESTAÇÃO RECUSADA"): investigar as contas 962/172, pedir o motivo ao suporte do Google, revisar o texto "12x sem juros".

**28/11/2026 — 4ª contestação (nº 6453360872) RECUSADA: "phishing — Não concluído"; "Saldo não pago — Concluído". Conta segue suspensa.** Próximo passo depende de informação nova e decisão do dono (ver STATUS.md, "Atualização 28/11/2026"). Antes: enviada em 26/11 e em análise (27/11). Google pediu identidade e comprovante de pagamento (e-mail de 27/11, prazo ~27/12); dono ainda não achou onde enviar. Não enviar nada sem o ok do dono.

**Para poder abrir a 2ª contestação falta:**
1. **R5 — Hostnet / `alna.cc`: RESOLVIDO (verificado pelo Claude em 13/10 09:15).** `http://alna.cc` e `https://alna.cc` → 301 → `https://www.alna.cc` → 301 → `https://alna.sale/`; certificado válido (CN=alna.cc, 19/08 a 17/11/2026); `/wp-admin` também redireciona. Falta só o dono confirmar (se quiser) que foi a Hostnet que corrigiu e registrar a data/horário aproximado; **no dia do envio, reverificar**. (Atenção: o certificado vence em 17/11/2026; renova sozinho se for Let's Encrypt/AutoSSL.)
2. **R7 — outras contas de Google Ads:** além da 635 existem **172-390-8582** ("Cancelado", aleqs.santos@gmail.com) e **962-967-1605**
   (asm.express.logistica@gmail.com, não ativa/sem gasto segundo o dono). Dono: nunca anunciaram os domínios da ALNA. **Faltam:** (3) conferir se usam o mesmo
   perfil de pagamentos (ID "Conta do Google Payments" em Faturamento > Configurações vs **2160-7426-3129-2039** da 635) e (4) se há faixa vermelha/violação em cada uma.
3. **R11 — texto final** sem `[CONFIRMAR]` (Claude fecha quando 1 e 2 estiverem resolvidos).
4. **Reverificar no dia do envio:** `/atacado` com AdsBot, Search Console (ações manuais/segurança), Navegação segura, comandos no fim do STATUS.md.
5. Perfil de pagamentos do Ads (pagador agora ALNA COMMERCE LTDA): observar se o Google pede verificação.
**Já feito:** identidade da empresa no site; pagador do Ads = LTDA; Asaas = CNPJ da LTDA (verificado por API); `alnacommerce.com` corrigido; Merchant Center antigo
5722404568 **encerrado** (08/10 ~19h, sem comprovante); site publicado no estado descrito.
**Só uma contestação** e honesta; nunca criar conta nova de Google Ads; nunca anunciar a ALNA por outra conta enquanto a 635 estiver suspensa.

**Depois que a conta voltar** (já planejado, não aplicar antes):
- Responder **"No"** à pergunta de anúncios políticos da UE (Faturamento > Verificação do anunciante; não dá para salvar com a conta suspensa).
- Desligar "expansão do URL final" no Performance Max (para o anúncio não levar a páginas fora do `/atacado`).
- Negativar, uma a uma: fitness, academia, legging, treino, receita, grátis, usado.
- 2 títulos curtos (até 15 caracteres), 4 imagens, vídeo, sinais de público.
- Medir resultado: pedidos pagos por `utm_campaign = google-ads-atacado` (Supabase), custo de cupom e frete; pedir prints (Visão geral, termos de pesquisa, páginas de destino).
- Anúncios: nunca palavra TODA em maiúsculas (ALNA, OFF) — memória `feedback_google_ads_editorial_policy`.

**Lembretes agendados (se o app estiver aberto):** o de 10/10 09:00 já rodou (14:14 UTC; não há registro do que ele disse); o de **13/10 09:00** já passou (sem registro do que disse); o de **20/10 09:00** está reprogramado para o check-in do Google Ads — aponta para este painel.

---

## PRIORIDADE 2 — Velocidade e conversão (site rápido = mais compra)
Regra do dono: **toda mudança** traz antes "Espaço no back end" + "Efeito no carregamento"; Home ≤ 0,5 s. Notas PageSpeed celular de 08/10/2026: Home 99, Atacado 97,
Checkout 96, Produto 94, Carrinho 91, **Loja 70–81**.

1. **Imagens da `/loja` — redimensionar os cartões foi APLICADO e DESFEITO (3fe288c/d2a59bf): o dono não gostou; NÃO reaplicar. O que foi feito no lugar (pedido do dono): só o BANNER DO TOPO (`hero-ambassador-cutout.png`) foi compactado SEM perda: 590 KB → 230 KB, mesmo PNG, 1344×752, pixels idênticos. Falta: publicar, conferir ao vivo e MEDIR o PageSpeed da `/loja` (3 vezes). As fotos dos cartões ficam como estavam (até ~300 KB cada).** Proposta original (arquivada): Medido ao vivo: 21 fotos de capa de 1200×1200 px, 46–316 KB cada (≈3 MB no total; as 2 primeiras 294 + 272 KB),
   exibidas com ~250 px. Proposta: servir a foto dos cartões em **400 px WebP** pela transformação da Supabase (`/storage/v1/render/image/public/...?width=400&quality=60`;
   testado: 301 KB → ~64 KB), `fetchpriority="high"` na primeira linha e **fallback para a foto original** se falhar. Espaço no back end: 0. Custo da função: US$ 5/1.000 imagens
   diferentes (100 incluídas no Pro; temos 21 produtos); **o plano Pro não foi confirmado** (funcionou nos testes). Banner do topo (`hero-ambassador-cutout`, 576 KB PNG): **dono pediu para NÃO converter**.
2. **Medir PageSpeed** (celular, 3 vezes) da `/loja` e do carrinho/checkout depois das últimas mudanças (pop-up central, caixa do carrinho, CEP do checkout). O dono envia os prints.
3. A função `useSiteSettings` falha **toda** se uma coluna não tiver permissão (aconteceu em 09/10). Ideia de robustez (não aplicada): consulta resiliente com valores padrão.

---

## AGUARDANDO O DONO (decisões e ações)
- [x] **Cartão recusado (24/11): publicado (24/11, dono).** Funções `checkout-create`, `asaas-webhook` e `get-order-status` publicadas na Supabase (conferido: webhook v102 com o e-mail de recusa; checkout-create v104; get-order-status v89). Site no ar com o botão (conferido no bundle da página do pedido). **Pendente:** teste com cartão recusado de verdade, só com o "ok" do dono.
- [x] **E-mail de confirmação em toda virada para pago (25/11):** `asaas-webhook` v104 publicada (pendente ou cancelado → pago envia "Pagamento confirmado", com ou sem tentativas antes). Pedido de teste 10a9ccb1: voltou a pendente e depois a pago pelo aviso simulado ao webhook; o dono confirmou que o e-mail chegou. **Pendente:** só o teste com cartão recusado de verdade, com o "ok" do dono.
- [ ] **Contêiner Google Tag Manager `GTM-P5PV9CFG` (informado em 13/11/2026; código pronto em 13/11, NÃO publicado).** Dono escolheu (13/11): carregar o GTM junto do GA4, só após o aceite de "Análise de uso" (Home, /atacado e loja). GA4 trocado em 13/11 para `G-HXX69DW2QK` (propriedade `564286365`), ver DECISOES. Código: `home-cloudflare/consent.js`, `src/lib/analytics/gtm.ts` e `src/routes/__root.tsx`. **Falta:** (a) publicar a Home (Cloudflare) e a loja (Lovable); (b) conferir ao vivo com o GTM em modo "Visualizar" e medir PageSpeed celular antes/depois; (c) **não criar uma tag GA4 com o mesmo ID dentro do GTM** (conta a visita em dobro); (d) **confirmar que a conta de serviço do Google tem acesso de leitura à propriedade `564286365`** (Administrar > Gerenciamento de acesso à propriedade); sem isso o relatório diário do Discord e o card do admin dão erro. Histórico antigo continua na propriedade `554769095`.
- [x] Imagens da loja: ok dado e depois desfeito (ver item acima).
- [x] **(SUPERADO em 21/12/2026: a entrada de e-mail de alna.sale é o Cloudflare Email Routing; ver o topo deste arquivo.)** DECIDIDO em 10/11/2026 pelo dono: e-mail fica no Hostnet, plano de R$ 29,90/mês, com quantos e-mails forem necessários.** Zoho descartada (custo). Pendente só: confirmar no painel do Hostnet que o plano de R$ 29,90 tem e-mails ilimitados e aliases para `suporte@`, `contato@`, `desenvolvedor@` etc.; confirmar que a cobrança de R$ 119 saiu; e que `contato@alna.cc` continua funcionando. Não mexer no MX de `alna.sale` sem conferir antes. Histórico abaixo (não mais pendente):
- [x] (histórico) **Servidor de e-mail do `alna.sale` (caixas de entrada):** o dono criou conta no Zoho e a tela de hospedagem (`mailadmin.zoho.com/hosting`) só oferece planos pagos — Mail Lite R$ 6,25/usuário/mês (10 GB, cobrança anual), Mail Premium R$ 20, Workplace Padrão R$ 12, Profissional R$ 30. Conferido hoje nas fontes oficiais da Zoho: o blog em português (21/11/2025) diz que o plano gratuito foi **descontinuado** (quem criou conta antes de 10/09 mantém); a página de preços em português **ainda anuncia** "Mail gratuito — gratuito de forma vitalícia, sem cartão, até 5 usuários" com link direto `https://mail.zoho.com/signup?type=org&plan=free`; a ajuda oficial (02/09/2026) diz que o gratuito existe **só em alguns data centers** e que, sem ele na região, é preciso assinar plano pago. **Nada foi alterado no site nem no DNS.** Decisão pendente do dono: (a) tentar o link gratuito direto; (b) assinar Mail Lite (R$ 5 com 5 GB / R$ 6,25 com 10 GB por usuário/mês, anual); (c) e-mail profissional da Hostnet (preço NÃO conferido agora — a página bloqueou a leitura); (d) manter só o encaminhamento gratuito do Cloudflare (sem caixa própria). Em qualquer opção, `send.alna.sale` (e-mails automáticos da loja via Resend) fica intocado e a troca de entrada é feita no painel do Cloudflare.
- [ ] **Pedido de teste 8433b1a9** (Pix de 15/09, conta Asaas antiga, sem CPF gravado): cancelar? (`regenerate-pix` recusa por falta de CPF.)
- [ ] **Pix de teste sem pagar** (para provar o `regenerate-pix` ponta a ponta: QR existente → simular cobrança ausente → cobrança nova; limite 3, 30 dias).
- [ ] Respostas R7 (3) e (4), e acompanhar a Hostnet (R5).
- [x] **`alna.sale/atacado` — CONFERIDO AO VIVO em 14/10/2026: FEITO.** É uma página própria e leve na Home (`home-cloudflare/atacado/index.html`), não um redirecionamento (decisão do dono em 13/10: "segunda home para captura de leads… deve abrir rápido"). Resultado do teste: HTTP 200 em 0,36 s, título correto, bloco "Quem somos", sem erros no console (celular), 200 para o robô do Google (AdsBot). Não é mais necessário nenhum redirecionamento para `/atacado`. Ainda vale: conferir qual URL final a campanha de Ads usa (grupo de recursos).
- [ ] Daqui a 7–10 dias (por volta de 16–19/10): ver em Admin > Carrinhos abandonados quantos carrinhos foram salvos pela caixa vs sozinhos e decidir se a caixa "Salve seu carrinho" sai.
- [ ] Cupom de boas-vindas **2%**: se a adesão for baixa, subir em Admin > Cupons (BOAS_VINDAS) — a % aparece sozinha no pop-up.
- [ ] Contador: receber vendas em conta MEI de terceiro (antiga), regime tributário da LTDA, quem emite NF, destino do saldo da conta Asaas antiga (**manter a conta antiga até o saldo/pedidos liquidarem**).
- [ ] INPI: oposição à marca ALNA até 10/10/2026; checar a RPI depois (homônimo Alna Fitness).
- [ ] Como entregar "5% por responder a pesquisa" (o e-mail da pesquisa hoje não promete desconto).
- [ ] Opcional: MP4 de vídeo de produto (≈3 MB via ffmpeg local) + capa; miniaturas menores (coberto pelo item de imagens).
- [ ] Contato do WhatsApp para pedidos pendentes: o botão marca "enviado" só nos **carrinhos salvos**; pedidos pendentes ainda não têm marca (melhoria opcional).

## CLAUDE — verificações e acompanhamento
- [ ] Depois de cada publicação: "publiquei, confere se subiu" → conferir ao vivo (funções, páginas, pop-up). Antes de pedir publicação de coluna nova de `site_settings`: **GRANT SELECT por coluna e testar com a chave anônima** (memória `feedback_grant_colunas_site_settings`).
- [ ] Conferir as telas de admin que o Claude não consegue abrir (precisam de login): **Cupons** (4 caixas em "Cupons aleatórios": CARRINHO_ABANDONADO 5%, RECOMPENSA_INDICACAO 5%, CUPOM_EMAIL_MKT, BOAS_VINDAS 2%), **Carrinhos abandonados**, **Fluxo de E-mail** (fluxos 9 e 10), **E-mail marketing** — pedir print ao dono.
- [ ] Primeiras execuções reais: cron `process-abandoned-carts` (job 8, a cada 5 min; sem envio 22h–8h Brasília; apaga carrinhos com 90 dias parados); campanha de marketing de **27/10/2026** (primeira com cupom `NOVIDADE-xxxxxx` por pessoa); primeira indicação paga (cupom `INDIQUE-xxxxxx`, % espelhada).
- [ ] Horário de postagem da Melhor Envio: a correção de fuso foi **revertida** (o valor vem em UTC). Horário de **entrega** ainda não verificado — conferir no primeiro pedido entregue.
- [ ] Monitorar se o pop-up central da `/loja` reduz visitas orgânicas pelo Google (risco apontado; ele só aparece após interação humana). Se cair, reduzir para cartão no canto.
- [ ] Pedidos Pix pendentes antigos: `regenerate-pix` não refaz pedido sem CPF, com +30 dias, de cartão ou já pago.
- [ ] **FinMarket / sales-report** (12/10): **publicado e conferido ao vivo em 12/10** (sales-report: 200/400/401 corretos, 7 pedidos não pendentes, sem dado pessoal, cupons ok, gateway `null` sem `include_gateway`). **Pedido de teste do dono feito em 12/10 15:55 UTC (Pix, pago): conferido em 13/10 — fotos de preço reais (`pricing_estimated=false`), `pix_discount_pct=4`, e a Asaas MANDA o líquido no aviso (taxa R$ 0,99 e líquido gravados às 15:56 UTC, sem consultar a Asaas).** Esse pedido foi feito ANTES da publicação do Pix novo (usou a regra antiga: 4% sobre produtos+frete). Falta: (a) 1 Pix pequeno com frete pago para provar a regra nova (valor cobrado no Asaas = checkout); (b) gerar a etiqueta desse pedido e ver `label_price_cents`; (c) a trava do webhook ainda não foi exercitada por um evento atrasado de verdade.
- [x] **Google Ads — check-in de 20/10/2026 (encerrado em 10/11: o dono não tem resposta nova do Google; sem fato novo, não reenviar).** Histórico abaixo. A 2ª (6452545358) e a 3ª (6452570506) contestações foram recusadas em 13/10, confirmado pelo dono. Sem fato novo, não reenviar. Perguntar ao dono: se chegou alguma resposta nova do Google e qual era o URL final da campanha da conta 962 (ainda não confirmado).
- [ ] Hostnet: quando responderem, testar `http://alna.cc`, `https://alna.cc`, `www.alna.cc`, `/wp-admin` e MX/SPF.

---

## ESTADO DO SISTEMA (resumo do que existe, para não redescobrir)
**Cron (pg_cron, UTC):** `process-cart-reminders` */5 (pedido pendente: 10 min e 24 h) · `sync-delivery-status` */10 · `process-post-purchase-nps` hora cheia · `send-weekly-marketing` diário 10:00 (campanha a cada 20 dias; próxima 27/10) ·
`sync-skus-daily` · `payment-health-check` a cada 6 h · `keep-warm-atacado` */5 · **`process-abandoned-carts` */5 (job 8)**.

**Cupons (tabela `coupons`):** até 3 por pedido, percentuais somam (sem teto além de 100%). Cupons-**modelo** (`is_model`; o cliente não digita; geram um código por pessoa, uso único, ligado ao e-mail, contados por `source_coupon_id`):
`CARRINHO_ABANDONADO` (5%; e-mails de 24 h do carrinho salvo e do pedido pendente; código `VOLTA-…`, 7 dias, 1 a cada 30 dias por e-mail) · `RECOMPENSA_INDICACAO` (5%; `INDIQUE-…`, 30 dias, um por indicação paga; % espelhada em `site_settings.referral_reward_percent`) ·
`CUPOM_EMAIL_MKT` (`NOVIDADE-…`, 20 dias, por campanha) · `BOAS_VINDAS` (2%; `BEMVINDO-…`, 30 dias; só quem nunca comprou; % em `site_settings.welcome_coupon_percent`, `null` desliga o pop-up).
Cupons normais: ALNA10%OFF, ALNA5%OFF (atacado), NOVIDADE5%OFF.

**Carrinho abandonado:** tabela `abandoned_carts` (1 linha por e-mail); funções `save-cart`, `get-saved-cart`, `process-abandoned-carts`; caixa "Salve seu carrinho" só para quem ainda não deixou e-mail; salvamento automático para quem já deixou e-mail e aceitou lembretes (pop-up, caixa, checkout); lembrete 1 h (sem cupom) e 24 h (cupom); link `/carrinho?c=<token>[&cupom=...]` reabre o carrinho; Admin > Marketing > Carrinhos abandonados (botão WhatsApp via `wa.me`, uma mensagem por carrinho, contadores).
**Pop-up de boas-vindas:** só em `/loja`; após carga + 8 s + interação; centralizado, fecha só no X; função `welcome-coupon`; e-mail `welcome_coupon`; lista de marketing com origem `popup_loja`.
**Pix:** função `regenerate-pix` + `OrderStatusPanel` ("Gerando o seu Pix..."): reaproveita QR existente; senão cria cobrança nova na Asaas atual (cancela a antiga se viva); máx. 3 por pedido.
**Pagamentos:** Asaas da LTDA (chave em Admin > Conexões `payment_gateway`; webhook `asaas_webhook`); `payment-health-check` monitora chave/webhook. Conta Asaas antiga (MEI) ainda existe — não encerrar até liquidar.
**Checkout:** frete calculado ao digitar o CEP (8 números); e-mail pré-preenchido; "Confirme o e-mail" vazio de propósito.
**Alterações no banco feitas pelo Claude** ficam em `docs/db-changes-applied-by-claude.md` (não estão em `supabase/migrations/`).

**Commits desta etapa (09/10/2026):** ecfea6a (CEP do checkout) · c40c785 (carrinho abandonado) · f1b6c15 (reversão do horário Melhor Envio) · 21efff5/2265834/2812bd5 (cupons aleatórios, indicação, marketing) ·
15eee79 · c1ba1f1 · f10c360 · 173584b (caixa do carrinho, pop-up, salvamento automático, pop-up central) · 44647ed (GRANT em `site_settings`) · 311e835 e seguintes (pasta do Google Ads).

## Regras permanentes do dono (resumo; detalhes no AGENTS.md e na memória)
Sócio: antes de aplicar, trazer benefícios/riscos em linguagem simples; nunca aplicar sem "ok, aplique"; olhar de cliente novo; nunca adivinhar (confirmar na documentação oficial,
dizer o que é confirmado e o que é inferência); toda mudança com "Espaço no back end" + "Efeito no carregamento"; sincronizar status/textos em todas as telas; após cada commit: push + espelho no Drive;
dono publica no Lovable e pede "publiquei, confere se subiu"; nunca pedir/aceitar chaves ou tokens no chat; não reescrever histórico do git (usar reversão).

## O que mudou entre 09/10 (noite) e 12/10 (retomada)
- **10/10 11:39–11:40 (outra conversa):** o "Organizador de Etiquetas PDF" foi criado no site-alna (505cb99) e **desfeito logo em seguida** (cac931d); o dono decidiu que é um **projeto totalmente à parte** (github.com/alnacommerce-afk/etiqueta100x150). Registrado em `DECISOES.md`. Líquido no repositório: só 3 linhas em `DECISOES.md`.
- **12/10 09:50 — verificação feita pelo Claude (sem mudar nada):** `/atacado` 200 em 0,3–1,8 s (inclusive AdsBot); `/loja`, `/sobre`, `/contato`, política 200; `alnacommerce.com` 301 ok; **`alna.cc` igual (403 / certificado)**.
  Cron: todos os jobs rodaram nas últimas 24 h sem falha (inclusive `process-abandoned-carts` e `keep-warm-atacado`); saúde do pagamento (Asaas chave/webhook) ok; 0 e-mails com falha desde 09/10.
- **Uso real desde 09/10 18:00 UTC:** **0 pedidos novos**, **0 carrinhos salvos**, **0 inscritos pelo pop-up**, **0 cupons de boas-vindas** (a campanha de Ads está parada e o tráfego é baixo; ainda não dá para avaliar o pop-up/carrinho abandonado). 1 pedido pendente: o de teste 8433b1a9.
- Cópia do Drive atualizada em 12/10 (só `DECISOES.md` mudou de fato; os outros 4 arquivos listados na comparação eram só diferença de data após o vai-e-volta das etiquetas).

## O que mudou entre 12/10 e 13/10 (retomada)
- **`alna.cc` corrigido** (ver R5): http e https redirecionam e o certificado é válido. Era o bloqueio mais antigo da contestação.
- **Publicados e conferidos ao vivo em 12/10:** FinMarket/sales-report (+ trava do webhook + foto de preços no checkout), Enter no cupom do carrinho (conferido no código ao vivo), **Pix: 4% só sobre os produtos, frete inteiro** (checkout e `checkout-create`; versão 89 da função).
- **Pedido de teste do dono (12/10 15:55 UTC, Pix, R$ 31,50, cupom ALNA10%OFF)**: pago em ~1 min pelo webhook, fotos reais gravadas, taxa/líquido gravados pelo webhook. Ainda não gerou etiqueta (`label_price_cents` vazio).
- **Carrinho salvo (1) do próprio dono:** a 1ª foto do carrinho foi às 15:55 UTC (15 s antes do pedido); às 19:10 UTC ele montou outro carrinho e às 20:15 UTC saiu o lembrete de 1 h (o sistema trata como carrinho novo, porque a atividade é posterior ao pedido). Funcionou como desenhado.
- Outra máquina registrou em 12/10 (já no repositório): assuntos dos e-mails (boas-vindas, carrinho 24 h e 1 h), pagamento/segurança de 06/10 e o achado do `/atacado` 404 em `alna.sale`.
- Saúde: 0 falhas de cron em 24 h; Asaas (chave, fila, webhook, endpoint) ok; 1 pedido novo, 1 carrinho salvo, desde 09/10.
- `https://alna.sale/atacado`: achado de 12/10 (404), **já resolvido em 13/10** (página própria); conferido ao vivo em 14/10 (200). Ver o item FEITO acima.

## O que mudou durante 13/10 (resumo para a próxima conversa)
- **Google Ads (ver `docs/google-ads-contestacao/STATUS.md`, `AVALIACAO-2026-10-13.md`, `RASCUNHO-3a-contestacao.md`, `ENVIADA-2a-contestacao-2026-10-13.md`):** `alna.cc` resolvido (Hostnet); **verificação do anunciante concluída** (sem ela o formulário de contestação não abre); **2ª contestação (6452545358) recusada em ~45 min**; descoberta de que a conta **962-967-1605 teve 3 campanhas PMax desde 09/02/2026 (R$ 89,93)** com "Destino que não funciona" (provável loja anterior `alnacommerce.com`, não confirmado) — o dono **removeu as 3 campanhas** (~11:40) e **a 3ª contestação (6452570506, ~12:19) declarou as 3 contas e corrigiu as respostas anteriores**; suporte (IA) não dá motivo enquanto suspensa. **Resultado:** 3ª recusada em 13/10 (confirmado em 14/10).
- **Domínios (RDAP):** alnacommerce.com 17/12/2025; alna.cc 19/08/2026; alna.sale 20/09/2026 — todos jovens (hipótese de peso para a classificação automática; não confirmada).
- **Site (publicado e conferido):** `/atacado` com bloco "Quem somos"; cabeçalho "Parcele em até 12x no cartão" (sem "sem juros"); correção "comprasacima"; Enter no cupom do carrinho; **Pix: 4% só sobre os produtos** (frete cheio) em checkout e `checkout-create`.
- **FinMarket/sales-report:** publicado e conferido; pedido de teste do dono confirmou foto de preços real e taxa/líquido gravados pelo webhook. Falta: Pix de teste com frete pago para provar a regra nova do Pix; gerar etiqueta (ver `label_price_cents`).
- **Search Console / Navegação segura (13/10):** sem ações manuais, sem problemas de segurança, "nenhum conteúdo não seguro" (alna.sale e store.alna.sale).
- **Pendente do dono:** aguardar o Google;  decisões de pedidos de teste; assunto "para fechar hoje" no e-mail de carrinho (não aprovado).

- **Regra nova (13/10):** antes de enviar qualquer contestação ao Google, rodar a varredura do site (`docs/VARREDURA-2026-10-13.md`) e conferir `alna.sale/atacado`, `store.alna.sale/atacado`, domínios antigos e rodapé/identidade.

## PLANO B DE TRÁFEGO (criado em 13/10/2026) — ver `docs/PLANO-B-TRAFEGO.md`
Sem depender do Google Ads: (1) atacado B2B por WhatsApp; (2) Instagram/Facebook + WhatsApp Business; (3) Merchant Center (listagens gratuitas; feed sem `gender`/`age_group`/categoria); (4) SEO/Search Console; (5) Meta Ads (WhatsApp + catálogo; exige Meta Pixel, avaliar peso); (6) e-mail/indicação; (7) marketplaces depois. **Aguardando decisões do dono:** orçamento Meta, quem atende o WhatsApp, "ok, aplique" para feed do Google / código de origem no WhatsApp / Meta Pixel, e prints do Merchant Center e do Search Console.

- **Entregues em 13/10 (plano B):** modelos de mensagem e política do WhatsApp (`docs/WHATSAPP-ATACADO-MODELOS.md`), planilha de leads (`docs/modelos/leads-atacado.csv`) e passo a passo do Meta Ads do zero (`docs/META-ADS-PASSO-A-PASSO.md`). **Correção:** prospecção "fria" em massa por WhatsApp foi retirada (política do WhatsApp exige opt-in). Próximo passo do dono: Etapa 1–2 do guia do Meta (preparar dados e criar o portfólio) e mandar prints.

**Atualização 10/11/2026 (cabeçalho):** cabeçalho do alna.sale igual em Home e `/atacado`, fixo no topo ao rolar; menu da loja (store.alna.sale) com Atacado dentro do sanduíche (publicar no Lovable e conferir).

## 25/11/2026 — alna.cc: chamado aberto na Hostnet
- Chamado **#2383706** (assunto "Remover redirecionamento e registros de site do alna.cc (manter e-mail)"), aberto pelo dono em 25/11/2026 às 23:07. Status: **não atendido**.
- Pede a remoção do redirecionamento do "@" (www.alna.cc) e dos registros de endereço (A/AAAA/CNAME) do site; manter MX, SPF e DKIM (e-mail contato@alna.cc).
- **Pendente:** acompanhar o chamado. Quando a Hostnet responder, testar `http://alna.cc`, `https://alna.cc` e `contato@alna.cc` (envio e recebimento). O teste de e-mail de 25/11 chegou ao Gmail asm.express.logistica.
- **Retorno da Hostnet (26/11, atendente João Duarte):** a zona DNS de alna.cc só tem os apontamentos do e-mail. Verificado ao vivo: `http://alna.cc` e `https://alna.cc` sem resposta; registro MX presente (smtpzin1.f1.k8.com.br). O e-mail contato@alna.cc funcionou no teste de 25/11.
- **Pendente do dono:** fechar o chamado #2383706 e fazer a Avaliação Final no painel. Conferir se a linha "@ → www.alna.cc" ainda aparece em Site > Redirecionamentos (a Hostnet não citou essa linha).
- **Zona de DNS do alna.cc conferida pelo dono (26/11, print do painel, com IPv6 visível):** A `mbox` e `smtp`, CNAME `webmail`, MX `@`, TXT `@` (SPF), `default._domainkey` (DKIM), TXT `_dmarc` e AAAA `mbox`. Todos são de e-mail. Nenhum registro de endereço para `@` ou `www`. Pendente só o dono fechar o chamado #2383706 e fazer a Avaliação Final.

## Atualização 10/12/2026 (noite) — opções de quantidade, kit e variações
- **Publicado no Lovable pelo dono:** ordem das variações do menor para o maior preço e selo "Frete grátis" nas variações a partir do limite (conferido ao vivo, `docs/agentes/auditoria.md`).
- **No `main`, aguardando publicação do dono:** kit (variação com kit) e pedido mostrando unidades vendidas (`6714279`, `6152e28`). Opções de quantidade (`377ab95`) também aguardam publicação quando o dono cadastrar opções.
- **Dono deve decidir:** (1) se o kit fica com o peso e as medidas da base × N (frete); (2) quando o preço da base mudar, ajustar o kit (o preço é gravado); (3) usar opções de quantidade ou kits para compra em quantidade.
- **Pendente de confirmar com o dono:** o exemplo "1 unidade disponível" com 14 em estoque (o kit de 15 fica indisponível, conforme pedido).
- **Para conferir depois da publicação:** criar um kit de teste em produto em rascunho; checar o diálogo "+ Variação com kit", o débito de N por venda e o pedido mostrando "N unidades".

## Atualização 10/12/2026 (fim da noite) — kit acompanha a base
- **No `main`, aguardando publicação do dono:** kit com preço e custo que acompanham a base × unidades (`c00eded`), migração `kit_preco_segue_base` já aplicada no banco.
- **Regra fechada pelo dono:** o preço do kit vem da sincronização de SKUs (Precificação). Não é digitado.
- **Dono deve decidir:** frete do kit (peso e medidas da base × N); quando usar kit ou opção de quantidade.
- **Para conferir depois da publicação:** criar um kit de teste em produto em rascunho; conferir o preço do kit (base × N), a mudança após sincronizar um SKU, o débito de N por venda e o pedido mostrando "N unidades".

- **Kit editado à mão (10/12):** o preço dos kits de 35 e 70 unidades do Bate Bife foi corrigido para base × N. Sugestão para aprovar: bloquear a edição de preço de kit na Precificação.

- **10/12 (noite):** kits saem da Precificação (preço do kit = base × unidades, sempre). Caixa "Opções de quantidade" removida do admin; seletor da loja ainda existe no código, sem efeito. Aguardando publicação no Lovable.

- **10/12 (madrugada):** desconto por kit no diálogo "+ Variação com kit" (commit `55acbb1`). Publicar no Lovable e conferir: kit com desconto, pré-visualização do preço e lista de kits.

- **10/12 (categorias):** faixa de categorias abaixo do menu, no lugar do dropdown CATEGORIAS. Aguarda publicação no Lovable para conferir ao vivo.

- **Busca (11/12):** cadastrar sinônimos e nomes de linha em seo_keywords/focus_keyword (hoje vazios em todos os 34 produtos). Decidir se o título da Collore ganha o nome "Collore" (a busca já encontra sem isso).

- **Kit por secundária (11/12):** o dono testar no admin: criar kit numa secundária salva e conferir o nome e o pai. Se a loja mostrar o kit ao lado dos tamanhos, confirmar na vitrine.
- **Busca 9638 (11/12): decisões do dono.** (a) Onde apareceu "Toalha Banhão 500g/m² – 86x150cm Algodão Egípcio" a R$ 89,90 (URL, print, celular ou computador)? Não está em nenhuma fonte verificada. (b) Medida real da Collore: título e especificações dizem 80x150; a descrição diz 75x150 (confirmado no banco). Só alinho após a resposta.
- **Limite conhecido (busca/preço):** a página do produto pré-seleciona a primeira opção com estoque do grupo mais barato; a grade usa a comprável mais barata do produto inteiro. Hoje dão o mesmo valor em todos os produtos publicados.
- **Foto por variação (11/12):** variação sem foto própria mostra a foto principal. Cadastrar a foto da cor no admin (variação secundária) para a busca mostrar a cor certa. Confirmar no site publicado depois do Lovable.

## Atualização 12/12/2026 — correções finais da loja (pedido 9638)
- **Feito no código:** dados da loja lidos da configuração (cabeçalho, rodapé, contato, sobre, atacado, políticas, checkout); "a partir de" no lugar de "acima de"; selo do cupom alinhado ao checkout; calculadora do produto mostra valor; botão final com total; foto da variação no carrinho.
- **Não feito e por quê:**
  - **Home (alna.sale, `home-cloudflare/`):** é HTML estático; para ler a configuração precisa de decisão de arquitetura (build a partir do banco ou leitura no navegador após a primeira tela, que mexe na meta de 0,5 s). Também falta decidir o "Desconto do mês" (definir percentual, condição e prazo, ou remover) e o valor do frete no hero. **Aguarda o dono.**
  - **Endereço completo (rua):** saiu do site junto com `company.ts`, porque não existe no cadastro da configuração. Opção: incluir campo "Rua e número" em Dados da loja. **Aguarda o dono.**
  - **Teste de reflexo** (alterar horário e frete grátis e restaurar): não feito no banco de produção, para não mudar valores reais dos clientes. Precisa de ambiente de teste ou de autorização.
  - **Collore/Banhão** (medida 80x150 ou 75x150): aguarda confirmação do dono. "Cores sortidas" e foto do Short Branco não conferidos nesta rodada.
  - **Toalha Paris:** conferência de título, descrição e fotos não feita nesta rodada.
  - **Google Ads:** nenhuma contestação enviada; o pedido toca o assunto, então o texto de contestação segue com o Jurídico.

## Atualização 12/12/2026 (noite) — decisões do dono sobre o pedido 9638
- **Feito:** endereço completo em Dados da loja e nos textos; Home e atacado com dados oficiais no HTML e atualização após a primeira tela; "Desconto do mês" removido; frete "a partir de" na Home.
- **Pendente, com motivo:**
  - **Teste de reflexo** (horário e frete grátis): aguarda horário de pouco movimento indicado pelo dono (agora é horário de pico). O frete grátis fica de fora do teste se houver compra em andamento.
  - **Foto do Short Branco:** a foto atual é uma colagem com quatro cores. Precisa de foto só do short branco, no admin.
  - **Toalha Paris:** título e descrição dizem 68x130 cm e 270 g (coerente), mas o slug diz 68x140 e a descrição promete "diferentes cores" com uma única variação. Aguarda decisão do dono (ajustar texto ou cadastrar cores).
  - **Collore/Banhão:** medida aguarda confirmação do dono.
  - **Home:** publicação pelo Cloudflare Pages a partir do repositório; não confirmei se o deploy é automático no push.
  - **E-mail de marketing** (`src/routes/admin/marketing/fluxo-email`): CNPJ e cidade escritos à mão no modelo.
  - **Publicar no Lovable:** as mudanças da loja só chegam ao store.alna.sale depois da publicação.

## Atualização 10/12/2026 — pedido 9638 (parte do site)
- **Feito no repositório (ainda sem teste ao vivo):** cupom 5% automático a partir de R$ 250; pixel na Home só após aceite de marketing; alna.cc sem referência pública; foto da variação troca a principal.
- **Pendente de implementação:** checkout com total desde a abertura (reaproveitar o total do carrinho, sem "—" enquanto o frete e a taxa já existem); CEP limpo para visitante novo (evidência em janela anônima); Home como porta de entrada (busca, grade com preço real, bloco de atacado, bloco de confiança); Collore 80x150 cm no admin (título, descrição, especificações, remover imagens "CORES SORTIDAS" da galeria pública sem apagar de storage usado em outro produto); e-mail de marketing com CNPJ/cidade escritos à mão.
- **Testes ao vivo pendentes:** cupom em R$ 249,99, R$ 250,00 e acima; remoção de item abaixo de R$ 250; pixel antes/depois do aceite em sessão limpa; troca de foto por variação no celular e no desktop.
- **Depende do dono:** nada novo além da medida já informada; confirmar se o botão "Veja todos os produtos" da Home deve dizer "Veja a Cozinha" (hoje leva para /loja/cozinha).
- **Google Ads (Alexander):** verificação do anunciante, saldo/faturamento, textos e imagens dos anúncios e aprovação final do texto. Rascunho da 6ª contestação é do Jurídico; nada enviado.

## Atualização 10/12/2026 (noite) — auditoria ao vivo, 7 pontos
- **Feito:** checkout com total desde a abertura; validação de campos antes do pagamento; CEP limpo; textos sem "use o cupom" e sem "Oferta especial"; banner de cookies verificado ao vivo.
- **Não feito:** Home como porta de entrada (busca com sugestões, grade de produtos reais, bloco de atacado e bloco de confiança). É a maior parte do pedido e pesa na meta de 0,5 s da Home. Precisa de decisão do dono sobre quanto JavaScript a Home pode carregar.
- **Depende do dono:** publicar a loja no Lovable para os ajustes de checkout e de cupom aparecerem em store.alna.sale (a Home já está no ar). Decidir se "Desconto da loja" no resumo do checkout deve ter outro nome.
- **Depende da Alexander:** nada novo nesta rodada além do que já está registrado (verificação do anunciante, saldo, textos e imagens dos anúncios, aprovação final).

## Atualização 10/12/2026 (fim da noite) — home como porta de entrada
- **Feito:** home nova (topo, busca, faixa, hero, vitrine, atacado, confiança) — ver DECISOES de 10/12/2026.
- **Precisa de decisão do dono:**
  1. Regra de "atacado a partir de 35 unidades": não existe como regra geral. Quer definir preço por quantidade e aplicar no produto, ou a home continua dizendo "kits em quantidades maiores, veja na página do produto"?
  2. "Parcele em até 12x sem juros": confirmar. O total do cartão tem taxa embutida; sem confirmação, o rótulo "sem juros" sai da loja e do checkout.
  3. "Desconto da loja" no checkout: é desconto de Pix por preço de lista. Decidir a regra antes de renomear.
  4. Escolha da vitrine por giro e margem: o banco não tem vendas suficientes; quer informar quais linhas vendem bem nos marketplaces?
  5. Fotos da vitrine (23 KB a 138 KB cada): aceitar assim ou reduzir (miniaturas ou transformação de imagem do Supabase, que é plano pago).
- **Depende da publicação:** checkout, cupom e textos da loja (store.alna.sale) só aparecem depois de publicar no Lovable.
- **Testes ao vivo pendentes no alna.sale:** vitrine e busca após o deploy do Cloudflare; medida de performance antes/depois no domínio publicado (antes medido ao vivo: DCL 328 ms, load 331 ms, 14 requisições, com pixel ligado no navegador de teste).
- **Desempenho (ao vivo):** 1ª visita com cache frio 497 ms (uma medição) contra 328 ms antes da mudança (uma medição, com pixel ligado no navegador de teste). Precisa de média de 5 medições em celular antes de afirmar a meta de 0,5 s.

## 10/12/2026 (noite) — preço único, Collore, alt, checkout
- **Dono precisa publicar no Lovable** a loja (checkout com preço único, sem "Desconto da loja", sem "sem juros"). Depois da publicação, avisar para eu publicar a função `checkout-create` (preço único e totalValue). **Não publicar o Lovable antes da função**: ver DECISOES de 10/12/2026 (noite).
- **Decidir:** variação pai "Toalha Collore " com preço R$ 34,76 no banco (não vendida). Alinhar para R$ 34,97 ou deixar.
- **Ao vivo ainda não testado:** total Pix/cartão/12x em store.alna.sale (só após publicação do Lovable e da função).
- **Alt da tábua:** corrigido no banco (6 textos "inox" → madeira), fotos verificadas: todas são de tábua de madeira.

## 10/12/2026 (rodada 3) — pendências desta rodada
- **Função de pagamento (`checkout-create`):** pronta no repositório, NÃO publicada no Supabase. Publicar junto com a publicação da loja no Lovable (o dono publica no Lovable). Sem isso, a tela e a cobrança divergem. Evidência de publicação: a ser anexada depois do deploy.
- **Asaas (arredondamento):** confirmar no primeiro pedido real ou no sandbox que a parcela cobrada bate com a exibida (regra de piso + última).
- **Ao vivo não testado:** checkout em store.alna.sale (depende do Lovable); transições e CEP limpo em alna.sale/store (depende do deploy Cloudflare da home e do Lovable).
- **Dono decide:** título "Mais vendidos" só com prova de giro; kit por unidade pode ser ajustado (ex.: qual kit mostrar).
- **Variação pai "Toalha Collore " (R$ 34,76)** continua no banco, sem venda. Decidir se alinha a R$ 34,97.

## 10/12/2026 (rodada 4) — pendências desta rodada
- **Dono publica no Lovable** a loja para o novo frete da página do produto chegar a store.alna.sale. Até lá, o teste foi feito no ambiente local com os dados reais do banco.
- **Primeiro pedido parcelado real:** confirmar no Asaas que a parcela cobrada bate com a exibida (regra de piso + última parcela). Ainda não houve pedido parcelado em produção.
- **Pedido PIX de 01/12 (pendente, `61475289…`):** total R$ 37,24 ≠ subtotal R$ 3,31 + frete R$ 32,07 (diferença de R$ 1,86). Não vem da rodada de hoje; conferir antes de cobrar.
- **Toalha de praia dupla face (publicada):** não está no sitemap. Decidir se entra.
- **Frete por quantidade no mobile abaixo de R$ 150:** o recálculo foi testado no desktop; no celular, testado só com carrinho acima do limite.
- **Gerador do sitemap (prebuild):** `scripts/generate-sitemap.mjs` regenera `public/sitemap.xml` a cada build a partir do banco. Nesta rodada ele removeu as 4 URLs de categoria (/loja/cozinha, /loja/toalhas, /loja/roupas, /loja/ferramentas) e mudou datas de lastmod. Restaurado manualmente neste commit; o próximo build vai regenerar de novo. Decidir: incluir as categorias no gerador.

## 10/12/2026 (fim do dia) — pendências (Google Ads e site)
- **Google Ads (Jurídico):** 6ª contestação segue NÃO enviada. Bloqueios: (1) Hostnet: restaurar DNS de alna.cc (hoje sem resolução) e redirecionamento para alna.sale; (2) logs do Cloudflare de 08/10 03:27; (3) confirmar o que foi colado no item 3 do Campo 1 da 5ª (identidade: o dono não enviou documento); (4) informação nova e concreta; (5) não antes de 7 dias após 09/12; (6) texto final aprovado pelo dono.
- **Função de pagamento:** a nota da rodada 3 "NÃO publicada" está superada: a v117 em produção tem o código do cd7377c (ver rodada 4).
- **Pedido Pix de 01/12:** conferir a diferença de R$ 1,86 antes de cobrar.
- **Sitemap:** o build regenera do banco e remove as categorias (ver pendência acima).

## Meta Pixel (11/12/2026)
- **Publicar no Lovable** (o dono publica; só com autorização do Alexander, conforme a tarefa). Depois: abrir a Visão geral de eventos do Meta e conferir PageView, ViewContent, AddToCart e InitiateCheckout em "Eventos de teste" com uma visita real.
- **Purchase:** confirmar no primeiro pedido pago real (Gerenciador de Eventos). Não foi testado ao vivo.
- **Cupom ALNA10%OFF (decisão do dono):** existe no banco como cupom manual ativo: 10%, sem valor mínimo, não exibido no site, 8 de 14 usos. Usado em 6 pedidos desde setembro, a maioria com subtotal de R$ 10 a R$ 17 (indício de teste). O cupom automático oficial é 5% a partir de R$ 250. Opções: desativar o ALNA10%OFF ou manter com condição mínima. Nada foi alterado.


## 16/12/2026 — kit e nome da variação (aguardando publicação no Lovable)
- **Kit, desconto:** lápis ao lado da lixeira edita desconto, unidades e nome do kit (commit 618b38c, publicado e confirmado pelos prints do dono).
- **Kit, unidades:** commit 9d72660 + migração `20261216120000_kit_editar_unidades` aplicada no banco. Mudar unidades recalcula estoque, custo, frete e peso. Bloqueia se houver pedido pendente de pagamento com o kit. Nome não muda sozinho: renomear junto.
- **Nome da variação em destaque:** commit bffa8f8 (uma linha) e 09b45af (negrito, azul da marca), em `src/routes/produto/$slug.tsx`.
- **Ao vivo:** em 16/12 (12:45), store.alna.sale ainda mostra o layout antigo do nome do kit. **Não publicado no Lovable** até essa data. O dono confirma a publicação; depois conferir o nome em negrito de "Cabo Espeto . 100 unid" em store.alna.sale/produto/cabo-para-espeto-de-churrasco-em-madeira-13cm.
- **Não verificado logado:** edição de unidades e nome na tela de kit do admin (exige login do dono).
- **Pendente:** como o carrinho trata o preço de kit quando o desconto ou as unidades mudam com o kit já no carrinho; se pedidos antigos mantêm o preço da compra.
- **Pendente:** renomear o kit (ex.: "40 unid" → "20 unid") quando as unidades mudam.

## 16/12/2026 (13:33) — nome da variação publicado
- **Publicado no Lovable e confirmado ao vivo** (store.alna.sale, página do socador): nome da variação em negrito, dentro da caixa (commit 988f250). Pendência de publicação do nome em destaque resolvida.
- **Observação:** no mesmo dia o desconto do kit do socador (80 unid) aparece em 33% (preço R$ 214,40), antes 40% (R$ 192,00). Não foi feito por mim nesta conversa; confirmar se foi ajuste do dono.

## 16/12/2026 — Kit: caixa por unidades (código pronto, falta publicar)
- Publicar no Supabase as funções calculate-shipping, checkout-create, generate-shipping-label e get-order-shipment-info (usam `_shared/kit-pack.ts`). Até publicar, o frete e a etiqueta dos kits continuam com a regra antiga.
- Dono: confirmar nomes × unidades (COLHER 50CM X 40 UNID; Toalha de capivara · 20 unid).
- Depois de publicar: cotar frete de um kit grande pelo site (sem comprar) e comparar com o valor esperado.

## 16/12/2026 — Precificação: abas unidade e kit
- Dono publicar no Lovable e conferir /admin/marketing/precificacao (abre em "Precificação unidade"; botão "Precificação kit" mostra os kits).

## 16/12/2026 — Anúncio espelha a tabela
- Dono publicar no Lovable e testar: alterar um % na aba unidade e conferir se o anúncio muda sem clicar em "Sincronizar custos".
- Decidir: exigir login na função `sync-skus` (hoje qualquer um que conheça o endereço pode disparar a sincronização).
- Atenção: "Sincronizar custos" aplica de uma vez todas as mudanças pendentes (na simulação de hoje, 44 produtos mudariam, alguns +29%).

## 16/12/2026 — Frete por estado
- Dono conferir a coluna Frete ao vivo (depois de publicar no Lovable).
- Dono conferir medidas do TAB_CAN 21X35 (frete de R$ 46,20 para SP é alto para um produto de R$ 10,02).

## 16/12/2026 (22:14) — Precificação unidade e kit: o que falta
- **Dono publicar no Lovable** para valer: links `/admin/marketing/precificacao/unid` e `/kit`; planilha da aba kit (criar kit, estado, frete, valor final); "Aplicar a todos" do frete no kit; estado da linha "Criar kit" lembrado; salvar sem a tela sumir.
- **Depois da publicação, conferir ao vivo** (admin pede login; eu não entro). Conferir que o nome do kit no anúncio sai como "NOME X N UNID" e que o valor final aparece no anúncio.
- **Dono remover "X 1 UND" dos nomes** em /admin/catalogo, para o anúncio do kit ficar certo.
- **Frete alto em alguns kits:** ex.: 10 un. com R$ 385,05 em um kit e R$ 44,69 em outro. Conferir medidas da base em /admin/medidas.
- **Publicar as 4 funções** (calculate-shipping, checkout-create, generate-shipping-label, get-order-shipment-info) que usam `_shared/kit-pack.ts`: ainda com a regra antiga para kit no carrinho/etiqueta.
- **Decidir:** exigir login na função `sync-skus` e na `refresh-kit-freight` (hoje abertas, sem autenticação, por causa do cron).
- **Acompanhar** o cron `refresh-kit-freight-daily` no dia seguinte (06:15): ver em price_history a origem `frete_kit_diario`.

## 16/12/2026 (23:03) — Precificação, catálogo e estoque: o que falta
- **Dono publicar no Lovable** (último: 895d414 e f938337 em diante): estoque por ordem e em duas caixas; lixeira com confirmação em Precificação kit (9cf0175); lupa e ordem alfabética (2be2ac4). Depois: conferir ao vivo, logado.
- **Dono conferir a lupa e a ordem alfabética** nas abas unid e kit (só prova visual).
- **Catálogo:** "+ Variação com kit" removido (290e1e1); conferir ao vivo que não aparece mais.
- **Frete alto em alguns kits** (ex.: 10 un. com R$ 385,05): conferir medidas da base em /admin/medidas.
- **Publicar as 4 funções** com `_shared/kit-pack.ts` (ainda pendente desde 16/12).
- **Decidir:** login nas funções `sync-skus` e `refresh-kit-freight` (hoje abertas).
- **Limpar** o texto morto "Usar média real" / "Média em cupom" em precificacao/index.tsx (sem efeito na tela).

## 16/12/2026 (23:10) — Aviso do frete dos kits no Discord
- **Dono:** criar o webhook no Discord (Configurações do servidor → Integrações → Webhooks → Novo webhook) e colar a URL em /admin/configuracoes/conexoes, linha "Discord — avisos do frete dos kits".
- **Dono:** conferir o campo "Range do frete (%)" em /admin/configuracoes/envio-frete (padrão 10).
- **Depois do commit:** testar com o range muito baixo (ex.: 0,1) para forçar um aviso e conferir se chega no Discord.

## 16/12/2026 (23:45) — Discord do frete dos kits: conectado e testado
- Webhook colado pelo dono em /admin/configuracoes/conexoes. Teste enviado pelo banco: HTTP 204 e mensagem recebida no canal (print do dono).
- Falta: só o aviso real, quando a cotação de um kit passar do range (padrão 10%) na atualização das 06:15.

## 16/12/2026 (23:55) — Kit: nova regra de preço aplicada
- **Dono:** conferir a aba kit (Margem, Imposto, Cartão) e ajustar a margem kit a kit (padrão 10%).
- **Dono:** conferir se os anúncios dos kits refletiram (sincronização automática do anúncio).
- **Pendente:** `src/lib/kit-price.ts` e o teste ainda têm a fórmula antiga (não usada pela tela); remover em limpeza.
- **Pendente:** o aviso do frete dos kits no Discord ainda usa o frete antigo para comparação; não mudou com esta alteração.

## 16/12/2026 (00:05) — Kit com margem só sobre o produto
- **Feito no banco e na tela (ainda não publicado no Lovable):** publicar para a aba kit refletir a regra nova.
- **Dono:** conferir o kit BANJ_MAD_1 (10 un.) = R$ 223,63 depois de publicar.
- **Dono:** ajustar a margem kit a kit, se necessário (padrão 10%).

## 21/12/2026 (16:05) — Kit BANJ_MAD_1 conferido pelo dono
- Dono informou que o valor ficou corrigido (R$ 223,63). No banco o kit está em R$ 223,63 (atualizado 15:55, horário de Brasília). Em uma consulta anterior, a tela ou o anúncio mostravam R$ 233,55, a regra antiga. A causa exata não foi confirmada (tela não recarregada ou anúncio sem sincronizar).
- **Fechado:** conferência do BANJ_MAD_1 na aba kit.
- **Pendente:** se o R$ 233,55 voltar a aparecer no anúncio da loja, verificar a sincronização do anúncio.

## 21/12/2026 (16:20) — Exibição de R$/un dos kits: pronto no código, aguarda sua autorização para publicar
- **Dono:** autorizar a publicação no Lovable para a regra aparecer na loja (store.alna.sale). Não publiquei.
- **Dono:** conferir o caso da Tábua Canelada 21x35 kit 11 (sem R$/un, com frete grátis) e o Pilão com Socador (com R$/un) depois de publicar.
- **Pendente:** a home (alna.sale) só recebe a regra quando o DNS for migrado para o Cloudflare.
- **Pendente:** as opções de quantidade do admin continuam mostrando "cada unidade" (não são kits); decidir se entram na regra.

## 21/12/2026 (20:35) — R$/un dos kits: autorizado a publicar
- **Dono:** autorizou a publicação (resposta "sim"). Publicar no Lovable; depois conferir os dois casos (Tábua 21x35 kit 11 e Pilão com Socador).
- **Continua pendente:** a home (alna.sale) só recebe a regra com a migração do DNS para o Cloudflare.
