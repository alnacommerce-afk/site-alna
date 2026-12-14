# Painel de situação — contestações do Google Ads

**Última atualização:** 10/12/2026 — **5ª CONTESTAÇÃO (ID 6453492924, enviada em 09/12) RECUSADA**, segundo a tela do dono. Texto bruto: `ENTRADAS/2026-12-10-recusa-5a-contestacao.md`. "Ver no site" do Grupo de recursos 1 = `https://store.alna.sale/atacado`. A tela "Conferir problemas" ainda mostra a verificação de 08/10 03:27 (landing page). Achados de 10/12: **alna.cc sem registro DNS** na zona da Hostnet (urgente, ação na Hostnet); `/atacado` responde 200 para AdsBot, AdsBot-Mobile e Googlebot em 0,1–0,4 s, com oferta, condições e CNPJ já no HTML inicial; sitemap 40/40 com 200. Nenhuma contestação nova enviada. (Antes, 09/12: 5ª CONTESTAÇÃO ENVIADA em 09/12/2026; ver `ENVIADA-5a-contestacao-2026-12-09.md`.) **O dono NÃO enviou documento de identidade**: o formulário não tem anexo, e a verificação é pelo link do e-mail de 27/11. Se o item 3 do Campo 1 foi colado, está errado e precisa de correção. Antes: 4ª (6453360872) RECUSADA em 28/11: "phishing: Não concluído"; "Saldo não pago: Concluído". Antes: enviada em 26/11 e em análise (print do dono, 27/11). Histórico anterior: 3ª (6452570506) RECUSADA em 13/10 (~13:53, Brasília); confirmado pelo dono em 14/10.

## Estado vigente (14/12/2026) — decisão do dono sobre o destino da campanha
- **5ª contestação (ID 6453492924) RECUSADA em 10/12/2026.** Nenhuma contestação em análise no painel; nenhuma enviada depois de 09/12.
- **URL final da campanha e "Ver no site" do Grupo de recursos 1: `https://store.alna.sale/atacado`. Intocável até a conta voltar** (ou decisão expressa de abandonar o Google Ads). Não redirecionar `/atacado` nem `store.alna.sale/orcamento` para outro domínio: redirecionamento entre domínios na URL final é reprovado pelo Google ("destination mismatch", regra oficial: https://support.google.com/adspolicy/answer/16428020?hl=en).
- **Nova página:** `https://alna.sale/orcamento`, criada como página própria (não redireciona). Ainda não é destino de nenhuma campanha.
- **Regra para qualquer contestação futura:** não afirmar que o destino é "sem formulário e sem pedido de dados" se o destino passar a ser `/orcamento` (que tem formulário com dados pessoais).
- **Calendário:** o lembrete de 20/10/2026 citado mais abaixo está vencido e não vale mais. Reenvio só com fato novo e decisão do dono.
- **Em aberto:** alna.cc sem registro DNS (ação na Hostnet, pendente desde 10/12).

## Situação atual
- Conta **suspensa** (phishing / "página de destino não está funcionando"), desde 08/10/2026 03:27.
- **1ª contestação** (nº 6452280642, enviada em 08/10/2026): **RECUSADA** em 08/10/2026 11:57. O e-mail do Google diz que pode-se enviar outra com
  **informações novas**. O banner do Ads confirma ("Se você tiver novas informações para apoiar a contestação original, envie uma nova").
- **2ª contestação: ENVIADA em 13/10/2026 por volta das 10:30 (horário de Brasília, aproximado; tela "Contestação enviada — a análise geralmente leva de 1 a 3 dias úteis, mas pode demorar mais").** Texto em `RASCUNHO-2a-contestacao.md` (v3; o dono confirmou o que colou nos 2 campos — **pendente registrar se o parágrafo opcional das outras contas entrou**).
- Não criar outra conta de Google Ads (contas ligadas/novas são suspensas na hora). Não cancelar a conta.

## Atualização 09/12/2026 (noite) — "Conferir problemas" ainda aponta "Landing page not working"
- Print do dono: "1 possível problema com a política": Práticas comerciais inaceitáveis: phishing → **Landing page not working** no **Grupo de recursos 1** da campanha Alna | Utilidades Domésticas ("unreachable or not working properly").
- A URL final da campanha (`store.alna.sale/atacado`) responde 200. **Falta conferir os outros destinos do Grupo de recursos 1 (sitelinks e URLs de recursos).** Hipótese principal: algum aponta para `alna.cc` (sem site). Não confirmada.
- Pendência: dono mandar o endereço de "Ver no site" e print de URL final + Sitelinks do Grupo de recursos 1. Ver `ENTRADAS/2026-12-09-conferir-problemas-politica.md`.

## Atualização 09/12/2026 — o site mudou desde a 4ª (commits 50affcf…6f75d4a) — conferência antes de contestar de novo
- **Verificado ao vivo (09/12):** `store.alna.sale/atacado` 200 (0,1–0,9 s), AdsBot 200 (0,1–0,4 s), 0 `<form>`, 0 campo de senha, CNPJ presente; `alna.sale/` 200 com CNPJ. `/checkout` e `/conta` respondem 200 (o HTML é montado no navegador; formulários não conferidos ao vivo).
- **DECISÃO DO DONO (09/12): manter "sem juros" no checkout** (registrada em `docs/DECISOES.md`). Consequência para a 5ª contestação: o texto **não pode** dizer que "12x sem juros" foi retirado do site; se o checkout for citado, dizer que o total parcelado inclui a taxa do cartão.
- **PONTO DE ATENÇÃO (texto da contestação, agora aceito pelo dono):** o checkout voltou a mostrar **"de R$ X sem juros"** nas parcelas (`src/routes/checkout.tsx`, linhas 665 e 676), e o total parcelado inclui a taxa do cartão (`grossUpForCardFee`, `src/lib/payment-fees.ts`). A 4ª contestação diz que retirou "12x sem juros" por ser impreciso. **Antes de qualquer nova contestação, o dono decide:** trocar o texto (ex.: "em 12x de R$ X (total R$ Y, com taxa do cartão)") ou manter e explicar no texto. Não afirmar "sem juros" enquanto a taxa estiver embutida.
- **Novidades sem impacto direto no Google, mas a registrar:** página `/avaliar/<pedido>` (avaliação pós-entrega, com dados do pedido na URL); aba Avaliações em `/conta`; busca enquanto digita no cabeçalho (site inteiro, já existia no `/atacado`); caixa "Ver meu carrinho" destacada.
- **Velocidade (home):** `home-cloudflare/index.html` agora faz 1 consulta ao banco ao abrir (selo de desconto, oculto até responder; não bloqueia a primeira tela). Medir no PageSpeed antes de declarar a Home 99 de novo.
- **Regra da 5ª:** não enviar sem fato novo; a 4ª foi recusada em 28/11 (e-mail do Google, phishing não concluído). Último envio: 26/11, portanto o intervalo de 7 dias já passou.

## Atualização 28/11/2026 — 4ª contestação NÃO ACEITA (e-mail do Google, print do dono)
- E-mail "Atualização sobre a contestação de suspensão (ID 6453360872)": "infelizmente sua conta (635-244-4697) ainda viola as políticas… Sua conta ainda está suspensa."
- Tabela do e-mail: **Saldo não pago — Concluído**; **Práticas comerciais inaceitáveis: phishing — Não concluído**.
- O que o Google oferece: outra contestação (com informação nova), cancelar a conta (permanente) ou reembolso de saldo pré-pago.
- **Leitura:** o motivo de saldo está fechado; o phishing segue bloqueando a conta. Não atribuir o fechamento do saldo ao R$ 3,00 sem ver a tela.
- Transcrição: `ENTRADAS/2026-11-28-email-resultado-4a-contestacao.md`.
- **Regra agora:** não enviar 5ª contestação sem informação realmente nova; ≥ 7 dias entre envios (ideal: consultor/agência certificada Google). Não criar conta. Não cancelar sem decisão do dono.
- **Ainda falta:** dono localizar onde enviar a identidade/comprovante pedidos em 27/11 (prazo ~27/12); decidir o próximo passo com o Jurídico.

## Atualização 27/11/2026 — 4ª contestação em análise (print do dono)
- Ajuda rápida do Google Ads: "Em 26 de nov. de 2026, você enviou uma contestação de suspensão (**6453360872**) relacionada a: **Saldo pendente** e **Práticas comerciais inaceitáveis: phishing**. Não é possível veicular campanhas, criar contas nem enviar outras contestações durante a revisão. A análise costuma levar de 1 a 3 dias úteis, mas pode demorar mais."
- **Novo:** o motivo "Saldo pendente" aparece junto com o phishing. Não estava nos registros. **Não sabemos se está ligado ao pagamento verificado em 27/11 (R$ 3,00) ou a outro saldo.** Confirmar com o dono em Faturamento/Pagamentos antes de qualquer texto.
- Campanha da 635: URL final `https://store.alna.sale/atacado` (print).
- Transcrição e análise: `ENTRADAS/2026-11-27-tela-em-analise.md`.
- **Ainda não respondido pelo Google:** resultado da 4ª contestação. E o pedido de identidade e comprovante de pagamento (e-mail de 27/11, até ~27/12/2026): dono ainda não localizou o lugar de envio.
- **Regras durante a análise:** não criar conta, não criar campanha, não enviar outra contestação, não mexer no `/atacado` de forma que piore a velocidade.

## Regra "pode abrir"
Pode abrir a 2ª contestação quando **todos os itens BLOQUEANTES** abaixo estiverem **FEITO** e reverificados no dia do envio.
O item R5 (alna.cc) é bloqueante **até o dono decidir**: se a Hostnet não resolver até **12/10/2026**, o dono pode decidir enviar sem ele
(nesse caso remover do texto a linha sobre alna.cc e registrar a decisão aqui).

## Quadro de itens
| # | Item | Bloqueante? | Status | Quem | Evidência / como verificar |
|---|---|---|---|---|---|
| R1 | Identidade da empresa no site (razão social, CNPJ, endereço) no rodapé, `/sobre`, `/contato` e Home | Sim | **FEITO** | Claude | Commits a890b43/605e8d6; `curl https://store.alna.sale/sobre` mostra ALNA COMMERCE LTDA |
| R2 | Pagador do perfil de pagamentos do Google Ads = ALNA COMMERCE LTDA | Sim | **FEITO** (print do dono, 09/10) | Dono | Tela Faturamento > Configurações: "Detalhes do pagador: ALNA COMMERCE LTDA" |
| R3 | Recebimentos da loja (Asaas) no CNPJ da LTDA | Sim | **FEITO** | Dono/Claude | API Asaas 09/10: ALNA COMMERCE LTDA, 57135009000127, LIMITED, APPROVED; Pix de teste pago pelo webhook novo |
| R4 | `alnacommerce.com` sem erro (antes 522) | Sim | **FEITO** | Dono | `curl -I http://alnacommerce.com` → 301 → https → 301 → alna.sale |
| R5 | `alna.cc`: `https://alna.cc` com certificado válido e `http://alna.cc` sem 403, redirecionando para `https://alna.sale/` | Sim (até decisão do dono) | **FEITO (verificado pelo Claude em 13/10/2026 09:15; reverificar no dia do envio)** — `http`/`https://alna.cc` → 301 → `https://www.alna.cc` → 301 → `https://alna.sale/`; cert CN=alna.cc válido até 17/11/2026 | Hostnet / dono cobra | 09/10 ~13:40: `www.alna.cc` OK (301); `http://alna.cc` = 403; `https://alna.cc` = erro de certificado (SEC_E_WRONG_PRINCIPAL, cert `*.f1.k8.com.br`). Dono respondeu o chamado e aguarda. O dono diz que redireciona "corretamente" no navegador, mas `http://alna.cc` dá erro |
| R6 | Conta antiga e duplicada do Merchant Center (5722404568) tratada | Sim | **FEITO** — encerrada pelo dono por volta das 19h de 08/10/2026 (horário aproximado, sem comprovante) | Dono | Perfil do Chrome dessa conta: "sem acesso"; ativa é "Alna" 5856969666 (store.alna.sale) |
| R7 | Outras contas de Google Ads do dono (para responder o formulário com honestidade) | Não bloqueia SE as 4 respostas abaixo forem "não" | **Dono afirma (09/10 noite): para o negócio ALNA só vale a 635-244-4697 (informacoes.asm@gmail.com).** Existem também 172-390-8582 ("Cancelado", aleqs.santos@gmail.com) e 962-967-1605 (asm.express.logistica@gmail.com, status desconhecido). **RESPOSTAS DO DONO (09/10 noite): (1) nunca anunciaram os domínios da ALNA = NÃO; (2) a 962-967-1605 ativa/gastando = NÃO; (3) mesmo cartão/perfil de pagamentos = NÃO SABE; (4) violação/suspensão = NÃO SABE. Faltam (3) e (4): conferir pelo ID da "Conta do Google Payments" em Faturamento > Configurações de cada conta (comparar com 2160-7426-3129-2039 da 635) e pelo banner vermelho/Notificações no topo de cada conta.** Perguntas originais: (1) alguma das duas já anunciou alna.sale, store.alna.sale, alnacommerce.com ou alna.cc? (2) a 962-967-1605 está ativa/gastando e para qual negócio? (3) usam o mesmo perfil de pagamentos/cartão ou pagador da 635? (4) alguma teve violação de política ou foi suspensa (a 172 foi cancelada por quem e quando)? Se todas as respostas forem "não": R7 = FEITO, responder "Não" ao formulário sobre outras contas para o mesmo site e NÃO precisa citar as outras no texto. Se qualquer resposta for "sim": declarar e corrigir as respostas da 1ª contestação | Dono | Respostas de memória bastam; prints só se houver dúvida. NÃO pausar/cancelar/reativar nada, NÃO anunciar a ALNA por outra conta e NÃO usar "Criar nova conta do Google Ads" |
| R8 | Site publicado no Lovable no estado descrito no texto | Sim | **FEITO** em 09/10 (pop-up, cupons, Pix); **repetir** a cada nova mudança | Dono publica / Claude confere | "publiquei, confere se subiu" |
| R9 | Destino do anúncio `/atacado` responde 200 rápido, inclusive com AdsBot, sem formulário | Sim | **FEITO** em 09/10 (200, ~1,5 s); **reverificar no dia do envio** | Claude | Comandos no fim deste arquivo |
| R10 | Search Console sem ação manual / Navegação segura limpa | Sim | **FEITO** em 08/10; **reverificar no dia** (dono manda print) | Dono | Search Console > Ações manuais e Problemas de segurança; transparencyreport.google.com/safe-browsing/search |
| R11 | Texto final sem `[CONFIRMAR]`, só com fatos FEITO | Sim | **PENDENTE** (rascunho pronto) | Claude | `RASCUNHO-2a-contestacao.md` |
| R12 | Cartão CNPJ à mão (caso o Google peça) | Não | Dono tem o arquivo | Dono | — |
| R14 | **Verificação do anunciante da conta 635 (NOVO, 13/10)** — o link "Corrigir" do banner de suspensão leva à tela "Verificação do anunciante" com "Appeal your suspension: To get access to appeals, you'll need to get verified" | **SIM — sem concluir, o formulário de contestação não abre** | **FEITO em 13/10/2026 10:10 (ver Atualização 13/10 noite)** — antes: tarefa "Provide your Dun & Bradstreet info" aparecia com o botão cinza; "Confirm if you plan to run EU political ads" (1 min) e "Answer a few questions about your organization" estão ativos | Dono (admin da conta) / Claude orienta | Print 13/10 da tela. Fonte oficial: support.google.com/adspolicy/answer/9703665 e /15577076 (ver Atualização 13/10 tarde) |
| R13 | Perfil de pagamentos sem pendência de verificação após a troca do pagador | Não (observar) | **A observar** | Dono | Notificações do Google Ads / Pagamentos |

## ALERTA 05/11/2026 — alna.cc voltou a falhar (R5 NÃO está mais FEITO)
- Verificado pelo Claude em 05/11 (curl, sem `-k`): `http://alna.cc` → **403 Forbidden**; `https://alna.cc` e `https://www.alna.cc` → **falha no handshake TLS** (certificado não negociado). Em 13/10 o mesmo endereço estava 301 → `alna.sale`. Ou seja, a correção da Hostnet não está mais valendo.
- **Reconferido 05/11 (dono disse que "http://alna.cc funcionou"):** o dono testou provavelmente `www.alna.cc`. Confirmado: `http://www.alna.cc` → 301 → `https://alna.sale/` (OK). Mas `http://alna.cc` (sem www) continua **403** (curl e navegador do Claude, mesmo resultado) e `https://alna.cc` continua com **erro de certificado** (ERR_CERT_COMMON_NAME_INVALID). O AdsBot também recebe 403 no `http://alna.cc`. Ou seja: a parte "www" está ok; o domínio sem www não.
- **Teste com Playwright (Chromium, 05/11, script em `%TEMP%\...\scratchpad\teste-alna-cc.js`):** navegador comum e AdsBot dão o mesmo resultado: `https://alna.cc` → erro `ERR_CERT_COMMON_NAME_INVALID`; `http://alna.cc` → **403 Forbidden** (nginx); `https://www.alna.cc` e `http://www.alna.cc` → 301 → `https://alna.sale/` → 200 (~0,4–1 s).
- **DNS (05/11, nslookup):** `alna.cc` (sem www) aponta para 104.156.247.183, 108.61.89.136 e 45.55.107.236 (+ IPv6); `www.alna.cc` aponta para 187.73.33.31. Ou seja, o domínio sem www está em outro servidor, que não tem a configuração da Hostnet. Confirmar com a Hostnet de qual servidor são esses IPs.
- **Relato do dono (05/11, tarde):** abriu `http://alna.cc` no computador e no celular (anônima) e "deu certo". **Não reproduzido** pelo Claude: no mesmo dia, Playwright, navegador do Claude, curl e DNS público (8.8.8.8, 1.1.1.1, DoH do Google e da Cloudflare) deram 403 / erro de certificado. Provável explicação: o endereço digitado foi outro (ex.: `www`) ou o aparelho usa outro DNS. Pendente: print da barra de endereço e o `nslookup alna.cc` de um dos aparelhos.
- Ação necessária: o dono cobra a Hostnet (chamado aberto desde 08/10) e reverifica com `curl -I http://alna.cc` e `curl -I https://alna.cc`. Só voltar a marcar R5 como FEITO com a resposta 301 para `https://alna.sale/` nos dois casos.
- `alnacommerce.com` continua 301 → `https://alna.sale/` (verificado 05/11). `/atacado` (store e alna.sale) 200 e AdsBot 200 em 0,15–0,34 s (05/11).

## Painel de diagnóstico da campanha 05/11/2026 (print do dono)
- Campanha "Alna | Utilidades Domésticas": status **Não qualificada**; estratégia Maximizar conversões; orçamento R$ 10,90/dia.
- Alertas: (1) **"A conta foi suspensa"** — contestação de 13/10 **recusada**; o próprio Google diz: "se você tiver novas informações… envie uma nova" (e, no e-mail, "caso contrário, exclua a conta"); (2) **"A qualidade do anúncio é baixa"** no Grupo de recursos 1 (recursos incompletos; é melhoria de anúncio, não política).
- **Não aparece mais o alerta "Página de destino não está funcionando"** que o Google mostrou em 08/10. Não prova que foi resolvido (o painel pode ter sido atualizado só com a suspensão), mas é um sinal a conferir.
- A campanha da 635 é a que apontava para `store.alna.sale/atacado` (o erro citado pelo Google era do **Grupo de recursos 1 desta campanha**). **Pendência nova:** conferir a URL final do Grupo de recursos 1 (Campanha > Grupo de recursos > URL final e sitelinks). Se alguma URL usar `alna.cc` ou `alnacommerce.com` sem www/HTTPS, esse é o destino que o Google viu.
- Texto oficial lido pelo dono (05/11, "Práticas comerciais inaceitáveis: phishing"): a contestação deve ser "honesta, clara e fundamentada"; o Google analisa site, anúncio, contas e fontes externas; práticas recomendadas: branding próprio, página "Sobre nós" com contato, transparência sobre parcerias, comprovação; "Conclua a verificação" (já feito em 13/10).

## Pontos de honestidade (não afirmar no texto)
- **Outras contas de Google Ads:** existem a 172-390-8582 (cancelada, aleqs.santos@gmail.com) e a 962-967-1605 (asm.express.logistica@gmail.com, status ainda
  desconhecido). Na 1ª contestação a resposta foi "Não" para "várias contas do Google Ads para o mesmo site" e "contas pessoais SEM Google Ads". Na 2ª,
  declarar o que existir e corrigir as respostas, conforme o uso real de cada uma (mesmo negócio/site ou outro propósito). Se a 962-967-1605 estiver ATIVA,
  nunca usá-la para anunciar o site da ALNA enquanto a 635-244-4697 estiver suspensa (seria contornar a suspensão). Confirmar tudo com o dono antes (ver R7).
- Não dizer que o pop-up é "necessário para finalizar a venda": é opcional (cupom de boas-vindas + novidades + lembrete de carrinho, com consentimento).
- O encerramento do Merchant Center antigo foi **depois** da suspensão e da 1ª contestação (08/10 ~19h): não apresentar como limpeza anterior.
- As causas listadas no texto (página inacessível, domínio antigo com erro, divergência empresa/site/pagador) são **hipóteses**, não algo que o Google confirmou.
- Não dizer que o dinheiro cai na LTDA além do que é verdade (Asaas na LTDA: verdadeiro em 09/10; contador ainda não consultado sobre regime/NF).

## Pendências fora da contestação (anotadas para não perder)
- Contador: receber vendas em conta de terceiro (MEI antigo), regime da LTDA, quem emite NF, destino do saldo na conta Asaas antiga.
- Depois da conta reativada: desligar "expansão do URL final" no PMax, negativar fitness/academia/legging/treino/receita/grátis/usado, 2 títulos curtos,
  4 imagens, vídeo, sinais de público.

## Histórico
- 08/10/2026 03:27 — conta suspensa (phishing; página de destino não funcionando).
- 08/10/2026 — Claude verificou que `/atacado` respondia 200 aos robôs do Google (0,4–1 s); hipótese: falha momentânea/partida a frio; criada verificação a cada 5 min (cron `keep-warm-atacado`).
- 08/10/2026 — 1ª contestação enviada (6452280642) → recusada 11:57.
- 08/10/2026 — `alnacommerce.com` com 522 em http corrigido ("Always Use HTTPS" ligado no Cloudflare); identidade da empresa publicada no site.
- 08/10/2026 — achado: site paralelo antigo `alna.cc` (WordPress, Hostnet) com erro de certificado/403; dono abriu chamado na Hostnet.
- 08/10/2026 ~19h — dono encerrou o Merchant Center antigo 5722404568 (sem comprovante).
- 09/10/2026 (fim da tarde) — o dono mostrou a outra Conta do Google (aleqs.santos@gmail.com): tem a conta de Google Ads **172-390-8582, "Cancelado"**.
  Muda o item R7: ela precisa ser declarada no formulário/texto (a 1ª contestação respondeu "Não" para outras contas de Google Ads do mesmo site).
- 09/10/2026 (noite) — o dono mostrou mais duas contas: informacoes.asm@gmail.com ("Alna Store") tem só a 635-244-4697; asm.express.logistica@gmail.com ("Alna Commerce")
  tem a conta de Google Ads **962-967-1605** (status não visível). Total conhecido: 3 contas de Google Ads do dono.
- 09/10/2026 (noite) — dono: "para nós vale apenas a do e-mail informacoes.asm@gmail.com". Registrado; ficam 4 perguntas de confirmação no R7.
- 09/10/2026 (noite) — dono respondeu às 4 perguntas do R7: (1) não, (2) não, (3) não sabe, (4) não sabe. Itens 3 e 4 dependem de olhar Faturamento e o topo de cada conta.
- 09/10/2026 — Asaas trocada para a LTDA e verificada; Hostnet aplicou 301 de `www.alna.cc` (apex ainda com problema); pagador do Ads trocado para a LTDA;
  pop-up/cupons/Pix publicados; rascunho da 2ª contestação criado.

## Comandos de reverificação (Claude pode rodar)
```bash
for u in https://alna.cc http://alna.cc https://www.alna.cc https://alnacommerce.com http://alnacommerce.com https://alna.sale \
  https://store.alna.sale/atacado https://store.alna.sale/sobre https://store.alna.sale/contato https://store.alna.sale/politica-de-privacidade; do
  curl -s -o /dev/null -m 25 -w "$u -> %{http_code} %{redirect_url} (%{time_total}s)\n" "$u"; done
curl -s -o /dev/null -m 25 -A "AdsBot-Google (+http://www.google.com/adsbot.html)" -w "AdsBot atacado -> %{http_code} (%{time_total}s)\n" https://store.alna.sale/atacado
curl -s -o /dev/null -m 25 -A "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" -w "Googlebot atacado -> %{http_code} (%{time_total}s)\n" https://store.alna.sale/atacado
echo | openssl s_client -connect alna.cc:443 -servername alna.cc 2>/dev/null | openssl x509 -noout -subject -dates
```

## Atualização 12/10/2026 (manhã) — retomada
- Reverificado às 09:50: `/atacado` 200 (0,3–1,8 s, inclusive AdsBot); `alnacommerce.com` 301 ok; `www.alna.cc` 301 ok; **`http://alna.cc` = 403 e `https://alna.cc` = certificado errado (`*.f1.k8.com.br`) — SEM mudança**; sem resposta da Hostnet registrada.
- **Hoje (12/10) vence o prazo que combinamos para o R5:** a decisão é do dono — (a) cobrar a Hostnet de novo, ou (b) enviar sem a linha do alna.cc (remover do texto e registrar aqui).
- Continuam pendentes: R7 itens 3 e 4 (ID do perfil de pagamentos e faixa de violação das contas 172-390-8582 e 962-967-1605) e R11 (texto final). Nada novo informado pelo dono desde 09/10 (noite).
- Quando o dono responder, recontar: ainda falta = R5 (decisão), R7 (3 e 4), reverificação no dia, texto final.

## Atualização 13/10/2026 (manhã) — retomada
- **R5 resolvido:** `curl` sem `-k`: `http://alna.cc` 301 → `https://www.alna.cc/`; `https://alna.cc` 301 → `https://www.alna.cc/` (certificado válido, CN=alna.cc, 19/08–17/11/2026); `www.alna.cc` 301 → `https://alna.sale/`; `/wp-admin` redireciona. Ninguém avisou a data da correção (Hostnet): registrar com o dono, se ele souber. Não afirmar horário exato no texto.
- Verificado também: `alnacommerce.com` 301 → alna.sale; `/atacado` (loja) 200, AdsBot 200 em 0,45 s; `/loja` e `/sobre` 200.
- **Ainda falta para "pode abrir":** R7 itens 3 e 4 (ID do perfil de pagamentos e faixa de violação das contas 172-390-8582 e 962-967-1605 — resposta do dono), R11 (texto final, Claude fecha: tirar a linha do alna.cc como pendência e transformá-la em fato FEITO) e a reverificação no dia do envio (incluindo Search Console/Navegação segura, prints do dono).
- Novidades do Site para citar (todas publicadas): pop-up de boas-vindas, carrinho salvo, Pix/cartão pela Asaas da LTDA, frete grátis único em Configurações, Pix 4% só sobre produtos (irrelevante para o Google).

## Levantamento 13/10/2026 (pedido do dono: "faça o levantamento e me ajude a criar a contestação")
- Dono: "o link https://alna.cc já está funcionando" — confirmado por `curl` (R5 FEITO). Hostnet corrigiu; data não informada.
- Reverificado agora (13/10): domínios (alna.cc, www, alnacommerce.com, alna.sale) ok; `/atacado` 200 para AdsBot, AdsBot-Mobile e Googlebot (9/9, 0,4–1,0 s), sem `<form>`/senha; `/sobre`, `/loja` e `alna.sale` com razão social + CNPJ + endereço; privacidade, termos e troca/devolução 200 e no rodapé; cron `keep-warm-atacado` ativo (288 execuções/24 h).
- **Fonte oficial lida hoje** (support.google.com/google-ads/answer/9841640 e /15936970): o envio é pelo link "Fale conosco" do aviso de suspensão; 1 contestação por vez; recusada pode ser refeita; **"antes de contestar, garanta que todas as contas vinculadas (atuais ou antigas) e relacionadas cumprem as políticas"** — por isso R7 (3 e 4) deixa de ser "boa prática" e passa a ser o que falta de verdade.
- **Ainda falta (bloqueia o envio):** R7 (3) e (4), com o dono (2 conferências de ~5 min nas contas 172-390-8582 e 962-967-1605). **Depois:** reverificação no dia + prints do Search Console/Navegação segura (só verificado em 08/10).
- Texto final v2 em `RASCUNHO-2a-contestacao.md` (sem `[CONFIRMAR]`, só o bloco R7 a escolher).

## Atualização 13/10/2026 (prints do dono — R7)
- **R7 (3) perfil de pagamentos:** a 962-967-1605 usa o perfil **3738-1352-6056-2414**, **diferente** do da 635 (2160-7426-3129-2039). Mas o **pagador da 962 é ALEXANDER DOS SANTOS MACHADO (pessoa física)** — a mesma pessoa que era o pagador da 635 antes da troca para a LTDA. Não são o mesmo perfil, porém há identidade em comum (o Google pode relacioná-las).
- **R7 (4) violação:** a 962 mostra "Conta pausada — prazo de verificação passou; conclua a verificação do anunciante" (**não é suspensão por política**, é verificação do anunciante). O banner indica **1/3 avisos**: os outros 2 não foram vistos. A 172-390-8582 **ainda não foi conferida**.
- **A 635:** mesmo estado (suspensa, contestação de 8/10 recusada, pagador LTDA, nenhum aviso novo no banner; o sino tem aviso que não foi aberto).
- **Ainda falta:** (a) ver os outros 2 avisos da 962 (setas < > no banner ou o sino); (b) conferir a 172-390-8582 (ID do perfil de pagamentos + banner); (c) dono confirmar se a 962 **alguma vez veiculou anúncio** e para qual negócio ela existe; (d) abrir o sino da 635 e ver se há pedido de verificação do anunciante (o Google diz que alguns anunciantes precisam concluir a verificação antes de contestar). **Não mexer na 962** (não completar verificação, não pausar, não cancelar) sem decisão do dono.

## Atualização 13/10/2026 (tarde) — descoberta: contestar exige antes a verificação do anunciante (R14)
- Print do dono: ao clicar em "Corrigir"/contestar no banner da 635, abre **Verificação do anunciante** com o cartão "**Appeal your suspension — To get access to appeals, you'll need to get verified**" e a tarefa "Provide your Dun & Bradstreet info" (~5 min), **com o botão "Start task" cinza**. Também aparecem: "Confirm if you plan to run EU political ads" (1 min, ativo), "Answer a few questions about your organization" (ativo) → "Confirm your affiliation with the organization" (cinza, depende da anterior) e "Answer a question about who pays for your ads" (opcional). O cartão do pagamento mostra **"Ads funded by ALNA COMMERCE LTDA"**. Tempo de análise indicado: 1 a 10 dias.
- **Confirmado na documentação oficial (13/10):** quem foi suspenso e quer contestar **precisa concluir a verificação antes**; a conta continua suspensa até a contestação ser aceita; revisão leva **até 5 dias úteis** (raramente até 30); **após 3 verificações sem sucesso o anunciante não pode contestar**; **só admin da conta** completa as tarefas; para organizações as tarefas são (1) dados da Dun & Bradstreet — o **número D-U-N-S é opcional**; se não bater, "após 3 tentativas sem sucesso será pedido enviar os documentos da organização" —, (2) documentos da organização e (3) confirmar vínculo com código de 6 dígitos por SMS/e-mail da organização (**obrigatório quando há prazo**).
- **Documentos no Brasil (oficial):** organização: **Licença comercial, Extrato do CNPJ ou Certificado de MEI** + documento de identidade com foto do representante (admin da conta/do perfil de pagamentos: RG, CNH, passaporte, carteira de trabalho ou RNE, dentro da validade, colorido e nítido, sem cópia/captura de tela); os dados devem ser **idênticos** ao perfil de pagamentos (nome e local); em alguns casos pedem comprovante de endereço (conta de consumo/extrato, até 60 dias; boleto não vale). **Não confirmado:** se o "Cartão CNPJ" que o dono tem é aceito como "Extrato do CNPJ" (a página não cita "cartão").
- **Inferência (não confirmada):** o Google lista como motivo de nova verificação "mudança no perfil de pagamentos / nome legal"; a troca do pagador para a LTDA (09/10) pode ter gerado essa exigência. O botão cinza do D&B pode estar bloqueado por permissão/estado; **não confirmado** — pedir print do que aparece ao passar o mouse/clicar.
- Mesmo programa na 962-967-1605: "Conta pausada — prazo de verificação passou" (ver acima). Nada a fazer nela sem decisão do dono.
- **Nova ordem do trabalho:** 1) concluir a verificação da 635 (provável: D&B/documentos + código de vínculo) e esperar a análise; 2) fechar R7 (outras contas); 3) reverificar no dia; 4) só então abrir a contestação.

## Atualização 13/10/2026 (tarde) — R7: conta 172 conferida
- **172-390-8582:** perfil de pagamentos **3224-1745-1519-1013** (≠ 635 e ≠ 962), pré-pagamento, saldo R$ 0,00, pagador pessoa física (o sócio); banner **só "conta cancelada"** — **sem violação nem suspensão**.
- **Quadro dos 3 perfis:** 635 = 2160-7426-3129-2039 (LTDA) · 962 = 3738-1352-6056-2414 (pessoa física; pausada por verificação do anunciante) · 172 = 3224-1745-1519-1013 (pessoa física; cancelada). **Nenhum perfil de pagamentos é compartilhado.** Em comum: 172 e 962 têm o sócio como pagador pessoa física (a 635 também tinha até 09/10).
- **R7 (3): respondido (perfis distintos). R7 (4): 172 sem violação visível; 962 só verificação** — falta ver os outros 2 avisos da 962 (banner "1/3").
- **Ainda falta no R7:** o dono dizer se a **962** e a **172** alguma vez veicularam anúncios (de qualquer coisa) e para qual negócio existiram (a 172 tem apelido "AdWords", parece antiga); e os outros 2 avisos da 962. Texto: opção (a) para a 172 já é verdadeira (cancelada, sem anúncios em veiculação, sem violação visível).

## Atualização 13/10/2026 (tarde, prints 2) — achados novos
- **IMPORTANTE (honestidade, R7):** o print da campanha da **962-967-1605** mostra a PMax "**Vendas-Performance Max-1**" com impressões/cliques/**custo (R$ 35,81 em 9–14/02/2026)** — **ela veiculou anúncios** em fev/2026, ao contrário do que foi dito em 09/10 ("sem gasto"). Ainda NÃO se sabe **qual site/domínio** foi anunciado (hipótese NÃO confirmada: loja antiga `alnacommerce.com`/`alna.cc`, ligada ao Merchant Center antigo 5722404568, que tinha o aviso "Problema com sua conta do Google Ads ()"). **Se foi um domínio da ALNA, a resposta "nunca anunciaram os domínios" (R7 pergunta 1) estava errada e a 2ª contestação deve declará-lo.** Até esclarecer: NÃO usar a opção (c) do bloco R7 com "sem nunca ter veiculado".
- Dono (resposta curta, ambígua): "3 apenas a aleqs.santos" — significado a confirmar (provável: só a conta da aleqs.santos/172 teria anunciado). **Contradiz o print da 962.** Perguntar de novo.
- **635 — verificação (R14):** nome e endereço do pagador já aparecem como **"Verificado em 9 de out. de 2026"** (nome ALNA COMMERCE LTDA; endereço sem edifício/apto). O botão cinza do D&B continua sem explicação (pedido de print do mouse por cima ainda pendente).
- **Documento do dono (JUCESC, certidão simplificada de 23/03/2026):** nome e CNPJ batem com o perfil; **o endereço do documento tem "EDIF IPE BRANCO APT 408", o do perfil não** — risco de "divergência" se o Google pedir documento. A página oficial do Brasil lista "licença comercial, **extrato do CNPJ** ou certificado de MEI": **não confirmado** se a certidão da Junta é aceita. Documentos só são pedidos se as 3 tentativas do D&B falharem (oficial). Não enviar nada sem decidir com o dono.
- **962 — verificação:** tarefas "Answer a few questions about your organization" → "Confirm your phone number"; pagador exibido: pessoa física. Nada a fazer sem decisão do dono.

## Atualização 13/10/2026 (tarde, 3) — respostas do dono e pergunta da UE
- Dono sobre a 962: "anúncio, mas não foi da alna.cc; foram outros projetos de teste muito antigos" (**declaração do dono**; o print mostra custo em 9–14/02/2026). **Falta** o URL final/site dessas campanhas (prova) e os outros 2 avisos da 962. Texto: só afirmar o que ele confirmar e, se possível, provar com o URL final.
- **Pergunta "Confirm if you plan to run EU political ads?"** (tela da verificação): resposta correta e honesta = **"No, I don't plan…"** (a ALNA vende utensílios no Brasil, sem anúncios políticos nem alvo na UE). Fonte oficial lida: "Yes" bloqueia as campanhas da conta de segmentar a UE (regulamento UE 2024/900); respondida em Faturamento > Verificação do anunciante. O print do dono mostrava "Yes" marcado — **trocar para "No" antes de confirmar**.

## Atualização 13/10/2026 (noite) — VERIFICAÇÃO DO ANUNCIANTE CONCLUÍDA (R14 FEITO)
- Print do **Histórico > Policy tasks** da 635 (dono): **Dun & Bradstreet verification — "information verified" — Complete — 13/10/2026 10:10** · **About your business — "Verification successful" — Complete — 10:07** · **Advertising funding source confirmation — "Funding source confirmed" — Complete — 10:06** · **EU political ads status confirmation — In progress — 10:05** · **Suspension appeal — Denied — 08/10/2026 10:12** ("Violation of Unacceptable business practices: Phishing policy").
- O dono usou o fluxo: org. = ALNA COMMERCE LTDA (nome do anúncio), "não gerencia contas de outras organizações" [a confirmar com ele que marcou "No"], D&B com o endereço do perfil (pré-preenchido, sem D-U-N-S), pergunta de "quem paga" respondida (fonte de financiamento confirmada). A pergunta da UE aparece "In progress" — conferir que foi marcado **"No"**.
- **Próximo passo:** o banner vermelho "Corrigir"/"Fale conosco" deve abrir agora o formulário da contestação (a verificar pelo dono; só ele envia).
- **Ainda falta antes de enviar:** (1) R7: URL final/site das campanhas da 962 e declaração do dono (ela anunciou; ele diz "outros projetos de teste, não alna.cc") + os outros 2 avisos da 962; (2) no dia: prints Search Console / Navegação segura; (3) o dono lê e aprova o texto final.

## Atualização 13/10/2026 (noite, 2) — afiliação verificada
- Painel da 635: **"Advertiser identity verified — ALNA COMMERCE LTDA, BR"**; tarefas concluídas: perguntas da organização, D&B, quem paga e **"Google Ads verified your affiliation" (13/10)**. A afiliação falhou por e-mail (`contato@alna.sale`) e por celular; **o dono enviou o documento de identificação** (decisão dele, contra a recomendação do Claude de não enviar por ser tarefa opcional) e o Google confirmou. O aviso do próprio Google na tela do D&B diz que os documentos enviados são excluídos após a verificação.
- **Resta no painel:** "Confirm if you plan to run EU political ads" → marcar **"No"**. Depois: banner "Corrigir" para abrir o formulário da contestação.
- Continuam abertos antes do envio: URL final/declaração sobre a 962, outros 2 avisos da 962, prints do Search Console/Navegação segura no dia, aprovação do texto final pelo dono.

## Atualização 13/10/2026 (noite, 3) — pergunta da UE não pode ser salva com a conta suspensa
- Ao enviar "No" na pergunta de anúncios políticos da UE, o Google respondeu **"Não foi possível realizar a ação — Sua conta foi suspensa. Por isso, não é possível realizar determinadas ações."** Não é erro do dono: a declaração só pode ser feita com a conta ativa. **Não bloqueia a contestação** (as demais tarefas já constam concluídas). **Depois que a conta voltar: responder "No, I don't plan…"** (também listado em "Depois que a conta voltar" no PENDENCIAS).

## Atualização 13/10/2026 (noite, 4) — FORMULÁRIO DA CONTESTAÇÃO ABERTO
- O botão "Corrigir" do banner só abre a Ajuda rápida (e o cartão "Inicie a verificação" lá estava desatualizado/não clicava). **O que funcionou: o link do e-mail do Google** → painel com "Começar" → "Conferir problemas relacionados à política" (mostra o erro: "Página de destino não está funcionando", Campanha Alna | Utilidades Domésticas, Grupo de recursos 1; verificação de 8/10 03:27) → **"Contestar a suspensão"** → **Formulário de contestação** (etapa 1 "Detalhes da conta": 2 campos; etapa 2 "Confirmação").
- **Todos os bloqueantes estão FEITO**, exceto: (a) esclarecer a 962 (URL final; é o único ponto aberto de honestidade — o parágrafo é opcional no texto) e (b) o dono ler/aprovar. Texto pronto: `RASCUNHO-2a-contestacao.md` v3 (campo 1 e campo 2).
- Aviso do formulário: várias contestações em 7 dias sem corrigir = sinalizadas como infundadas. **Enviar UMA vez.**

## Atualização 13/10/2026 (~10:30) — 2ª CONTESTAÇÃO ENVIADA
- O dono enviou pelo formulário (campo 1: mudanças desde a última contestação; campo 2: outras informações; etapa 2: 3 confirmações + reCAPTCHA). Print: **"Contestação enviada — a análise geralmente leva de 1 a 3 dias úteis, mas pode demorar mais."** Resposta esperada **por e-mail (informacoes.asm@gmail.com) e na conta**; janela provável: **até 16/10/2026 (sexta)**, podendo passar disso.
- **Durante a análise:** não criar conta/campanha de Google Ads, não anunciar a ALNA por outra conta, não enviar outra contestação (várias em 7 dias sem correção = infundadas), não mexer na 962/172, **não alterar o site de forma que afete `/atacado`** (manter 200 rápido). A pergunta da UE só pode ser respondida com a conta ativa.
- **Honestidade a acompanhar:** a 1ª contestação disse "outras Contas do Google = sim, SEM Google Ads". O print da 962 mostra que ela **teve anúncios** (PMax "Vendas", fev/2026, R$ 35,81). Se o parágrafo opcional das outras contas **não** entrou no texto, considerar corrigir isso em uma eventual 3ª contestação ou ao responder ao Google. **Registrar com o dono se entrou ou não.**
- **Se APROVADA:** responder "No" à pergunta da UE; desligar "expansão do URL final" no PMax, negativar termos (fitness, academia, legging, treino, receita, grátis, usado) e demais itens do PENDENCIAS; conferir o e-mail de reativação.
- **Se RECUSADA:** só nova contestação com informação realmente nova; ler o motivo no e-mail/conta; não contestar às pressas.

## Confirmação do Google (13/10/2026) — contestação em análise
- Painel da conta (Ajuda rápida): **"Sua contestação está em análise. Em 13 de out. de 2026, você enviou uma contestação de suspensão (nº 6452545358) relacionada a: Práticas comerciais inaceitáveis: phishing. Não é possível veicular campanhas, criar contas nem enviar outras contestações durante a revisão. A análise geralmente leva de 1 a 3 dias úteis, mas pode demorar mais."**
- **Nº da 2ª contestação: 6452545358** (a 1ª foi 6452280642). Ver o resultado por e-mail (informacoes.asm@gmail.com) e na conta.

## 13/10/2026 (~11:15) — 2ª CONTESTAÇÃO RECUSADA
- **E-mail do Google Ads:** "Depois de considerar os detalhes do caso e seu feedback, infelizmente sua conta (635-244-4697) ainda viola as políticas… Essa medida afeta o proprietário da conta e **qualquer conta vinculada atual ou futura**… Práticas comerciais inaceitáveis: phishing — Não concluído. Opções: enviar outra contestação (mais detalhes e **informações adicionais que não estavam na anterior**), cancelar a conta (permanente) ou pedir reembolso." **Nenhum motivo específico** foi dado. A resposta veio **cerca de 45 min depois do envio** (enviada ~10:30) — **inferência (não confirmada): análise automática ou superficial**.
- **Não fazer:** cancelar a conta; criar conta nova; reenviar às pressas (o formulário avisa que várias contestações em 7 dias sem corrigir o problema são sinalizadas como infundadas). Considerar esperar e **só reenviar com informação realmente nova**.
- **Pistas a investigar (hipóteses, nada confirmado):** (1) **contas vinculadas 962 e 172**: a 962 teve anúncios (PMax "Vendas", fev/2026) e o destino/URL final é desconhecido — se foi um site parecido com phishing, a suspensão pode vir dali; (2) o checkout recebe número de cartão no próprio domínio `store.alna.sale` (.sale novo) — padrão que classificadores automáticos podem confundir; (3) texto "12x sem juros" com taxa embutida no preço (risco de afirmação enganosa); (4) o erro original "página de destino não funciona" (8/10 03:27).
- **Próximos passos:** prints das contas 962 e 172 (Campanhas, todo o período, e URL final); falar com o suporte do Google Ads pedindo o motivo/revisão manual; prints do Search Console/Navegação segura; só então decidir a 3ª contestação.

## 13/10/2026 (tarde) — DESCOBERTA nas contas 962 e 172 (pode ser a causa)
- **172 (cancelada):** projeto antigo **sem relação com a ALNA** — campanha de busca "ANCORD AAI" (simulado de certificação de investimentos) apontando para **hotmart**, último pagamento **09/07/2022**, rascunhos antigos; **sem violação**. Pode ser declarada com segurança como "conta antiga (2022) de outro projeto, cancelada, sem relação com a ALNA".
- **962 (pausada por verificação do anunciante):** **3 campanhas Performance Max** — "Vendas-Performance Max-1", **"campanha das toalhas"** e **"Campanha utensílios de cozinha"** — **com a política limitando todos os grupos de recursos** da última. **Os nomes coincidem com o catálogo da ALNA.** O dono não sabe qual site era o destino. **Inferência (NÃO confirmada):** anunciaram a loja anterior da ALNA em fev/2026 (R$ 35,81; 40 cliques).
- **Consequência (honestidade):** a 1ª contestação respondeu "Não" para "várias contas do Google Ads para o mesmo site" e disse que as outras contas eram "sem Google Ads". Se a 962 anunciou domínio(s) da ALNA, essas respostas estavam **erradas**, e o Google (que vincula contas por pessoa/pagador/identidade) pode ter recusado por isso e por **grupos de recursos limitados por política** na 962. **A 3ª contestação deve corrigir isso com franqueza** — é também a "informação nova e concreta" que o Google pede.
- **Falta (prints do dono, conta 962):** (a) URL final de cada grupo de recursos (campanha > Grupos de recursos > URL final); (b) **qual política limitou** os grupos (clicar/passar o mouse no texto do status, ou Central/Gerenciador de políticas); (c) contas vinculadas/Merchant Center vinculado; (d) o dono confirmar se a ALNA vendia toalhas e utensílios no site antigo em fev/2026.
- Não mexer na 962 (não despausar, não editar, não cancelar) sem decisão do dono.

## 13/10/2026 (tarde) — resposta do agente de IA do suporte do Google Ads (chat "Entre em contato", beta)
- Pedido enviado (texto curto) pela conta 635. **A IA NÃO deu o motivo específico**; disse que a 2ª contestação foi rejeitada hoje, que o dono é Admin e que "minha avaliação pode estar incorreta". Hipótese dela: as páginas `store.alna.sale/atacado` e `alna.sale/` "têm login ('Minha conta') e pedem dados pessoais e de pagamento", e **coleta de credenciais/dados financeiros em domínio novo** pode ser lida pelos sistemas automáticos como phishing. Recomendou: identidade bem visível (nome, CNPJ, endereço, contatos) em todas as páginas, sobretudo login/checkout; branding próprio; documentação (cartão CNPJ, propriedade do domínio) numa nova contestação. Link citado por ela: página "Gerenciador de políticas > problemas" (a mesma do "Conferir problemas"). Ofereceu "navegador compartilhado" (não aceito).
- **Checagem do Claude (curl, 13/10):** `/atacado` tem **0 formulários** e apenas 1 campo de **busca de produtos** (sem senha, sem cartão, sem dados pessoais); `alna.sale/` tem **0 formulários/0 campos**; ambas só têm **link** "Minha conta" para `store.alna.sale/conta`. O login e o cartão ficam em `/conta` e `/checkout`. Identidade da empresa (razão social + CNPJ) aparece no rodapé, inclusive em `/conta` e `/checkout`. Ou seja, a afirmação da IA sobre as duas páginas está **parcialmente errada**, mas a hipótese geral (login/cartão em domínio novo) continua **plausível** e não descartada.
- Isso reforça a hipótese (2) acima (cartão digitado no próprio domínio `.sale`). **Opções (NÃO aplicadas, só avaliar com o dono):** (a) bloco "Quem somos" (razão social, CNPJ, endereço, contatos) no corpo de `/atacado`; (b) checkout hospedado da Asaas (sem número de cartão no nosso domínio) — mudança grande; (c) nada além do que já existe + corrigir a 962 com franqueza.

## 13/10/2026 (tarde) — 962: "Destino que não funciona" no grupo de recursos das toalhas
- No grupo de recursos da "campanha das toalhas" (conta 962) o Google mostra **"O grupo de recursos pode ser limitado pela política: Destino que não funciona"**. É **o mesmo tipo de problema** que motivou a suspensão da 635 ("Página de destino não está funcionando"). Recursos de toalhas/vídeos de fev/2026. **Hipótese forte (NÃO confirmada até ver o URL):** a 962 anunciou a loja anterior (alna.cc ou alnacommerce.com), que tinha falhas de acesso (alna.cc: 403/erro de certificado; alnacommerce.com: 522 em http), exatamente o que corrigimos em 08–13/10.
- **Falta o URL final.** Onde procurar: clicar/passar o mouse em "Destino que não funciona" (faixa amarela); aba **"Recursos de URL final expandido"**; filtrar os recursos por tipo **Sitelinks** (tem URL por sitelink). Prints.
- **Se confirmado:** a 3ª contestação deve contar tudo — que a 962 anunciou, em fev/2026, a loja anterior; que o destino tinha falha de acesso, já corrigida; que as campanhas estão pausadas; e corrigir as respostas da 1ª contestação (contas de Google Ads "sem anúncios").

## 13/10/2026 (~11:41) — campanhas da 962 REMOVIDAS pelo dono
- O dono **removeu as 3 campanhas** da conta 962-967-1605 ("campanha das toalhas", "Vendas-Performance Max-1", "Campanha utensílios de cozinha") por decisão dele ("não vou usar mais essas campanhas"), **antes** de termos o URL final. A lista de campanhas agora mostra "Você não tem campanhas ativas"; o total da conta permanece **8.186 impressões, 143 cliques, R$ 89,93** (9/02–13/10/2026). **Horário exato da remoção: aproximado (≈ 11:41, Brasília), confirmar com o dono.**
- Os 2 CSVs baixados (`Downloads\Gráfico_de_série_temporal(2026.02.09-2026.10.13)*.csv`) são **só a série diária de "Valor conv." (tudo 0,00)** — **não contêm URLs nem impressões**; não servem de prova do destino.
- **O URL final ainda é desconhecido.** Tentativas possíveis (inferência: campanhas removidas ficam visíveis ao filtrar por status "Removida"/"Todas"; não confirmado na documentação): filtro de status na lista de campanhas; Histórico de alterações da conta; Merchant Center vinculado.
- A remoção pode ser citada na 3ª contestação (com data) como correção, **sem afirmar o motivo/URL até conhecê-los**.

## 13/10/2026 — dono: o destino das campanhas da 962 "acho que foi alnacommerce.com"
- Dono: "acho que foi alnacommerce.com… porque alnacommerce.com é o domínio mais antigo". **É memória/dedução do dono, não confirmada** (URL final não visto). Coerente com: Merchant Center antigo "Alnacommerce" 5722404568 (loja alnacommerce.com, encerrado 8/10), conta Google "Alna Commerce" (962), e `http://alnacommerce.com` com 522 em 8/10 (corrigido). Texto da 3ª contestação em `RASCUNHO-3a-contestacao.md` usa "segundo a lembrança do sócio". Ainda vale tentar ver o URL final (filtro de campanhas removidas / Histórico de alterações).

## 13/10/2026 (tarde) — relato do dono sobre os domínios + 2ª resposta da IA do suporte
- **Relato do dono (por escrito):** começou com **alnacommerce.com** (havia "outros projetos em paralelo"); depois queriam um domínio **mais próximo de "Alna"** e compraram **alna.cc** (em construção no WordPress); em paralelo construíram **a loja atual** e, "para começar a indexar", compraram **alna.sale**. **Intenção:** manter só `alna.sale`; `alnacommerce.com` e `alna.cc` serão **descontinuados com o tempo** e, enquanto ativos, **só apontam para alna.sale**. (Coerente com RDAP: alnacommerce.com 17/12/2025; alna.cc 19/08/2026; alna.sale 20/09/2026.) Incluído no Campo 2 de `RASCUNHO-3a-contestacao.md`.
- **2ª resposta da IA do suporte:** enquanto a conta está suspensa **não é possível** transferir para humano nem gerar número de caso; chat/telefone ficam indisponíveis até o processo de contestação ser resolvido na plataforma; o formulário pode ter campos de anexo "dinâmicos"; pediu garantir que a verificação do anunciante foi processada. **Sem motivo específico** (diz que "a avaliação pode estar incorreta"). Conclusão: **o suporte não vai dar o motivo**; seguir só com a contestação.
- Dono não conseguiu ver o URL final das campanhas removidas.
- Dono aprovou ("ok aplique") o bloco "Quem somos" em `/atacado` e a troca de "12x sem juros" (ver DECISOES).

## 13/10/2026 (tarde) — confirmações do dono + prints do Search Console/Navegação segura
- Search Console (alna.sale e store.alna.sale): **Ações manuais e Problemas de segurança = "Nenhum problema foi detectado"**. Navegação segura (os dois): **"Nenhum conteúdo não seguro foi encontrado"** (atualizado pelo Google em 9/10). Dono confirmou os 7 itens (ver EVIDENCIAS.md). Site publicado e conferido ao vivo (Quem somos; "12x no cartão").
- **Texto final da 3ª contestação pronto** (`RASCUNHO-3a-contestacao.md`, "VERSÃO FINAL PARA COLAR"). Falta apenas: dono decidir **quando enviar** (recomendado: não hoje; 14/10 ou, o mais seguro, 20/10) e a reverificação do dia.

## 13/10/2026 (~12:19, Brasília) — 3ª CONTESTAÇÃO ENVIADA
- O dono enviou a **3ª contestação** (mesma conta 635-244-4697) **exatamente com o texto da "VERSÃO FINAL PARA COLAR"** de `RASCUNHO-3a-contestacao.md` (Campo 1 e Campo 2), **no mesmo dia da 2ª** (que foi recusada ~11:15) — decisão dele, contra a recomendação do Claude de esperar até 14/10 (ou 20/10). **Número da contestação e print de confirmação: ainda não informados.**
- **Riscos assumidos:** o formulário avisa que várias contestações em 7 dias "sem corrigir o problema" são marcadas como infundadas e limitam novos envios; houve correções reais (conta 962, textos, domínios), mas o efeito é imprevisível.
- **Durante a análise:** não criar conta/campanha, não reenviar, não mexer nas contas 962 e 172, manter `/atacado` estável. Lembrete reprogramado para 20/10/2026 09:00 (ver abaixo).
- **Se recusada de novo:** só uma 4ª com informação nova; considerar nova rodada de investigação (URL final da 962, motivos por Merchant Center/Policy manager) e, se houver, apoio de especialista externo/agência certificada Google. **Se aprovada:** lista "depois que a conta voltar" (UE "No", PMax sem expansão de URL final, negativas, etc.).

## Confirmação do Google (13/10/2026) — 3ª contestação em análise
- Painel da conta: **"Sua contestação está em análise. Em 13 de out. de 2026, você enviou uma contestação de suspensão (nº 6452570506) relacionada a: Práticas comerciais inaceitáveis: phishing. Não é possível veicular campanhas, criar contas nem enviar outras contestações durante a revisão. A análise geralmente leva de 1 a 3 dias úteis, mas pode demorar mais."**
- **Nº da 3ª contestação: 6452570506** (1ª: 6452280642; 2ª: 6452545358).

## 3ª CONTESTAÇÃO (6452570506) RECUSADA (e-mail recebido em 13/10/2026, informado ao Claude ~13:53)
- E-mail do Google Ads: "Depois de considerar os detalhes do caso e seu feedback, infelizmente sua conta (635-244-4697) ainda viola as políticas… Essa medida afeta o proprietário da conta… e qualquer conta vinculada atual ou futura… Práticas comerciais inaceitáveis: phishing — Não concluído." Opções: nova contestação com informações adicionais, cancelar a conta (permanente) ou reembolso. **Nenhum motivo específico.** Chegou poucas horas depois do envio (~12:19) — provável análise automática (inferência).
- **Placar:** 1ª (8/10) recusada · 2ª (13/10 ~10:30) recusada ~45 min · 3ª (13/10 ~12:19) recusada. O formulário avisa que várias contestações em 7 dias sem corrigir o problema são marcadas como infundadas e limitam novos envios.
- **Decisão do Claude (recomendação ao dono): PARAR de reenviar agora.** Uma 4ª só com informação realmente nova e concreta, e não antes de 7+ dias (≥ 20/10/2026). Caminhos legítimos: (a) consultor/agência certificada Google com canal de escalonamento; (b) nova contestação depois de 7+ dias; (c) plano B de tráfego sem Google Ads. **Proibido:** criar conta nova, anunciar a ALNA por outra conta, usar outra identidade para contornar (Google: "contas vinculadas atuais ou futuras" suspensas; "Circumventing systems").
- Lembrete agendado: 20/10/2026 09:00 (`avaliar-resultado-2a-contestacao-google-ads`, reprogramado) para check-in pós-recusa.

## 10/12/2026 — nota do site (Jurídico não alterou nada)
- O site foi corrigido em 10/12 (cupom automático, validação do checkout, textos e banner de cookies). Nenhuma contestação foi enviada nem preparada nesta rodada. O rascunho da 6ª contestação continua NÃO ENVIADO e depende do que o dono decidir sobre o texto final.
- 10/12/2026 (home de loja): a home nova não altera a contestação. Nada foi enviado. Não há afirmação nova sobre a loja no rascunho; a regra "35 unidades" não foi usada.
- 10/12/2026 (rodada 3 de pagamento e vitrine): nada relacionado ao Google Ads foi alterado nem enviado. Contestação continua NÃO ENVIADA.

## 10/12/2026 (noite) — rascunho da 6ª revisado (não enviado)
- Recusa da 5ª (6453492924) transcrita. Rascunho 6ª atualizado: alna.cc agora sem DNS (piorou); "sem juros" removido do site em 10/12; /atacado tem só a busca de produtos como formulário; sitemap com 28 URLs. Nada foi enviado. Aguarda o dono e a Hostnet.
