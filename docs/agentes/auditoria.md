# Diário do Auditor

Acrescenta sempre; nunca apaga. Cada entrada: data, computador, o que foi verificado, veredito por item e o que falta.

## 2026-10-14 — Computador HOME — implantação
- Skill `auditor` criada e aprovada pelo dono (Onda 1).
- Ferramenta de teste validada neste computador em 14/10: Playwright CLI 0.1.22 fora do repositório (`%USERPROFILE%\pw-eval`), usando o Chrome instalado. Teste da `/loja` como celular: título correto, 0 erros e 0 avisos no console, screenshot gerado.
- Pendente: instalar a mesma ferramenta no Computador TRABALHO, se o Auditor for chamado lá.

## 2026-10-14 — teste 2 (substituto)
- Subagente `auditor` NÃO reconhecido nesta conversa. Verificação de `alna.sale/atacado` feita por subagente genérico com as regras do Auditor: FEITO (200 em 0,65 s; título; "Quem somos"; AdsBot 200; 0 erros de console em viewport 390 px). Limitação: user-agent móvel não aplicado. Repetir com o Auditor real em sessão nova.

## 2026-10-14 — teste 2 (tentativa na mesma conversa)
- Tipo `auditor` NÃO encontrado ("Agent type 'auditor' not found"): a pedido de "retome" a conversa continuou a mesma sessão; funcionário novo não carregou. Teste 2 real pendente de uma sessão nova de fato.

## 2026-10-14 — Computador HOME — teste 2 da Onda 1 (substituto; o teste oficial segue pendente)
- **Tentativa oficial:** subagente `auditor` NÃO encontrado ("Agent type 'auditor' not found") e skill `auditor` NÃO reconhecida ("Unknown skill") nesta mesma conversa. Por isso o teste oficial (Auditor como subagente, contexto novo) NÃO foi concluído; precisa de sessão nova dentro de `C:\Users\Pichau\dev\site-alna`.
- **Verificação feita pelo Claude com a ferramenta do Auditor** (Playwright 0.1.22 em `%USERPROFILE%\pw-eval`, Chrome instalado, celular 390 px, só leitura; script de apoio fora do repositório):
  - Abre e tempo: HTTP 200; carga da página 377 ms (navegador) e 0,62 s (curl, celular); FEITO.
  - Título "Atacado de Utilidades Domésticas, Toalhas e Cozinha | ALNA" e H1 correto; bloco "Quem somos" com CNPJ presente; FEITO.
  - Sem formulário de dados: 0 `<form>`, 0 campos de e-mail/telefone; 4 links de WhatsApp; FEITO.
  - Robô do Google: HTTP 200 com user-agent do AdsBot em 0,19 s; FEITO.
  - Console: 0 erros e 0 avisos; 0 requisições com falha; FEITO.
  - Textos antigos: "sem juros" ausente; "comprasacima" ausente; FEITO.
  - Print: `%USERPROFILE%\pw-eval\prints\atacado-celular-2026-10-14.png` (fora do repositório).
- **Não verificado nesta rodada:** preço e frete da página (não estavam nos itens do teste); carga em rede lenta; user-agent do AdsBot pelo navegador (só pelo curl).
- **Veredito (substituto):** FEITO nos 6 itens acima. Não vale como teste do Auditor funcionário: repetir o teste oficial em sessão nova.

## 2026-10-14 — Computador HOME — teste 2 repetido (nesta conversa; substituto)
- Subagente `auditor` continua NÃO encontrado ("Agent type 'auditor' not found"). Teste oficial ainda pendente de sessão nova.
- Nova verificação ao vivo, mesmo roteiro (celular 390 px, Chrome, só leitura): HTTP 200; carga 701 ms; título e H1 corretos; "Quem somos" e CNPJ presentes; 0 formulários; 0 campos de e-mail/telefone; 4 links de WhatsApp; console sem erros nem avisos; 0 requisições com falha; AdsBot (curl) HTTP 200 em 0,64 s.
- Veredito (substituto): FEITO nos mesmos itens. Não vale como teste do Auditor funcionário.

### 14/10/2026 — Computador HOME — alna.sale/atacado no ar?
- Verificado ao vivo (curl, só leitura): HTTP 200, sem redirecionamento, 13,8 KB, título "Atacado de Utilidades Domésticas, Toalhas e Cozinha | ALNA", bloco "Quem somos" presente, nenhum formulário. AdsBot-Google também recebe 200 (0,19 s).
- Veredito: **FEITO** (página no ar). Não verificado: navegador real (console/celular) e preço/frete.

### 14/10/2026 — Computador TRABALHO — alna.sale/atacado no ar?
- Verificado ao vivo (curl, só leitura): `alna.sale/atacado` HTTP 200, sem redirecionamento, 13,8 KB, 0,10–0,29 s; título "Atacado de Utilidades Domésticas, Toalhas e Cozinha | ALNA"; "Quem somos" presente; sem `<form>`. AdsBot-Google recebe 200.
- `store.alna.sale/atacado` também HTTP 200, 28 KB; 1ª medida 3,2 s (frio), depois 1,4 s, 0,9 s e 0,5 s.
- Veredito: **FEITO** (no ar). Não verificado: navegador real (console/celular), preço e frete.

## 2026-10-16 — Computador HOME — pedido direcionado pelo gerente (planejamento; nada executado)
- Estoque de 100 unidades em 51 de 54 variações, gravado em lote às 16:14 UTC de 16/10: investigar a causa (Detetive).
- Teste visual da variação primária com um produto que tenha secundárias, depois da fase 2.
- Onda 1 no Computador TRABALHO (testes 1 a 4 e instalador): planejar a repetição, junto com o Backoffice.
- Pedido 8433b1a9: conferir a cobrança na Asaas antiga (Detetive), em conjunto com o Financeiro.

## 2026-10-17 — Computador HOME — conferência ao vivo após publicação no Lovable (só leitura, via curl)
- Pedido do dono: "publiquei no Lovable, verifique se ainda tem pendências".
- FEITO (HTTP 200): `store.alna.sale/loja`, `alna.sale/`, `alna.sale/atacado`, `store.alna.sale/atacado`, `store.alna.sale/checkout`, `store.alna.sale/sobre`, `store.alna.sale/contato`, `www.alna.cc` (chega à home), `alnacommerce.com`. AdsBot em `alna.sale/atacado` respondeu 200.
- PARCIAL: `store.alna.sale/produto/short-masculino` responde 200 e tem dados estruturados de produto com 16 ofertas. Produto com 16 secundárias e 4 primárias/simples. Não consegui ver a grade no navegador: falta a conferência visual (primária → secundárias) e a regra de "não vende primária".
- NÃO CONCLUSIVO: `alna.cc` sem `www` responde 403 em HTTP e falha no handshake TLS em HTTPS (curl). Na conferência de 13/10 estava verificado. Precisa reconferir pelo navegador antes de dizer que está fora do ar.
- Não alterei nada no site.

## 2026-10-28 — Computador HOME — Publicação da home (alna.sale, commit 1091bed), só leitura ao vivo
- Método: navegador embutido, `https://alna.sale/` em 375 px (celular). Sem login, sem formulário, sem pedido.
- FEITO (verificado ao vivo):
  - Cabeçalho em uma linha só: altura 60 px.
  - Botão de menu hambúrguer presente.
  - E-mail fora do menu (itens: Loja, Categorias, Sobre, Contato, Minha conta, Carrinho).
  - "Veja todos os produtos" com topo em 621 px: visível sem rolar a tela de 812 px.
  - Banners da mesa e do frete com texto sobre a foto (posicionamento absoluto).
  - Faixa de frete lendo o valor do admin: "acima de R$ 150" nos dois pontos.
  - Console sem erros.
- PENDENTE DE PUBLICAÇÃO (ainda não está no ar, não é falha):
  - Conta e carrinho ainda aparecem como ícones no cabeçalho do celular (commit local, não enviado).
  - Logo oficial do WhatsApp ainda não aparece; o ícone atual é o de balão genérico (mesmo motivo).
- Veredito: FEITO para o commit 1091bed; os dois itens acima aguardam a próxima publicação.

## 21/11/2026 — Conferência ao vivo: categorias da loja (commit 6429183)
- **Computador:** HOME. **Tipo:** só leitura, navegador integrado, store.alna.sale ao vivo.
- **Computador (desktop, 1ª checagem):** em /loja/toalhas a barra mostra Todos os produtos→/loja, Cozinha→/loja/cozinha, Toalhas→/loja/toalhas, Roupas→/loja/roupas, Ferramentas→/loja/ferramentas. Clique em Roupas, Cozinha, Ferramentas, Todos os produtos e Toalhas: a URL mudou em cada um, a categoria ficou em negrito e a contagem de produtos mudou (7, 9, 3, 28, 9).
- **Celular (375x812):** a gaveta "Veja nossas categorias" abriu, Ferramentas levou a /loja/ferramentas (3 produtos) e a gaveta fechou.
- **Console:** sem erros.
- **Observação (não é deste ajuste):** ao entrar na categoria aparece o pop-up "Seja bem-vindo" com cupom de 2
## 21/11/2026 — Conferência ao vivo: categorias da loja (commit 6429183)
- **Computador:** HOME. **Tipo:** só leitura, navegador integrado, store.alna.sale ao vivo.
- **Desktop:** em /loja/toalhas a barra mostra Todos os produtos→/loja, Cozinha→/loja/cozinha, Toalhas→/loja/toalhas, Roupas→/loja/roupas, Ferramentas→/loja/ferramentas. Clique em Roupas, Cozinha, Ferramentas, Todos os produtos e Toalhas: a URL mudou em cada um, a categoria ficou em negrito e a contagem de produtos mudou (7, 9, 3, 28, 9).
- **Celular (375x812):** a gaveta "Veja nossas categorias" abriu, Ferramentas levou a /loja/ferramentas (3 produtos) e a gaveta fechou.
- **Console:** sem erros.
- **Observação (não é deste ajuste):** ao entrar numa categoria aparece o pop-up "Seja bem-vindo" com cupom de 2%, a captação de e-mail já existente.
- **Veredito:** FEITO para os botões de categoria (desktop e celular). Não verificado: o restante da loja e o robô do Google.

## 08/12/2026 — Checkout: "item" no singular no título do resumo (commit 2c0c3b9)
- **Computador:** HOME.
- **Verificado ao vivo (store.alna.sale):**
  - Checkout com 2 itens mostra "2 itens" no resumo (prova: texto da página).
  - Bundle publicado do checkout contém `e.length===1?'item':'itens'`, portanto o singular está no ar; o caso de 1 item não foi reproduzido na tela porque o carrinho de teste ficou instável entre navegações.
  - Produto "Socador de Feijão": PIX sem "(-4%)" e "Ainda sem avaliações" quando não há avaliação.
- **Não verificado:** caso de 1 item na tela; /conta/avaliacoes e Marketing > Avaliações (exigem login do dono); prazo de entrega com CEP real.
- **Veredito:** FEITO (plural e bundle com singular), PARCIAL no teste visual do singular.

## 10/12/2026 — Publicação do commit 377ab95 (opções de quantidade)
- **Computador:** HOME. **Tipo:** só leitura, ao vivo (store.alna.sale).
- **Código publicado:** bundle `assets/index-DALdIU2P.js` e `assets/_slug-C8t4Zddt.js` contêm os textos novos ("Compre em quantidade", "Cotar no WhatsApp", "Frete grátis a partir de", "5% OFF com cupom").
- **Banco:** a consulta de produtos com as colunas novas responde 200. Nenhuma opção cadastrada e nenhum produto com a função ligada (ou seja, nada aparece para o cliente, como previsto).
- **/loja (desktop e celular):** abre, sem erro de console, sem selo indevido.
- **Página de produto real (desktop):** sem bloco "Compre em quantidade" (esperado), sem erro de console.
- **Carrinho:** não testado com linhas acima de R$ 150 ao vivo (não adicionei itens na loja, por regra de não alterar dados). Testado localmente antes da publicação.
- **Veredito:** FEITO para a publicação do código e para a ausência de efeitos indevidos. PARCIAL para o carrinho ao vivo com linhas que passam de R$ 150 e R$ 250 (ainda sem prova ao vivo).
- **Observação:** o navegador de conferência tem 1 item no carrinho de store.alna.sale (R$ 137,85, de sessão anterior). Não foi criado nesta conferência.
- **Falta:** cadastrar opções pelo admin e ligá-las por produto; depois, conferir a página, o card e o carrinho com um produto real.

## 10/12/2026 — Publicação do commit 1a0dfba (ordem das variações e selo nas variações)
- **Computador:** HOME. **Tipo:** só leitura, ao vivo (store.alna.sale, produto "Socador de Feijão de Madeira para Engrossar Caldo").
- **Código publicado:** o bundle da página do produto contém a ordenação (localeCompare) do commit novo.
- **Desktop:** ordem 1 unid (R$ 4,58), 80 unid (R$ 190,76), 150 unid (R$ 355,72). Selo "Frete grátis" em 80 e 150 unidades; ausente em 1 unid. Console sem erro.
- **Celular:** mesma ordem e selo na 80 unidades (print conferido). Console sem erro.
- **Pré-seleção:** não conferida ao vivo (o botão já mostra 1 unid marcado, que é a opção mais barata).
- **Veredito:** FEITO para ordem e selo, em desktop e celular. Pré-seleção confirmada no print do celular.

## 10/12/2026 — Kit "40 unid" no Socador (ao vivo)
- **Computador:** HOME. **Tipo:** só leitura (página real store.alna.sale; consulta de leitura no banco).
- **Dados (banco):** kit "40 unid" (base "1 unid", R$ 4,58, estoque 100). Preço do kit R$ 183,20 = 40 × R$ 4,58 ✓. Estoque do kit 2 = floor(100 ÷ 40) ✓. Custo do kit R$ 52,00 = 40 × base ✓.
- **Ao vivo (desktop):** variações "1 unid R$ 4,58" e "40 unid R$ 183,20" com selo "Frete grátis" na de 40 ✓; ordem do menor para o maior ✓; console sem erro ✓.
- **Não verificado:** carrinho com o kit; pedido mostrando "N unidades" (tela do admin, exige login); atualização de preço pela sincronização de SKU (exige sincronização real).
- **Veredito:** FEITO para a exibição e o cálculo do kit ao vivo. PARCIAL para o restante (carrinho, pedido, sincronização).

## 10/12/2026 (madrugada) — Desconto por kit: conferência ao vivo
- **Computador:** HOME. **Tipo:** só leitura.
- **Publicação:** NÃO FEITA pela Auditoria (publicação é feita pelo dono no Lovable). Não há como confirmar pelo site se o diálogo com o campo de desconto já subiu: o admin exige login e não aparece no bundle público.
- **Ao vivo (Socador, desktop):** kits 35 unid R$ 160,30 e 70 unid R$ 320,60, ambos com "Frete grátis", base 1 unid R$ 4,58. Batem com base × unidades, desconto 0%.
- **Banco:** 4 kits (Bate Bife e Socador, 35 e 70), todos com preço = base × unidades − desconto (0%). Conferido por consulta.
- **Veredito:** PARCIAL. Preços dos kits existentes FEITO ao vivo; campo de desconto no admin NÃO CONFERIDO (depende da publicação e de login).

## 10/12/2026 — Auditoria ao vivo pós-publicação (404 de produto e precificação) — PARCIAL

Computador: HOME. Só leitura (curl, consultas SELECT no banco, logs). Nada alterado.

**Verificado (FEITO):**
- Produto válido `socador-de-feijao-de-madeira-para-engrossar-caldo`: 200. Produto inexistente: **404** (era 200 antes da correção, commit c41d85f). Rota inexistente: 404.
- `store.alna.sale/atacado`, `/loja`, `/produto/...`: 200 para AdsBot-Google, AdsBot-Google-Mobile e Googlebot (~61 KB no produto, 33 KB no atacado). `alna.sale/` 200 para AdsBot e Googlebot, com "CNPJ" e "frete grátis" no HTML inicial.
- `alna.sale` 200; `www.alna.sale` → `alna.sale` 200; `alnacommerce.com` → `alna.sale` 200.
- Cron ativo: `sync-skus-daily` (09:00 UTC), `keep-warm-atacado` (a cada 5 min).
- Cupom ALNA5%OFF: 5%, mínimo R$ 250 (25000 centavos), limite de 10 usos. Aplicação é manual (não automática).
- Sem desconto Pix ao cliente no servidor (`checkout-create` grava `pix_discount_pct: null`); "4%" não aparece no código de checkout/carrinho.
- Estoque: `checkout-create` bloqueia compra acima do estoque e recalcula preços a partir do banco.
- Kits: 0 divergências entre preço do kit e base × unidades × (1 − desconto).

**Varição de preço do Socador (item 1):** a dinâmica foi identificada.
- Preço = custo total ÷ (1 − (imposto + taxa de cartão + margem)). Ex.: custo 130 + extra 72 + frete 10 = 212; ÷ 0,64 = 331 (R$ 3,31).
- O custo vem da FinMarket HUB pela função `sync-skus`. Ela roda pelo cron diário (06:00 BRT) e também pelo botão de sincronização em Precificação (`src/routes/admin/marketing/precificacao/index.tsx:481`).
- Em 10/12 a função rodou 8 vezes (03:11, 03:15, 03:16, 04:00, 04:26, 04:36, 04:37 e 09:00 UTC). Cada rodada recalcula o preço com o custo que estiver no momento.
- Os valores observados batem com as duas bases: R$ 4,58 (458) e R$ 3,31 (331). Ex.: 35 × 4,58 × 0,98 = 157,09; 70 × 4,58 × 0,96 = 307,78; 35 × 3,31 × 0,98 = 113,53; 70 × 3,31 × 0,96 = 222,43.
- **Não explicado:** R$ 75,20 para 35 unidades não é múltiplo de nenhuma das duas bases. Pode ser valor antigo (manual) de outra época. Sem histórico de preço no banco, não consigo provar de onde veio.
- **Não é cache:** a página lê o banco na hora (SSR, `cache-control: no-cache`).
- **Não é bug de leitura:** a mudança de custo vem da FinMarket HUB, que é externa.
- **Risco real:** qualquer mudança de custo na FinMarket HUB altera o preço de venda na próxima sincronização, sem alerta e sem aprovação do dono.

**Dono ou Hostnet / não verificado:**
- Histórico de custo e preço de cada rodada (o banco guarda só o último valor).
- Logs detalhados de cada chamada do `sync-skus` (só status 200 aparece).
- Se a FinMarket HUB mudou o custo ou se foi apenas o botão de sincronização.

**Divergências encontradas:**
- **Gravidade alta:** 7 variantes de produtos publicados com preço R$ 0,00 e estoque > 0, sellable (podem entrar no carrinho):
  - `short-masculino`: P, M, G, GG (estoque 100 cada).
  - `envelope-de-seguranca-para-e-commerce-envios-varios-tamanhos` (100).
  - `cabide-sanfonado-de-madeira-flexivel-7-e-10-pinos` (10).
  - `cabideiro-de-parede-de-madeira-natural-3-e-4-pinos` (10).
  - Exibição ao vivo não confirmada (o HTML divide "R$" do valor).
- **Avaliações:** 3 avaliações aprovadas (rating 5) de 08/12 com o mesmo comprador, "ALEXANDER DOS SANTOS MACHADO" (pedidos 79a722c7, b75dbe6a e c3c0c336, todos concluídos). O mesmo nome é o pagador pessoa física da conta de Google Ads 962-967-1605 (ver docs/google-ads-contestacao/STATUS.md). **Possível compra do próprio dono ou de pessoa ligada: confirmar com o dono antes de remover.** Não removi.

**Não verificado (sem acesso):**
- Logs e regras do Cloudflare de 08/10 03:27.
- Revisão automática de carrinho e checkout visível ao cliente (checkout é montado no navegador).
- Varredura completa de links internos e imagens 404 (feita só nas páginas principais e no sitemap).

**Proposta (não aplicada, aguarda "ok" do dono):**
1. Tirar da venda ou colocar preço nas 7 variantes com R$ 0,00.
2. Alerta quando o preço de uma variante mudar mais de X% numa sincronização, ou confirmação antes de aplicar.
3. Ocultar as 3 avaliações de 08/12 até confirmação de que são de clientes reais.

## 10/12/2026 — Causa da variação de preço do Socador (não idempotente) — CAUSA PROVADA, correção aguarda decisão do dono

**Causa:** dois escritores gravam `price_cents` com fórmulas diferentes, sobre o mesmo custo (212):
- `supabase/functions/sync-skus/index.ts` (cron diário 09:00 UTC e botão "Sincronizar custos"): preço = custo ÷ (1 − (imposto% + cartão% + margem%)). Com 1 + 5 + 30: 212 ÷ 0,64 = **331 (R$ 3,31)**.
- `src/routes/admin/marketing/precificacao/index.tsx` (linhas ~120-160 e ~305-340): preço = custo ÷ (1 − (margem% + margem p/ promo% + cupom% + frete%)) + cobertura de cartão em R$ (fixa), com desconto e imposto por cima. Com 30 + 10 + 0 + 0; cobertura R$ 1,00; imposto 1%: 212 ÷ 0,60 = 353 + 100 = 453 + 5 = **458 (R$ 4,58)**. Ignora `card_fee_pct`.
- A tela de Precificação **grava sozinha** o preço (`useEffect`) sempre que o valor calculado difere do gravado. Qualquer admin que abre a tela sobrescreve o preço que a sincronização acabou de gravar, e vice-versa. Por isso o mesmo custo alterna entre R$ 4,58 e R$ 3,31.

**Reprodução (cálculo puro, 5 execuções de cada):** fórmula da sincronização = 331 em todas; fórmula da tela = 458 em todas. Cada fórmula é determinística; o que não é idempotente é o conjunto dos dois escritores.

**Não provado:**
- Payload bruto da FinMarket HUB (a chave fica no Vault; não li nem imprimi). O endpoint ordena por `sku` e pagina com `range`, então a ordem é estável; não houve evidência de duplicidade.
- Linha do tempo exata das 8 sincronizações e das aberturas da tela (o banco guarda só o último valor; não há tabela de histórico de preço nem log de escritas do navegador).
- R$ 75,20 para 35 unidades: não é múltiplo de nenhuma das duas bases.

**Kits:** seguem a base (o trigger recalcula); conferidos, sem divergência.

**Correção não aplicada:** exige decidir qual fórmula vale. Alterar a fórmula muda o preço de todas as variações. Pela regra do dono, não altero sem aprovação. Opções:
1. Usar a fórmula da Precificação (mais completa, com cupom, margem promo e cobertura de cartão) nos dois escritores. Socador passaria a R$ 4,58.
2. Usar a fórmula da sincronização. Socador fica R$ 3,31; a Precificação deixa de gravar sozinha.

Depois: histórico de preço por variação, fila de aprovação para variação acima de 5%, alerta ao dono e trava contra preço zero com estoque.

## 16/12/2026 (22:15) — publicação no Lovable (conferência só leitura, sem login)
- **Método:** baixei o HTML e os arquivos JS publicados em store.alna.sale e procurei textos de cada commit. Não entrei no admin (exige login).
- **Chegou:** planilha da aba kit (ef8540d: "Criar kit", "Salvar kit", "Valor final", "Frete (estado)", mensagem de kit duplicado); seletor de estado por unidade com memória (3661d5d).
- **Não chegou:** links `/admin/marketing/precificacao/unid` e `/kit` (HTTP 404; commit 0a46ef2); "Aplicar a todos" do kit (d73cfac); estado da linha "Criar kit" lembrado (896d6fe); salvar sem recarregar (95558db); remoção das colunas "Média em cupom" e "Usar média real" (7a8a3a3) — ainda aparecem.
- **Veredito:** PARCIAL. Publicação anterior à d73cfac. Falta nova publicação no Lovable do HEAD e5aa231. Login do admin não verificado.

## 16/12/2026 (22:20) — nova publicação no Lovable (só leitura, sem login)
- **Resultado:** a publicação ainda não chegou. `/admin/marketing/precificacao/unid` e `/kit` seguem 404. O menu publicado ainda aponta para `/admin/marketing/precificacao` (a mudança de link é do commit 0a46ef2).
- **Ficou sem prova:** a tela de precificação em si não apareceu nos arquivos baixados desta vez (a parte do admin carrega sob demanda). Não dá para dizer se as versões de 95558db e e5aa231 estão lá.
- **Veredito:** NÃO FEITO para o que depende da publicação. Verificar logado depois.

## 16/12/2026 (22:22) — publicação chegou (print do dono)
- **Veredito:** FEITO para a tela `/admin/marketing/precificacao/unid` (print do dono): abas, "Sincronizados (47)", coluna Frete com "Aplicar a todos", sem "Média em cupom"/"Custo do frete".
- **Tempo de sincronização:** simulação de sync-skus leva 0,7 s a 4,2 s. A demora que o dono sente vem da publicação no Lovable até o site, não da sincronização.
- **Ainda sem prova:** kit (`/kit`) e o salvar sem recarregar; conferir na próxima publicação ou com login.

## 16/12/2026 (22:50) — publicação da lupa, ordem e rotas (só leitura, sem login)
- **Chegou:** `/admin/marketing/precificacao/unid` e `/kit` respondem 200 (antes 404). Texto "Buscar SKU", "Apagar kit", "Frete (estado)" e menu com `/unid` aparecem no código publicado.
- **Dead code:** o texto "Usar média real" e "Média em cupom" continua no arquivo publicado, mas as colunas não são mais desenhadas (print do dono confirma a tela sem elas). Sem efeito visível; limpar depois.
- **Ficou sem prova:** ordem alfabética e o filtro da lupa funcionando (exige ver a tela logada).
- **Veredito:** FEITO para rotas, lupa e botão Apagar kit no código publicado; PARCIAL para a ordem e o filtro (só prova visual).

## 16/12/2026 (23:05) — publicação de dc8cf64 (só leitura, sem login)
- **Rotas:** /admin/marketing/precificacao/unid, /kit, /admin/estoque e /admin/catalogo respondem 200.
- **Código publicado:** lupa "Buscar SKU", "Apagar kit", "Frete (estado)", "Aplicar a todos" e "Sincronizados" aparecem na precificação.
- **Estoque:** a caixa "SKUs (n)" (f938337) não apareceu no código publicado; "Estoque (calculado)" aparece. Provavelmente a publicação é anterior a f938337.
- **Veredito:** PARCIAL. Precificação ok; estoque com caixas ainda não confirmado. Login não verificado.

## 16/12/2026 (23:58) — publicação de ee1cce7 (só leitura, sem login)
- **Rotas:** /admin/marketing/precificacao/kit e /unid respondem 200.
- **Código publicado (kit):** "Margem (%)", "Imposto (%)", "Cartão (R$)", "Valor SKU", "kit_margem" (colunas novas) presentes; "Desconto (%)" ausente.
- **Veredito:** FEITO no código ao vivo. Não verificado: valores na tela logada (precisa do dono ou de print).

## 21/12/2026 (16:00) — publicação de 4eb3a12: kit com margem só sobre o produto (só leitura)
- **Rota:** /admin/marketing/precificacao/kit responde 200. O arquivo da aba kit mudou em relação à publicação anterior (ee1cce7).
- **Código publicado:** a fórmula nova está no bundle: produto × (1 + margem) + frete do estado + cartão, dividido por (1 − imposto).
- **Banco (BANJ_MAD_1, 10 un., RS):** preço gravado R$ 223,63, igual ao cálculo do dono.
- **Veredito:** FEITO no código ao vivo e no banco. Não verificado: a tela logada (valores na aba kit, precisa de print do dono).

## 21/12/2026 (20:50) — publicação de c0dfc82: R$/un só quando for vantagem (só leitura)
- **Código publicado:** os textos novos aparecem no bundle ao vivo: "Custo final por peça já com a entrega incluída", "cada unidade", "Economia de" e "no kit".
- **Regra no banco (dados reais, mesma conta da tela):** Tábua 21x35 kit 11 → frete grátis, sem R$/un. Pilão com Socador kit 25 e Socador de Feijão kit 60 → R$/un com economia.
- **Veredito:** FEITO no código ao vivo; a classificação dos casos bate com o banco. Não verificado: a tela renderizada (precisa de print do dono ou de navegador).
