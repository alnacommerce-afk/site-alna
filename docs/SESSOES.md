# Diário das sessões — quem fez o quê, em qual computador

**Regra (14/10/2026):** o dono usa **um chat por computador**, na mesma pasta do Google Drive; os chats **não se enxergam**. O que os liga é este diário, o GitHub e os bilhetes de presença do hook. Ao concluir um bloco de trabalho — e **sempre** que o dono disser que vai trocar de computador ou encerrar — o assistente **acrescenta** (nunca apaga) uma entrada abaixo, **com o nome do computador**, e faz commit e push.
Formato: `## AAAA-MM-DD HH:MM — <Computador> — título` + Feito · Em andamento · Próximo passo · Commits.

**Computadores:** **Computador HOME** = `PICHAUP-JOBNERU` (nome combinado pelo dono em 14/10/2026: tudo que foi conversado no chat do projeto neste computador foi feito por ele). O outro computador será nomeado quando o instalador rodar lá (arquivo compartilhado `.claude\computadores.json`, pasta do Drive).

---

## 2026-10-14 — Computador HOME — registro retroativo e início do modelo de dois computadores
Registro feito em 14/10/2026 a partir da conversa; **datas exatas e detalhes ficam em `git log`, `DECISOES.md` e `db-changes-applied-by-claude.md`**. Tudo abaixo foi feito pelo **Computador HOME** no chat do projeto:
- **Pedidos e e-mails:** correção do e-mail "chegou" repetido a cada 30 min (gatilho `track_order_events` comparando o status com um valor inexistente do enum); assuntos novos dos e-mails de boas-vindas e carrinho (12/10); cupom de carrinho abandonado confirmado em 5% (o "10%" era um e-mail de teste de 09/10).
- **Admin:** formulário de novo produto não perde dados; campos fiscais pré-preenchidos; **Precificação** do zero (fórmula `Custo ÷ [1 − (imposto + cartão + margem)]`, percentuais por SKU com preenchimento em massa, custo do frete, desconto de anúncio, sincronização diária com o FinMarket HUB); **Pedidos**: colunas "Valor Etiqueta" (valor real pelo `/me/orders/search` do Melhor Envio e cotação ao vivo para pedido ainda sem etiqueta) e "Rastreio", tabela sem rolagem horizontal; limite da IA do catálogo (cadastro salva sem complemento, ícone "?" no catálogo) e escolha de variações por botões.
- **Loja e Home:** banner da `/loja` com a embaixadora em recorte orgânico; link de campanha UTM aponta para `alna.sale`; botão principal da Home em duas linhas; correção do deploy da Home no Cloudflare (a integração com o GitHub estava desconectada); no checkout, trocar o CEP limpa o endereço inteiro.
- **Pagamentos e segurança (06/10):** incidente de 401 da Asaas e fila de webhooks pausada; monitoramento `payment-health-check` (a cada 6 h) com alerta por e-mail; valor `refunded` no enum de status; leitura pública de `site_settings` restringida por coluna (e-mail do admin e endereço de origem deixaram de ser públicos).
- **Planejamento (12–14/10):** avaliação de skills/agentes (Addy Osmani, Playwright CLI) → `docs/PLANO-AGENTES-E-SKILLS.md` (proposta); hook + skill de atualização automática do repositório → `docs/HOOK-ATUALIZAR-REPOSITORIO.md`; instalador para o outro computador → `docs/PASSO-A-PASSO-OUTRO-COMPUTADOR.md`.
- **Em andamento / próximo passo:** (1) instalar o hook no outro computador e dar nome a ele; (2) aguardar o ok do dono para a Fase 0 do plano de agentes (etiqueta no git + inventário dos commits); (3) pendências do Google Ads e Plano B de tráfego seguem em `PENDENCIAS.md` (outras conversas as atualizaram em 13/10).
- **Commits:** ver `git log` de 06/10 a 14/10/2026. O autor do repositório é o mesmo nos dois computadores; por isso este diário existe.

**Nota sobre registros anteriores:** `PENDENCIAS.md`, `DECISOES.md` e o painel do Google Ads citam "outra conversa/outra máquina" (09/10 a 13/10) **sem dizer qual computador**. Quando o outro computador for nomeado, o assistente pergunta ao dono e anota aqui a qual deles pertence cada registro.

## 2026-10-14 16:25 — Computador TRABALHO — hook de atualização instalado e correção de atribuição
- **Feito:** hook de atualização + skill instalados neste computador (`PICHAUP-TPQ5JRR`) com o instalador do Drive (`.claude\instalar\`); nome registrado em `.claude\computadores.json` como **Computador TRABALHO**; `settings.json` preservado (cópia `settings.json.bak-20261014-162145`); autoteste: "[REPO ALNA | Computador TRABALHO] em dia com origin/main (HEAD 279d44b)" e viu o HOME ativo (16:18).
- **Correção de atribuição (a pedido da nota de 14/10 acima):** a memória e o histórico de conversa **desta máquina** mostram que o trabalho de **12–13/10/2026** foi feito **no Computador TRABALHO**, não no HOME: relatório de vendas do FinMarket (`sales-report`, tabelas `order_item_pricing`/`order_payment_snapshot`, trava do webhook), Enter no cupom, **Pix com 4% só sobre os produtos**, frete grátis único em Configurações, 2ª e 3ª contestações do Google Ads (verificação do anunciante, conta 962, `AVALIACAO`/`VARREDURA`), página `alna.sale/atacado` com carrossel e "Quem somos", e-mails de carrinho sem urgência falsa, **Plano B de tráfego** (WhatsApp e Meta Ads). Os registros de `PENDENCIAS.md`, `DECISOES.md` e `google-ads-contestacao/` desses dias pertencem a este computador. (O trabalho de Precificação/Pedidos/Admin listado acima continua sendo do HOME.)
- **Em andamento:** Plano B de tráfego (aguarda o dono criar o portfólio da Meta — `docs/META-ADS-COMANDOS.md`); resposta do Google Ads é 4ª contestação só com fato novo e ≥ 20/10.
- **Próximo passo:** o dono confirma se a atribuição acima está certa; testar a continuidade entre computadores (Passo 3 de `PASSO-A-PASSO-OUTRO-COMPUTADOR.md`).
- **Commits:** ver `git log` de 12/10 a 14/10 (ex.: `533be84`, `da68e47`, `38dc070`, `e4b2f8a`, `d571e6b`, `ecdcc59`).

## 2026-10-14 19:30 — Computador HOME — confirmação da atribuição e instalação verificada
- **Verificado:** o hook do Computador TRABALHO está ativo (bilhete de presença com HEAD 279d44b, sem trabalho pendente; nome registrado em `computadores.json`). O commit 84a7dd2 foi puxado sem conflito.
- **Atribuição de 12–13/10:** o Computador HOME **confirma** que não executou neste chat os itens listados como de TRABALHO (relatório do FinMarket, Enter no cupom, Pix com 4% sobre os produtos, frete grátis em Configurações, 2ª e 3ª contestações do Google Ads, página `alna.sale/atacado`, e-mails de carrinho, Plano B de tráfego). Neste chat só os leu pelo Git. A origem exata continua sendo o histórico da máquina TRABALHO; o dono ainda precisa confirmar.
- **Do HOME (desde 14/10 e antes):** o que está descrito na entrada de registro retroativo acima.
- **Próximo passo:** o dono confirma a atribuição; em seguida o teste de continuidade (Passo 3 de `PASSO-A-PASSO-OUTRO-COMPUTADOR.md`).

## 2026-10-14 16:45 — Computador TRABALHO — nome registrado para o hook e imagens do Meta Ads
- **Feito:** (1) o hook avisou "computador sem nome" porque a sessão roda em `C:\Users\Pichau\dev\site-alna` (fora da pasta do Drive); nesse caso ele procura o nome em `%USERPROFILE%\.claude\hooks\computadores.json`: criei esse arquivo (TRABALHO e HOME). **Limitação conhecida:** com a sessão fora da pasta do Drive, os bilhetes de presença ficam em `%USERPROFILE%\.claude\hooks\presenca` (locais) e o HOME **não** os vê; para compartilhar presença, abrir o chat dentro da pasta do Drive (caminho com `Site da AlnaCommerce`) ou definir `ALNA_PRESENCE_DIR` (decisão do dono). (2) Preparadas as 6 imagens do anúncio do Meta (`docs/modelos/meta-anuncios/`).
- **Em andamento:** Plano B de tráfego — aguarda o dono: criar o portfólio da Meta (A.2 de `META-ADS-COMANDOS.md`) e mandar prints.
- **Próximo passo:** dono confirma a atribuição de 12–13/10 e decide sobre a presença (pasta do Drive ou variável de ambiente).

## 2026-10-14 — Computador HOME — revisão da resposta do Computador TRABALHO (Meta Ads, commit 489ffce)
- **Conferido e confirmado:** commits 42b76ec e 489ffce existem; 6 JPEG em `docs/modelos/meta-anuncios/` (100–211 KB, fora de `src/`, `public/` e `home-cloudflare/`, portanto fora do site); imagem vista: 4 produtos, faixa azul com categoria e `alna.sale/atacado`, sem marca de terceiros; `SESSOES.md` e `DECISOES.md` espelhados no Drive (idênticos); `META-ADS-COMANDOS.md` difere do Drive só no fim de linha; Google Ads sem mudança (decisão só após 20/10).
- **Pontos a decidir antes do anúncio (não aplicados):**
  1. **Promessa "5% acima de R$ 250" sem o código:** o desconto só vale se o cliente aplicar `ALNA5%OFF` no carrinho (a página `/atacado` diz isso). O anúncio do Meta não mostra o código; o cliente pode não receber o desconto.
  2. **Limite do cupom:** `ALNA5%OFF` tem `max_uses = 10` (uso atual 0). Com R$ 15–20/dia, o cupom pode acabar em poucos dias e a promessa deixa de valer.
  3. **Presença entre computadores:** o chat do TRABALHO está em `C:\Users\Pichau\dev\site-alna`, fora da pasta do Drive; por isso os bilhetes de presença ficam locais. Correção proposta: o instalador grava o caminho da pasta do Drive num arquivo local e o hook passa a usá-lo, sem depender de onde o chat foi aberto (muda o hook nos dois computadores; precisa de "ok, aplique").
- **Ajustes de texto (menores):** a resposta cita "A.2" do guia; o item está em "A) Preparar", passo 2. A citação "Dono: 'continue o que estávamos fazendo'" em `DECISOES.md` (489ffce) não pôde ser confirmada aqui; o dono deve confirmar ou o registro deve ser corrigido.
- **Próximo passo:** o dono decide os itens 1 e 2 (desconto no anúncio e limite do cupom) e autoriza ou não o item 3.

## 2026-10-14 — Computador HOME — ajuste do hook aplicado (caminho do Drive)
- **Feito:** hook v3 no Drive (`.claude\instalar\atualizar-alna.ps1`) e instalador atualizado (grava `alna-drive-path.txt`). Instalado e testado no HOME, com o chat fora do Drive.
- **Pendente no Computador TRABALHO:** rodar de novo o instalador (mesmo comando do LEIA-ME, com o nome "Computador TRABALHO"). Só então o bilhete dele passa a aparecer no Drive a partir de chats abertos fora da pasta.
- **Próximo passo:** plano de skills (com nomes por função) para o dono aprovar.

## 2026-10-14 — Computador HOME — Onda 1 de funcionários implantada
- **Feito:** skills `escrivao`, `auditor` e `advogado-google-ads` em `.claude/skills/`; diários em `docs/agentes/`; índice em `docs/agentes/README.md`; decisão em `DECISOES.md`.
- **Como chegam ao outro computador:** pelo `git pull` (estão no repositório). Mas o Claude só carrega skills novas ao abrir uma conversa nova. No Computador TRABALHO, abrir conversa nova depois do pull.
- **Pendente no Computador TRABALHO:** rodar de novo o instalador do hook (ver entrada de 14/10 acima), e instalar o Playwright CLI se for usar o Auditor lá.
- **Pendência aberta para o Escrivão:** contradição sobre `/atacado` em `PENDENCIAS.md` (linhas 118 e 126 dizem 404; linha 58 diz feito). Aguarda o dono.
- **Próximo passo:** testar cada funcionário em um caso real (o Escrivão no registro de hoje; o Auditor verificando `alna.sale/atacado`; o Advogado com o status atual, sem enviar nada).

## 2026-10-14 — Computador HOME — gerente e Auditor como subagente
- **Feito:** skill `gerente` e subagente `auditor` (`.claude/agents/`), aprovados pelo dono; índice e decisão registrados.
- **Pendente de teste:** o Auditor como subagente ainda não foi acionado de verdade; o teste é o próximo passo, com um pedido simples (verificar `alna.sale/atacado`).
- **Pendente de decisão do dono:** quais gatilhos do hook entram (lista da proposta anterior). Por enquanto o gerente trabalha só pela tabela de roteamento, sem hook novo.

## 2026-10-14 — Computador HOME — gatilhos do gerente implantados
- **Feito:** gatilhos propostos (3) em `.claude/settings.json` (projeto) e `.claude/hooks/gatilhos.ps1`; gerente atualizado para ficar travado até o "ok" (inclusive verificações). Testado com entradas simuladas: os três gatilhos disparam nos casos certos e a saída está em ASCII.
- **Ainda não confirmado:** se o campo do pedido se chama `prompt` no Claude Code real. O hook grava os nomes dos campos recebidos em `%USERPROFILE%\.claude\hooks\gatilhos.log`; conferir na primeira mensagem de uma conversa nova.
- **Pendente:** abrir conversa nova (para carregar gerente, Auditor e os gatilhos) e fazer o teste "publiquei a mudança do atacado, confere".

## 2026-10-14 — Computador HOME — gatilhos movidos para as configurações do usuário
- **Feito:** gatilhos saíram de `.claude/settings.json` do repositório (removido) e foram ligados em `%USERPROFILE%\.claude\settings.json` (backup feito). O instalador também liga os gatilhos.
- **Motivo:** o gatilho do projeto não rodou nesta conversa, enquanto o hook do usuário roda ao vivo.
- **Teste a fazer NESTA conversa:** a próxima mensagem deve gerar uma linha nova no log `%USERPROFILE%\.claude\hooks\gatilhos.log` com `campos=prompt` e horário real. Depois: mensagem com "publiquei, confere" para ver o lembrete do Auditor.
- **Pendente no Computador TRABALHO:** rodar de novo o instalador (com "Computador TRABALHO") e fazer o mesmo teste na conversa de lá.

## 2026-10-14 — Computador HOME — conferência do Lovable e próximos passos
- **Feito:** dono publicou no Lovable; conferido ao vivo (`store.alna.sale/atacado` com as mudanças de 13/10; loja, carrinho e checkout 200). Gatilho de mensagem confirmado ao vivo: o campo `prompt` existe e os lembretes do gerente apareceram nesta conversa.
- **Decisões:** orçamento Meta cerca de R$ 15/dia; Google Ads aguarda 20/10; Onda 2 começa ao final da Onda 1.
- **Pendente:** testes 2 (Auditor como subagente), 3 (Advogado, só leitura) e 4 (gerente de ponta a ponta); repetir os testes no Computador TRABALHO; Pix de teste com frete pago (dono).

## 2026-10-14 — Computador HOME — testes 2, 3 e 4 da Onda 1 (resultado)
- **Teste 3 (Advogado do Google, leitura):** o conteúdo de `STATUS.md` foi lido. Estado real: 3ª contestação (6452570506) recusada em 13/10; próxima decisão só a partir de 20/10 e só com fato novo. Achado para o Escrivão: o cabeçalho do `STATUS.md` ainda diz "2ª recusada", e o lembrete aparece como 16/10 em uma linha e 20/10 em outra. A skill em si NÃO foi acionada: "Unknown skill".
- **Teste 2 (Auditor como subagente):** o tipo `auditor` NÃO foi reconhecido nesta conversa (pasta de subagentes criada depois do início da sessão). Substituto (subagente genérico com as regras do Auditor): `alna.sale/atacado` FEITO: HTTP 200 em 0,65 s, título correto, "Quem somos" presente, 200 com AdsBot, 0 erros de console (viewport 390 px; o user-agent móvel não foi aplicado).
- **Teste 4 (gerente):** a skill NÃO foi acionada ("Unknown skill"). Nem a skill do Vigia (criada antes nas configurações do usuário) foi reconhecida nesta conversa. Conclusão: skills e subagentes novos só são carregados numa sessão nova.
- **Pendente:** corrigir o cabeçalho e o lembrete do `STATUS.md` (Escrivão, com o seu ok); repetir os testes 2 e 4 em sessão nova.

## 2026-10-14 — Computador HOME — tentativa dos testes 2 e 4 após "retome"
- A mensagem "Retome o projeto…" chegou na mesma conversa; o gerente e o auditor continuam não reconhecidos ("Unknown skill" / "Agent type not found"). Teste 2 e teste 4 seguem pendentes de uma sessão nova de fato (conversa separada, não a continuação desta).
- Teste 4 feito manualmente (sem executar), registrado em `docs/agentes/gerente.md`.

## 2026-10-14 — Computador HOME — pasta de sessão e stash da cópia do Drive
- Testes 2 e 4 ainda não rodaram: skills e subagentes do projeto só carregam numa sessão aberta dentro da pasta do repositório. Abrir a nova sessão em `C:\Users\Pichau\dev\site-alna` e mandar "retome".
- Stash da cópia do Drive: não aplicado (ver DECISOES de 14/10).

## 2026-10-14 19:35 — Computador HOME — testes 2 e 4 da Onda 1 (substitutos) e diários
- **Feito:** teste 2 (Auditor): subagente `auditor` e skill `auditor` não reconhecidos nesta conversa; verificação de `alna.sale/atacado` feita com a ferramenta do Auditor (Playwright em `%USERPROFILE%\pw-eval`, celular, só leitura): FEITO nos 6 itens (200, título, "Quem somos", sem formulário, AdsBot 200, console limpo). Teste 4 (gerente): skill `gerente` não reconhecida; plano para "trocar o texto do botão Finalizar pedido e avisar clientes por e-mail" montado sem executar nada (ok do dono não recebido).
- **Commits:** `2361ed7` (diários `docs/agentes/auditor.md` e `docs/agentes/gerente.md`), enviado ao GitHub (`aa70fdf..2361ed7`). Esta entrada sai em commit separado.
- **Em andamento:** testes oficiais 2 e 4 da Onda 1 pendentes de sessão nova dentro de `C:\Users\Pichau\dev\site-alna`.
- **Próximo passo:** o dono decide o texto do botão e para quem é o aviso por e-mail (perguntas no diário do gerente); repetir os testes 2 e 4 em sessão nova; Computador TRABALHO rodar o instalador de novo.

## 2026-10-14 — Computador HOME — testes 2, 3 e 4 confirmados em sessão nova
- **Sessão:** conversa nova dentro de `C:\Users\Pichau\dev\site-alna` (login refeito no próprio terminal do app).
- **Teste 2 (Auditor):** skill do Auditor acionada na tela; `alna.sale/atacado` conferido ao vivo e respondido como FEITO (página no ar, título, "Quem somos", sem formulário, robô do Google abre). Preço e frete e navegador de celular não conferidos nesta rodada.
- **Teste 3 (Advogado do Google):** `Skill(advogado-google-ads)` carregada; leu `STATUS.md`, não reenviou nada, pediu para registrar qualquer novidade e perguntou o endereço que as campanhas antigas da conta 962 anunciavam.
- **Teste 4 (gerente):** `Skill(gerente)` carregada; plano para "trocar o texto do botão Finalizar pedido e avisar clientes por e-mail" sem executar nada; pediu o texto novo do botão, o público e o assunto do e-mail, e se o e-mail sai separado da campanha de 27/10.
- **Teste 1:** nenhum registro nos diários sobre o que era; o dono não lembra. Fica para definir.
- **Pendente:** repetir os testes 1 a 4 no Computador TRABALHO (com a ferramenta do Auditor instalada lá); corrigir o cabeçalho e o lembrete do `STATUS.md` (com o ok do dono); Pix de teste (dono); Google Ads só após 20/10 e com fato novo.
- **Próximo passo:** amanhã, orientar o dono nos testes da Onda 1.

## 2026-10-15 a 17/10 — Computador HOME e Computador TRABALHO — registro retroativo (Memória do Backoffice)
- **Motivo:** o diário parou em 14/10, enquanto houve mais de 30 commits entre 15 e 17/10. Esta entrada junta o que está no `git log` (fonte: commits de `ab687b1` a `92ba304`).
- **Atribuição não verificada:** o `git log` não diz qual computador fez cada commit de 15/10 a 16/10. A presença do TRABALHO é de 16/10 19:46. Os commits de variações, Caixa e carrinho desse período são desse intervalo, mas a origem exata fica para confirmar com o dono.
- **Computador HOME:** Vendas criada (Vendedor, Estoquista, Vitrine), migração do quadro (Backoffice dividido em Executor e Memória), registros de direcionamento, testes 1 a 3 da skill do Backoffice (17/10), diários atualizados.
- **Decisões do dono no período:** em `docs/DECISOES.md`, de 15/10 a 17/10.
- **Pendências abertas:** em `agent_handoff` (Supabase), última versão de 17/10.
- **Continuidade a partir de agora:** tabelas `agent_task` e `agent_handoff` no Supabase (migração `agent_continuidade_tarefas_e_handoff`, aplicada em 19/10).

## 2026-11-06 — Computador HOME — espaço do frete e pulso do botão da Home
- **Pedido do dono:** reduzir pela metade o espaço entre o card "Frete grátis" e o selo "ALNA" no celular; avaliar a cor do botão "Veja todos os produtos" (psicologia das cores, pesquisa na internet); depois "deixe o verde e o pulso pode fazer"; depois "faça todos os commits" e "e push"; por fim "atualize os docs".
- **Feito:** espaço reduzido de ~96 px para ~51 px (CSS, `.hero-img` 432 px e `.badges` 278 px); verde avaliado com contraste (3,3:1 com texto branco; sugestão #15803d ≈ 5:1, não aplicada); pulso discreto aplicado (escala 1 → 1,03 a cada 2,4 s, respeita "reduzir movimento"); plano em `docs/planos/cta-hero-mobile-2026-11-06.md`; verificado no navegador em 375 px.
- **Commits:** `22075bd` (Home + docs); merge `af04994` com 6 commits remotos (mudanças em `src/integrations/supabase/types.ts`, `previewAuthStorage.ts` e `.lovable/`, de outra origem, não tocadas aqui); enviado em `main`.
- **Não verificado:** build e site publicado depois do push.
- **Pendente do dono:** rótulo de apoio "Toque para ver os produtos"; decisão sobre o contraste do verde; teste A/B de amarelo com medição no GA4.
- **Próximo passo:** a Memória do Backoffice deve registrar este bloco em `docs/SESSOES.md` no próximo commit (já registrado aqui).

## 2026-11-07 — Computador HOME — auditoria semanal, correção do relatório das 18h
- **Pedido do dono:** auditoria semanal de todos os setores; relatório no Discord com título "AUDITORIA SEMANAL"; corrigir a falha de ligação do relatório; retestar alna.cc; avaliar segurança do banco; confirmar as páginas; conferir o pedido 8433b1a9; diagnosticar o RAG; atualizar o diário do gerente.
- **Feito:** migração `auditoria_resumo` (só leitura, só service_role); Edge Function `relatorio-diario` v3 com a seção "AUDITORIA DIÁRIA (automática)" (itens A1 a A6), testada com envio ao Discord em 07/11 (HTTP 200, `enviado: true`). Relatório semanal em `docs/auditorias/auditoria-semanal-2026-11-07.md`.
- **Causa da falha de ligação:** a seção "Setores" lia `agent_task` das últimas 24 h; a tabela não é atualizada desde 19/10.
- **Commitado em `76a8c10` (10/11).** Trabalho de 07/11 (migração, Edge Function, docs) entrou no `main` com o mesmo commit. Migração ainda não confirmada como aplicada no banco; função `relatorio-diario` não publicada.

## 2026-11-06 a 2026-11-10 — Computador HOME — Home e /atacado (esta conversa)
- **Pedidos do dono:** espaço do frete no celular pela metade; avaliar a cor e o pulso do botão "Veja todos os produtos"; rodapé em coluna sem e-mail e sem "Contato"; botões do /atacado com o estilo do botão da Home; remover "Falar no WhatsApp" do bloco principal; selos "Oferta especial" (Home) e "Ofertas especiais" (/atacado).
- **Feito:** commits `22075bd`, `81178ff`, `726d7e4`, `80e7ad5`, `b5e0bc3` (enviados ao `main`; merges com remoto em `af04994` e `612fd6e`). Arquivos: `home-cloudflare/index.html`, `home-cloudflare/atacado.html`, `docs/planos/cta-hero-mobile-2026-11-06.md`, `docs/planos/auditoria-ponta-a-ponta-2026-10-28.md`.
- **Não feito:** entrada de 07/11 em `docs/DECISOES.md` sem commit (arquivo com alterações de outra sessão). Build e site publicado não conferidos depois dos pushes.
- **Atenção:** o commit do merge `612fd6e` trouxe `.lovable/plan.md` e `src/integrations/supabase/types.ts`, de outra origem.
- **Próximo passo:** o dono decide o commit do trabalho de 07/11 de outra sessão e as decisões de cor, rótulo e teste (ver `docs/PENDENCIAS.md`).

## 2026-11-10 — Computador HOME — commit e push do trabalho de 07/11
- **Pedido do dono:** commitar e enviar o trabalho de 07/11 da árvore; atualizar os docs.
- **Feito:** commit `76a8c10` (relatório das 18h com auditoria diária, migração `auditoria_resumo`, `docs/auditorias/`, registros nos docs); push `612fd6e..76a8c10` em `main`.
- **Não feito:** migração não aplicada no banco por esta sessão; função `relatorio-diario` não publicada; build e site não conferidos.
- **Próximo passo:** dono decide se quer aplicar a migração e publicar a função.

## 2026-11-10 — Computador HOME — cabeçalho do alna.sale e menu da loja
- **Pedido do dono:** cabeçalho de `/atacado` igual ao da Home; fixo no topo nas páginas do alna.sale; menu da loja com Atacado dentro do sanduíche, sem WhatsApp e com faixa verde e carrinho como estão.
- **Feito:** cabeçalho da Home copiado para `/atacado` (sticky em Home e `/atacado`); menu da loja em `src/components/site/site-header.tsx` com ATACADO; `tsc` ok; `/atacado` conferido em 375 px (menu e sticky).
- **Não feito:** loja não conferida rodando; cabeçalho da loja não fixo (não foi pedido).
- **Próximo passo:** o dono publica no Lovable e pede "publiquei, confere se subiu".

## 2026-11-12 — Computador HOME — checkout (forma de pagamento) e relatórios do Discord
- **Pedido do dono:** (1) corrigir a forma de pagamento que volta para Pix no checkout; (2) mensagens do Discord das 13h e 18h em blocos e parágrafos; (3) commit e push.
- **Feito:** checkout mantém Pix ou cartão (commit `3cce2c7`, push feito em `main`); `supabase/functions/relatorio-diario/index.ts` reescrito nas duas mensagens; testado com serviços simulados (13h e 18h geram o texto; GA4 fora do ar não quebra); docs atualizados (`PENDENCIAS.md`, `DECISOES.md`, este diário).
- **Não feito:** loja não publicada no Lovable; conteúdo da mensagem no Discord não conferido pelo Claude (sem acesso ao canal do webhook). Função publicada no Supabase como versão 9, verificada em 16/11.
- **Próximo passo:** dono publica a loja no Lovable e confere a mensagem das 13h no Discord.

## 2026-11-21 — Computador HOME — precificação (margem p/ promo, imposto por cima) e taxas da Asaas no checkout
- **Pedido do dono:** (1) coluna "Margem p/ promo" na precificação, padrão 0; (2) imposto somado por cima do valor de venda, arredondado em centavos; (3) desconto no anúncio em 0% até o Google entender; (4) checkout: a loja recebe o valor do anúncio, o cliente paga a taxa da Asaas (cartão e Pix), com a loja subsidiando os 4% do Pix; taxas lidas pela API; (5) commit e push.
- **Feito:** coluna `margem_promo_pct` criada no banco (aditiva, padrão 0); tela de precificação com o novo cálculo (commits `364f7bb` e `0a81b91`); função somente leitura `asaas-fees` publicada e conferida contra a tela da conta; `_shared/asaas-fees.ts` e checkout (`cf37825`) prontos, com `tsc` ok no front; docs atualizados (`DECISOES.md`, `PENDENCIAS.md`, `db-changes-applied-by-claude.md`).
- **Não feito:** `checkout-create` não publicado na Supabase (espera o front ir ao ar no Lovable, para o total do Pix bater); nenhum pagamento de teste feito (geraria cobrança); preços da loja mudam quando alguém abrir a precificação depois da publicação (66 produtos descem, média R$ 0,37, medido antes).
- **Divergência:** a API informa validade da promoção até 08/01/2027; a tela da conta mostra 14/12/2026. O código segue a API.
- **Próximo passo:** dono publica o front no Lovable e avisa; depois publico `checkout-create` e confiro um Pix e um cartão de teste (valor exato do anúncio).

## 2026-11-21 (fim do dia) — Computador HOME — checkout publicado e docs
- **Feito:** front publicado no Lovable (conferido ao vivo: checkout carrega `asaas-fees`); função `checkout-create` publicada na Supabase pelo Supabase CLI (login neste computador, 18:14); `asaas-fees` publicada e conferida (cartão 1x 1,99%, 2–6x 2,49%, 7–12x 2,99%, taxa fixa R$ 0,49; Pix R$ 0,99; promoção informada até 08/01/2027).
- **Commits no GitHub:** `0a81b91`, `cf37825`, `f0243c3`, `beff716` (pendências), `1b0cbab` (pendências do checkout).
- **Não enviado de propósito:** `src/routes/loja.tsx` (alteração local de outra sessão, nos botões de categoria) e a nota correspondente em `docs/DECISOES.md`; `supabase/.temp/` (criada pelo CLI, não deve ir ao GitHub).
- **Não feito:** pedido de teste (Pix e cartão) para conferir o valor cobrado. Gera cobrança real; só com ok do dono.
- **Próximo passo:** o dono decide sobre o pedido de teste; conferir a data da promoção (14/12 na tela, 08/01/2027 na API).

## 2026-11-24 — Computador HOME — Configuração do checkout (página própria)
- **Pedido do dono:** a seção "Configuração" deve conter só a escolha do checkout; nome da loja e envio/frete ficam em outras telas.
- **Feito:** nova tela `/admin/configuracao` (src/routes/admin/configuracao.tsx) só com as duas opções exclusivas (transparente | Asaas) e botão Salvar; removida a seção de checkout de `/admin/configuracoes` (Dados da loja e Envio/Frete voltam a ser só o que eram); item "Configuração" no menu; `routeTree.gen.ts` regenerado pelo build; `tsc` sem erros.
- **Não feito:** publicar a tela no Lovable; publicar a função `checkout-create` na Supabase (a opção da Asaas só funciona depois disso); compra de teste (depende do dono).
- **Próximo passo:** dono publica o site e publica a função; depois testamos com uma compra de teste, com ok do dono.

## 2026-11-24 — Computador HOME — Configurações separadas por endereço
- **Pedido do dono:** cada item do menu com o seu endereço e só o seu conteúdo: `/admin/configuracoes/dado-loja`, `/admin/configuracoes/configuracao`, `/admin/configuracoes/envio-frete`, `/admin/configuracoes/conexoes`.
- **Feito:** formulário de Dados da loja e Envio/Frete em `src/components/admin/configuracoes-form.tsx` (uma seção por tela); telas novas em `src/routes/admin/configuracoes/`; Configuração e Conexões movidas para a pasta; menu e link da home atualizados; `/admin/configuracoes` e `/admin/conexoes` antigos foram removidos. Build e `tsc` sem erros.
- **Ponto a confirmar:** o Meta Pixel ficou em "Dados da loja". Se o dono preferir em "Conexões", é mover.
- **Não feito:** publicar no Lovable.

## 2026-11-24 (fim) — Computador HOME — mensagem de orientação no checkout da Asaas
- **Pedido do dono:** cliente de primeira compra precisa entender o que vai acontecer ao pagar com cartão, sem desconfiança.
- **Feito:** a janela "Processando pagamento" passa a explicar, no modo Asaas e no cartão: que vai para a página segura da Asaas, que o cartão não passa pela loja, que a confirmação chega por e-mail, e o WhatsApp para dúvidas. Pix e modo transparente seguem com a mensagem atual.
- **Não feito:** publicar no Lovable; publicar a função `checkout-create` na Supabase (sem ela, o modo Asaas dá erro ao finalizar).

## 2026-11-24 (noite) — Computador HOME — recusa do cartão não cancela mais o pedido
- **Caso:** pedido de teste 10a9ccb1 (R$ 47,10, cartão 1x na página da Asaas). A 1ª tentativa foi recusada e o pedido foi cancelado; a 2ª foi aprovada, mas o pedido ficou cancelado porque a regra só aceitava pendente → pago.
- **Decisão do dono:** uma recusa não encerra o pedido; o cliente pode tentar outro cartão na mesma cobrança. Quando a cobrança for paga, o pedido passa a pago.
- **Feito:** `asaas-webhook` — recusas do cartão (PAYMENT_CREDIT_CARD_CAPTURE_REFUSED e PAYMENT_REPROVED_BY_RISK_ANALYSIS) deixam o pedido pendente; só PAYMENT_DELETED cancela. Pedido 10a9ccb1 atualizado para pago (dados).
- **Não feito:** publicar a função `asaas-webhook` na Supabase; enviar a confirmação de pagamento ao cliente do pedido 10a9ccb1 (o e-mail não saiu); decidir se o pedido de teste (R$ 47,10) fica como venda ou é estornado.

## 2026-11-24 (noite, sessão) — Computador HOME — cartão recusado: nova tentativa e e-mail de recusa
- **Pedido do dono:** "sim, pode implementar essas três mudanças" (guardar a fatura, botão na página do pedido, e-mail de recusa uma vez com "Tente novamente pagar seu pedido").
- **Feito:** migração do banco (coluna `invoice_url`, marca `refused_email_sent_at`, template `order_refused`); `checkout-create` grava a fatura; `asaas-webhook` envia o e-mail de recusa uma vez quando o pedido está pendente; `get-order-status` devolve a fatura; página do pedido mostra "Tente novamente pagar seu pedido" e atualiza sozinha enquanto espera; tipos atualizados. TypeScript sem erros.
- **Não feito / depende do dono:** publicar `checkout-create`, `asaas-webhook` e `get-order-status` na Supabase (CLI); publicar o site no Lovable; testar com cartão recusado de verdade (só com o "ok" dele); decidir se manda a confirmação de pagamento do pedido 10a9ccb1.

## 2026-11-24 (publicação) — Computador HOME — cartão recusado publicado e conferido
- **Feito pelo dono:** deploy das três funções na Supabase (checkout-create, asaas-webhook, get-order-status) e publicação do site no Lovable.
- **Conferido pelo Claude:** lista de funções na Supabase (asaas-webhook v102 com `notifyCardRefused`; checkout-create v104; get-order-status v89, atualizadas depois do commit 7b4d3ad); o bundle da página `/pedido/<id>` no ar contém "Tente novamente pagar seu pedido".
- **Não feito:** teste com cartão recusado real (só com o "ok" do dono); confirmação de pagamento do pedido 10a9ccb1 segue sem decisão.

## 2026-11-24 (noite) — Computador HOME — confirmação de pagamento em toda virada para pago
- **Pedido do dono:** mandar a confirmação ao cliente sempre que o pedido virar pago, com ou sem tentativas recusadas.
- **Feito:** `asaas-webhook` aceita pendente ou cancelado → pago e envia a confirmação (detalhes em `docs/DECISOES.md`, 24/11).
- **Não feito:** publicar `asaas-webhook` na Supabase; e-mail do pedido 10a9ccb1 ainda não enviado.

## 2026-11-25 — Computador HOME — teste do e-mail de confirmação (pedido 10a9ccb1)
- **Pedido do dono:** voltar o pedido de teste para pendente e depois para pago, para o cliente receber o e-mail "Pagamento confirmado".
- **Feito:** pedido voltado para pendente (dados, `payment_status` PENDING) e aviso simulado de PAYMENT_CONFIRMED enviado ao `asaas-webhook` pelo banco (pg_net). Resposta 200; pedido voltou a pago (CONFIRMED); e-mail `payment_confirmed` registrado em `email_send_log` às 02:14 UTC (25/11).
- **Observação:** o e-mail "Não conseguimos concluir o pedido #10a9ccb1" (23:28, 24/11) saiu com a regra antiga de recusa; o dono já sabe.

## 2026-11-25 — Computador HOME — e-mail de confirmação confirmado pelo dono
- **Feito:** o dono confirmou que o e-mail "Pagamento confirmado" do pedido 10a9ccb1 chegou. Registro atualizado em `docs/PENDENCIAS.md`.
- **Não feito:** teste com cartão recusado de verdade (só com o "ok" do dono).

## 2026-12-01 — Computador HOME — alerta da Asaas e teste do Pix
- **Pedido do dono:** conferir o e-mail de alerta "Chave de API da Asaas" (falha por "Signal timed out") e corrigir o link para `/admin/configuracoes/conexoes`.
- **Feito:** link corrigido em `supabase/functions/_shared/payment-alert.ts`. Asaas conferida: a API respondeu 401 em 0,1 a 0,4 s (alcançável); a checagem das 06:00 UTC deu OK e só a das 12:00 UTC falhou por timeout de 15 s (instabilidade pontual).
- **Teste do dono:** Pix no checkout gerou o QR code corretamente, com total de R$ 37,24.
- **Não feito:** publicar a função `payment-health-check` no Supabase (aguarda o "ok" do dono).
- **Atualização (mesmo dia):** o dono autorizou a publicação; `payment-health-check` publicada no Supabase (versão 39, verify_jwt false, como antes). Conferido no servidor que o código publicado traz o link `/admin/configuracoes/conexoes`.

## 07/12/2026 — avaliação do cliente após a entrega (item 7)
- **Feito:** página `/avaliar/<pedido>` (nota de 1 a 5 estrelas por produto e comentário opcional); avaliações novas entram sem aprovação e a vitrine mostra só as aprovadas; migration `20261207010000_product_reviews_from_orders` (já aplicada no banco); funções `review-order` e `send-review-requests` publicadas no Supabase.
- **Aprovado pelo dono:** texto do e-mail `review_request` ("Como foi sua compra, {nome}? Conte para a gente").
- **Não feito / pendente:** nenhum e-mail enviado; `send-review-requests` não agendada (ok do dono para ativar o envio automático); decidir sobre o e-mail de NPS (+1 dia após a entrega), que pode chegar junto; `/avaliar` não testada no navegador; tela de aprovação de avaliações ainda não existe (hoje por SQL).
- **Commit:** `51e79a3` no main (publicado no GitHub).

## 08/12 a 09/12/2026 — ajustes da loja (checkout, produto, Home, admin)
- **Feito e publicado (main):** `2c0c3b9` (singular no resumo do checkout); `bc70242` (totais dentro do Resumo, Finalizar dentro de Pagamento); `521d97b` (banner da Home vem do cadastro e some em zero; uma variação marcada por vez); `456937e` (sai a caixa Forma de pagamento do produto); `6b816a0` (Meta Pixel ID vai para Conexões de API); `6f75d4a` e `b85c22d` ("Ver meu carrinho" destacado e logo abaixo de "Adicionar ao carrinho"); `e4c7dbe` (registro da auditoria).
- **Conferido ao vivo:** checkout (resumo e pagamento), produto (sem -4%, avaliações, variação única, botão do carrinho), Home (banner oculto em zero).
- **Não conferido:** tela de Conexões de API (login do admin); pixel carregando (depende de consentimento); celular real.
- **Pendente:** ok do dono para fechar a permissão de gravação do Meta Pixel ID no banco; link "Garanta o desconto do mês" na Home; restrição de leitura de avaliações escondidas.
- **Registrado no diário:** `docs/DECISOES.md` (cada decisão com data) e `docs/PENDENCIAS.md` (resumo do dia).

## 10/12/2026 — Opções de quantidade (admin, página do produto, listagem, carrinho)
- **Feito (main):** migração `product_quantity_options` (aplicada), admin com ativar/desativar por produto e por opção (`9592759`), regras e testes (`src/lib/quantity-options.ts` + `.test.ts`, 14 testes), seletor na página do produto, selo no card, linhas do carrinho com selos e lembrete do cupom.
- **Testado:** 14 testes de regra; build; lint sem erros; rota temporária de teste (apagada) para as faixas abaixo de R$ 150, entre R$ 150 e R$ 250, acima de R$ 250, 50+ unidades e estoque insuficiente, em desktop e celular; carrinho com 20 un. (acima de R$ 250) e 2 un. em desktop e celular, com dados reais de produtos publicados (carrinho só no navegador local).
- **Não testado:** opção real em produto publicado (não há nenhuma cadastrada; criar agora deixaria visível na loja ao vivo).
- **Pendente:** dono decidir o padrão de quantidade por produto; publicar; ligar produtos pelo admin.

## 10/12/2026 — Variações, kit e pedidos (noite)
- **Feito (main):** `377ab95` opções de quantidade (produto, listagem, carrinho); `1a0dfba` ordem das variações por preço e selo "Frete grátis" nas variações; `9fdc1d6` auditoria (publicado e conferido); `6714279` kit com estoque derivado da base e débito de N por venda; `6152e28` kit com preço por unidade, sem SKU, pedido mostra unidades vendidas.
- **Banco:** migrações `product_quantity_options` (aplicada) e `variacao_com_kit` (aplicada); teste da lógica do kit em transação revertida.
- **Pendente:** dono publicar no Lovable; conferir o kit ao vivo; decisões em `docs/PENDENCIAS.md`.

## 10/12/2026 — Kit: preço acompanha a base (fim da noite)
- **Feito (main):** `c00eded` kit com preço e custo × N, acompanhando a sincronização de SKUs; diálogo sem campo de preço.
- **Banco:** migração `kit_preco_segue_base` aplicada; teste em transação revertida (base 100 → kit 1500; base 101 → kit 1515).
- **Documentos:** decisão em `docs/DECISOES.md`; banco em `docs/db-changes-applied-by-claude.md`; pendências em `docs/PENDENCIAS.md`.

## 10/12/2026 — Kit fixo na base e remoção de Opções de quantidade (admin)
- **Feito (main):** kits excluídos da Precificação; caixa "Opções de quantidade" removida do admin (componente apagado); docs atualizados. Lint sem erros, build ok.
- **Pendente:** publicação no Lovable pelo dono; conferir o admin da Precificação e o formulário do produto ao vivo (exige login).

## 10/12/2026 — Desconto por kit (madrugada)
- **Feito:** desconto (%) por kit no diálogo; preço = base × unidades − desconto; migrações `kit_desconto` e `kit_desconto_recalc` aplicadas; testes da função de preço e do banco ok.
- **Pendente:** publicação no Lovable pelo dono e conferência ao vivo.

## 10/12/2026 — Categorias abaixo do menu
- **Feito:** "CATEGORIAS" saiu do menu do cabeçalho; faixa de categorias abaixo do menu (desktop e celular conferidos no servidor local); lint e build ok.
- **Pendente:** publicação no Lovable pelo dono e conferência ao vivo.

## 11/12/2026 — Pedido 9638 (verificação e correções)
- **Feito:** banner do cupom alinhado ao resumo; "tempo limitado" removido (sem prazo); barreira de preço zero escrita em checkout-create (ainda não publicada); auditoria ao vivo da Collore e do CEP.
- **Pendente:** OK do dono para publicar checkout-create; confirmação do CEP em janela anônima; publicação no Lovable do banner.

## 10/12/2026 12:02 — checkout-create v115 publicada
- **Resultado:** controles antes e depois iguais; nenhuma variação vendável bloqueada; sem pedido real.

## 11/12/2026 — Busca por variação
- **Feito:** busca indexa variações, SKU, slug e palavras-chave; Enter e lupa filtram a grade; busca no celular dentro do menu; testes (12/12); varredura 79→0; build e lint (sem erros novos).
- **Pendente:** publicação no Lovable pelo dono; cadastrar sinônimos (campo seo_keywords está vazio em todos os produtos).

## 11/12/2026 — Kit por variação secundária
- **Feito:** botão "+ Variação com kit" em cada secundária salva; diálogo abre com a base escolhida; aviso antes de apagar secundária com kits. Build ok; lint do formulário sem erro novo (28 contra 29 do original).
- **Pendente:** teste no admin pelo dono (o admin exige login, não foi testado ao vivo aqui).

## 11/12/2026 — Divergência de preço e precisão da busca (9638)
- **Feito:** preço único (cheapestBuyable) na grade, sugestões e relacionados; busca exata antes de parecida; linha e SKU indicados; 16/16 testes; varredura sem divergência no catálogo publicado; evidência ao vivo (sugestão, grade e página iguais: Banhão R$ 34,97; mobile com "Linha: Toalha Collore").
- **Não confirmado:** título "Toalha Banhão 500g/m² – 86x150cm Algodão Egípcio" a R$ 89,90 não existe no banco, no repositório, no histórico do git nem no site publicado. A origem precisa ser informada pelo dono.

## 11/12/2026 — Foto da variação na busca
- **Feito:** foto e preço da variação que casou nas sugestões e na grade; reserva na foto principal; página abre com a variação marcada (?variante=); branco/branca equivalentes. 20/20 testes; build ok; lint sem erro novo. Ao vivo (desktop e celular): branc/branco com fotos brancas e preço da variação; Floral Branca abre marcada a R$ 30,56; Banhão Branca marcada a R$ 34,97; salmao e Collore conferidos no celular.
- **Limite:** termos que casam por palavra-chave (ex.: "Mesa Bandeja" com "branc") não têm variação para indicar; ficam com a foto principal.

## 12/12/2026 — Correções finais da loja (pedido 9638)
- **Feito:** fonte única dos dados da loja, "a partir de" no lugar de "acima de", selo do cupom igual ao checkout (>=), calculadora de frete com valor, botão final com total, foto da variação no carrinho. Build ok; testes de quantidade 14/14; lint sem erro novo nos arquivos de texto. Ao vivo (servidor local, banco de produção em leitura): cabeçalho "a partir de R$ 150,00", contato e rodapé com os dados oficiais.
- **Pendente:** Home, endereço completo, teste de reflexo, Collore, Paris, Short Branco. Ver docs/PENDENCIAS.md.

## 12/12/2026 — Endereço completo, Home com dados da configuração (pedido 9638, decisões do dono)
- **Feito:** endereço completo em Dados da loja (migração aplicada e registrada); textos legais com razão social, CNPJ e sede lidos da configuração; Home e atacado com dados oficiais no HTML e atualização após a primeira tela; "Desconto do mês" removido; "a partir de" no frete da Home.
- **Ao vivo (servidor local, banco em leitura):** calculadora do produto "Frete: R$ 34,73 · chega em até 5 dias úteis"; botão do checkout "Finalizar pedido · R$ 69,70" igual ao total; sobre, rodapé e contato com endereço completo e @alna.sale. Home e atacado servidas localmente: frete "a partir de R$ 150,00", sem "acima de".
- **Pendente:** teste de reflexo (horário de pouco movimento), foto do Short Branco (a atual é colagem de quatro cores), Toalha Paris (descrição promete cores, mas há uma só variação), Collore (medida), e-mail de marketing com CNPJ e cidade escritos à mão.

## 10/12/2026 — Pedido 9638 (parte do site): cupom automático, pixel com consentimento, alna.cc, foto da variação
- **Feito:** cupom 5% automático a partir de R$ 250 (carrinho, checkout, textos); Home com opção de marketing e Meta Pixel 1097091249886096 só após aceite; foto principal troca com a variação; sweep de alna.cc sem referência pública; build ok, tsc sem erro novo (25 pré-existentes em kit-variant-dialog e quantity-options.test).
- **Não feito nesta rodada:** checkout com total desde a abertura; CEP limpo (evidência em janela anônima); Home como porta de entrada; Collore no admin (título, descrição, galeria "CORES SORTIDAS"); rascunho Google Ads (Jurídico); testes ao vivo do cupom e do pixel.
- **Fora do repositório:** Google Ads não foi tocado; nenhuma contestação enviada.

## 10/12/2026 — Auditoria ao vivo (7 pontos): checkout, validação, textos, cookies
- **Feito:** checkout reaproveita frete e taxa do carrinho (`src/lib/checkout/quote-cache.ts`); validação de campos e botão desabilitado (`src/lib/checkout/validation.ts`); CEP apagado limpa endereço; textos "use o cupom" e "Oferta especial" removidos dos dois domínios.
- **Verificado ao vivo (localhost e alna.sale):** total no checkout após recarregar (R$ 57,81 = produto + frete R$ 46,18, sem "—"); cupom automático com 22 unidades (5% de R$ 12,79); banner de cookies e pixel após aceite; CEP vazio em sessão limpa.
- **Não feito:** Home como porta de entrada (busca, grade real de produtos, blocos de atacado e confiança); teste de rejeitar cookies; teste de remoção de item e volta ao carrinho com captura de tela; teste com todos os campos vazios em mobile.

## 10/12/2026 — Home como porta de entrada (auditoria, 8 itens)
- **Feito:** topo com busca, faixa de condições, hero curto, vitrine de 8 produtos reais (lidos do banco no navegador), bloco de atacado com as condições verdadeiras, bloco de confiança com dados da configuração; atacado da loja com frete e 5% separados; mobile com busca em linha própria.
- **Verificado localmente:** vitrine com preços do catálogo, busca por produto, cor (azul, verde) e SKU levando à variação, sem rolagem horizontal em 375 px, desktop com a vitrine. Build ok; tsc sem erro novo; testes de quantidade 14/14.
- **Não verificado ainda:** no alna.sale (aguarda o deploy do Cloudflare); clique na sugestão levando a variação na página do produto ao vivo; medida de performance no domínio publicado.
- **Achados para o dono:** regra de 35 unidades não existe como regra geral; "sem juros" sem confirmação; "Desconto da loja" é desconto de Pix por preço de lista (ver DECISOES).
- **Ao vivo (alna.sale, após o deploy):** vitrine com 8 produtos e preços do catálogo; busca "azul" leva à variação; preço da Colore Azul igual na home e na página do produto (R$ 34,97, variação já marcada); sem rolagem horizontal. Desempenho: 1ª visita com cache frio 497 ms até DOMContentLoaded (antes, numa medição: 328 ms); recarga 113 ms. Uma medição de cada tipo; faltam mais execuções para média confiável.
- **10/12 (noite) — preço único Pix/cartão:** total igual em todas as formas no código; "Desconto da loja" removido; "sem juros" trocado por "até 12x no cartão"; busca da home não mostra mais preço da variação pai (causa da Collore R$ 34,76); alt da tábua corrigido no banco. Pendente: publicar Lovable e a função juntas; corrigir `installmentValue` para `totalValue`. Testes: localhost (Pix e 12x mostram R$ 74,19; 12x é 12 × R$ 6,18 = R$ 74,16). Build ok; tsc sem erro novo; lint com erros de prettier já existentes.
- **10/12 (rodada 3):** parcelas com soma exata (split + totalValue no Asaas, função não publicada); CEP de visitante novo limpo (rascunho só na sessão); "Desconto"/"sem juros"/frase duplicada corrigidos; transições de carrinho, categoria e checkout; vitrine com prioridade do dono (título "Produtos em destaque"). Testes localhost: parcelas 74,19 e 265,77 com soma exata; CEP preenche e limpa; contador do carrinho aparece depois de carregar. Build ok; tsc sem erro novo; lint 0 erro nos arquivos tocados.

## 10/12/2026 (rodada 4) — três ajustes e relatório da função
- **Feito:** frete da página do produto sem contradição (`src/routes/produto/$slug.tsx`); recálculo ao trocar quantidade ou variação; alt de 11 fotos da Collore (banco); removidos do atacado e do sitemap os 3 links para toalhas excluídas pelo dono.
- **Verificado (local, dados reais):** carrinho vazio com R$ 34,97 → "Frete: R$ 46,48" e "Faltam R$ 115,03" (igual ao banner); 1 a 5 unidades com o recálculo (R$ 46,48 → 55,07 → 57,73 → 58,17 → "passa a ser grátis"); carrinho com 5 unidades (R$ 174,85) → "Frete grátis: seu carrinho já passou" + "Você garantiu frete grátis!"; CEP apagado limpa o resultado e o rascunho; CEP redigitado restaura. Celular: mesmo resultado, sem rolagem horizontal. Alt novos aparecem na página.
- **Função `checkout-create`:** a versão 117 no Supabase tem o mesmo conteúdo do repositório (cd7377c), comparado byte a byte. Pedidos desde 01/12: 2, ambos pendentes; o de cartão 1x (10/12 15:42, R$ 170,96) bate com o exibido. Nenhum pedido parcelado ainda.
- **Build:** ok; lint sem erro nos arquivos alterados; tsc sem erro novo (25 erros antigos em kit-variant-dialog e quantity-options.test).
- **Não feito:** teste de frete abaixo do limite no celular; publicação no Lovable (dono).

## 10/12/2026 (fim do dia) — fechamento: frete, toalhas, função, Google Ads (revisão)
- **Commits no main:** `871c5a4` (frete da página do produto; alt da Collore; links de toalhas excluídas), `4f7562c` (sitemap restaurado com só as 3 remoções), `03b3eca` (rascunho da 6ª revisado, não enviado).
- **Função checkout-create:** v117 em produção = código do cd7377c (comparado byte a byte). Pedidos desde 01/12: 2, ambos pendentes; nenhum parcelado.
- **Google Ads:** o dono pediu a revisão do rascunho da 6ª. Fatos novos verificados hoje: alna.cc sem resolução DNS; /atacado 200 para navegador e AdsBot; "sem juros" removido do site; formulários do /atacado são só busca. Nada enviado.
- **Registro:** os docs desta sessão foram atualizados (DECISOES, PENDENCIAS, SESSOES, db-changes, STATUS do Google Ads e o rascunho da 6ª).

## 11/12/2026 — Meta Pixel: auditoria e correção da medição
- **Auditoria:** já havia 2 carregadores com o mesmo ID (React e home estática, ambos com consentimento). Faltavam ViewContent, AddToCart e InitiateCheckout no código; PageView não era enviado nas trocas de página; não havia guarda de domínio; Purchase sem chave de deduplicação por pedido.
- **Alterações:** `meta-rules.ts` (novo), `meta-events.ts`, `meta-pixel.ts`, `__root.tsx` (PageView por rota), página do produto (ViewContent e AddToCart com SKU), `cart-context.tsx` (campo sku no item), `checkout.tsx` (InitiateCheckout com SKU e guarda dos itens do pedido).
- **Testes:** 6 unitários (node --test) passam; `tsc` sem erro novo (25 erros que já existiam); build (`vite build`) passa. Navegador: ViewContent, AddToCart, InitiateCheckout e PageView conferidos na fila do fbq; consentimento recusado verificado.
- **Não feito:** nenhuma publicação. Nenhum pedido de teste foi feito.


## 14/12/2026 — Lote 2 da alna.sale (código, sem publicar)
- **Feito:** correção da Mesa Bandeja (seleção de variação ao trocar de produto); parcelas com total ao lado; checkout em duas colunas (total na primeira tela); kits com preço por unidade e economia; selos de frete e 5% por opção; "a partir de" onde há divergência; WhatsApp discreto (faixa verde do rodapé removida, cotação pelo WhatsApp removida).
- **Verificado:** navegação Bandeja → Mesa no desenvolvimento (MESA marcada, R$ 21,73); checkout 1366x768 com total e botão na primeira tela; testes (44) e build.
- **Não verificado:** cenários de R$ 150 e R$ 250 com CEP (frete e 5% dependem de CEP e carrinho); 1920x1080; visual em produção (não publicado).

## 2026-12-14 — Computador HOME — página de orçamento /orcamento
- **Feito:** página /orcamento (formulário com categorias do banco, popup de confirmação, sucesso/erro), tabela `orcamentos` (RLS: só admin lê), função `submit-quote` publicada, link "Orçamento" no cabeçalho, na Home e no atacado, Admin > Orçamentos, redirecionamento alna.sale/orcamento. Testes de validação, build e navegador (desktop e 375 px).
- **Em andamento:** prova de recebimento real do e-mail em contato@alna.sale (aguarda autorização do dono para um pedido de teste); publicação no Lovable (aguarda autorização).
- **Próximo passo:** o dono autorizar o pedido de teste e a publicação; depois registrar o resultado em `docs/PENDENCIAS.md`.
- **Commits:** ver `git log --grep=orçamento`.
- **Atualização 14/12 13:30:** o dono confirmou o recebimento do e-mail de teste em contato@alna.sale. Recebimento real provado; pedido de teste ainda arquivado no banco.

## 07/12/2026 — Fluxo de avaliação do cliente após a entrega
- **Feito:** página /avaliar, aprovação de avaliações pelo admin, e-mail review_request aprovado pelo dono, funções review-order e send-review-requests publicadas.
- **Não agendado:** send-review-requests não tem agendamento automático; nenhum e-mail foi enviado.
- **Commit:** 51e79a3 (main).

## 16/12/2026 — Kit: desconto, unidades e nome; nome da variação em destaque
- **Feito:** edição do kit no admin (lápis: desconto, unidades e nome); migração que recalcula estoque, custo, frete e peso ao mudar as unidades; bloqueio de mudança de unidades com pedido pendente; nome da variação em negrito e em uma linha na página do produto.
- **Commits:** 618b38c (desconto), 9d72660 (unidades), bffa8f8 e 09b45af (nome da variação).
- **Verificado:** desconto publicado (prints do dono); migração testada em transação desfeita. Nome da variação em desenvolvimento.
- **Não verificado:** publicação no Lovable do nome da variação (store.alna.sale ainda com layout antigo às 12:45); edição de unidades no admin logado.
- **Pendente:** dono publica no Lovable; carrinho e pedidos antigos com kit editado; renomear kit quando mudam as unidades.

## 16/12/2026 — Precificação unidade e kit (sessão)
- **Unidade:** colunas "Média em cupom" e "Custo do frete" removidas (7a8a3a3); seleção de frete por SKU lembrada neste navegador (3661d5d); "Aplicar a todos" no frete; salvar sem recarregar a tela (95558db).
- **Kit:** aba virou planilha (criar kit, SKU, unidades, frete por estado, desconto, valor final) (ef8540d); "Aplicar a todos" no frete (d73cfac); links próprios `/unid` e `/kit` (0a46ef2); estado da linha "Criar kit" lembrado (896d6fe).
- **Banco:** preço do kit inclui frete do estado; nome automático; um kit por SKU e quantidade; função diária de frete publicada e agendada às 06:15 (ver `db-changes-applied-by-claude.md`).
- **Não verificado ao vivo:** tudo acima depende de publicação no Lovable e de login do admin.

## 16/12/2026 (23:03) — Precificação, catálogo e estoque (fechamento)
- **Precificação unidade:** colunas de cupom e frete removidas (7a8a3a3); memória do frete por SKU (3661d5d); "Aplicar a todos" (49982e5); salvar sem a tela sumir (95558db); lupa e ordem alfabética (2be2ac4). Publicado e confirmado ao vivo na tela da unidade (print do dono).
- **Precificação kit:** planilha (ef8540d); "Aplicar a todos" do frete (d73cfac); links /unid e /kit (0a46ef2); memória do estado de "Criar kit" (896d6fe); lixeira com confirmação (9cf0175).
- **Catálogo:** "+ Variação com kit" removido (290e1e1); kit só se cria na precificação kit.
- **Estoque:** ordem por estoque, menor no topo (895d414); SKUs e kits em caixas separadas (f938337).
- **Banco:** preço do kit com frete, nome automático, frete diário às 06:15 (ver db-changes-applied-by-claude.md).
- **Pendente:** publicar no Lovable e conferir ao vivo (ver PENDENCIAS.md).

## 16/12/2026 (23:10) — Estoque em caixas, auditoria e aviso do frete
- **Estoque:** ordenado por estoque (menor no topo) e em duas caixas, SKUs em cima e kits embaixo (895d414, f938337).
- **Auditoria ao vivo (dc356d9):** precificação publicada; estoque com caixas ainda não (provável publicação anterior).
- **Aviso do frete dos kits:** range em Configurações > Envio / Frete (padrão 10%), aviso no Discord (ed9a4d4). Pendente: o dono criar o webhook e colar em conexoes.

## 16/12/2026 (23:50) — fechamento: Discord conectado e documentação
- **Aviso do frete:** range padrão 10% em Envio / Frete; webhook do Discord colado em Conexões; teste enviado (HTTP 204) e recebido no canal (commits ed9a4d4, 4e12c3e, 265913c).
- **Decisão confirmada:** frete por estado da unidade não entra no preço e fica só neste navegador; kit grava estado e frete no banco.
- **Pendente:** publicar o estoque em caixas no Lovable e conferir; aviso real aguardando alguma variação de frete de kit.

## 16/12/2026 (00:05) — Kit: regra de preço (margem, imposto, cartão)
- **Regra final:** margem só sobre o produto; frete do estado e cartão fora da margem; imposto dividido como na unidade (commits ee1cce7 e a correção desta sessão).
- **Exemplo confirmado pelo dono:** BANJ_MAD_1, 10 un., frete RS R$ 98,29 → R$ 223,63.
- **Pendente:** publicar no Lovable e conferir a aba kit.

## 21/12/2026 (16:05) — Kit: fechamento da regra de preço
- **Regra final:** margem só sobre o produto; frete do estado e cartão fora da margem; imposto dividido como na unidade. Publicado (4eb3a12) e conferido no código ao vivo.
- **BANJ_MAD_1 (10 un., RS):** R$ 223,63. O dono informou que ficou corrigido. Houve uma consulta com R$ 233,55 (regra antiga), causa não confirmada.
- **Pendente:** nenhum do lado do código. Acompanhar o anúncio, se o valor antigo voltar a aparecer na loja.

## 21/12/2026 (16:20) — Kits: R$/un só quando for vantagem (regra do dono)
- **Código:** regra única em `variant-kits.ts`, aplicada na página do produto, na grade da loja (selo só com kit mais barato), na busca e na home estática. Testes passam (8/8 em variant-kits).
- **Casos reais do banco:** Tábua 21x35 kit 11 → frete grátis (sem R$/un). Pilão com Socador kit 25 e Socador de Feijão kit 60 → R$/un com economia.
- **Não publicado:** aguarda autorização do dono para publicar no Lovable. A home só vai ao ar com a migração do DNS.

## 21/12/2026 (20:35) — R$/un dos kits: docs atualizados
- **Autorização:** dono respondeu "sim" para publicar. Publicação no Lovable fica com o dono.
- **Código:** 7683a49 no `main`. Não verificado na loja ao vivo (ainda não publicado).
