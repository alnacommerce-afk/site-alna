# RASCUNHO — 6ª contestação (NÃO ENVIADO; aguarda aprovação do dono)

Status: rascunho preparado em 10/12/2026 pelo Jurídico. **Não enviar.** Só uma contestação por vez; sem fato novo, o Google recusa de novo (5ª recusada em 10/12, ID 6453492924).

## Revisão de 10/12/2026 (noite) — o que mudou desde a versão anterior
- **Recusa da 5ª: texto obtido.** A 5ª (ID 6453492924, enviada em 09/12) foi recusada. Texto do dono transcrito em `ENTRADAS/2026-12-10-recusa-5a-contestacao.md`: "pode contestar novamente se tiver novas informações; caso contrário, exclua a conta". Nenhum motivo específico.
- **alna.cc piorou (fato novo, contra a Hostnet):** em 10/12 à noite, `alna.cc` não resolve mais (`nslookup` sem endereço; `curl` com "Could not resolve host"). Em 13/10 estava 301 → alna.sale. Não citar o domínio como corrigido. A linha de R5 precisa ser refeita (chamado na Hostnet).
- **"Sem juros" saiu do site em 10/12 (decisão de preço único).** A versão anterior do rascunho não mencionava isso; o texto atual do site diz "até 12x no cartão", com bandeiras. Não afirmar "sem juros" em lugar nenhum da contestação.
- **Página /atacado (verificada em 10/12 à noite):** 200 em 1,6 s para navegador e 200 em 0,37 s para AdsBot. Tem "Quem somos" e o CNPJ 57.135.009/0001-27 no HTML inicial. Não tem campo de senha nem de cartão. Tem 2 `<form>`, ambos a caixa de **busca de produtos** do cabeçalho (versão desktop e móvel); a versão anterior dizia "0 formulários", o que estava errado. Em 10/12 também removi dois links de toalhas excluídas da lista do atacado.
- **Sitemap (verificado):** agora tem 28 URLs de produto e categoria (não mais "40 endereços").
- **Item 3 do Campo 1 da 5ª (identidade):** o dono não enviou documento; a informação dele não pode aparecer como enviada. Confirmar o que foi colado na 5ª antes de repetir a afirmação.

## Pendências que bloqueiam o envio (marcadas em [PENDENTE]):
- [PENDENTE] alna.cc sem resolução DNS (não resolve agora). Corrigir na Hostnet e reverificar com DNS público e `curl` antes de citar o domínio.
- [PENDENTE] Logs do Cloudflare de 08/10/2026 03:27 (queda, 5xx, bloqueio ou limitação). Sem acesso até agora; sem isso não afirmamos a causa.
- [PENDENTE] Confirmação do dono sobre a tela "Conferir problemas" (verificação de 08/10), que pode exigir nova verificação ou pedido de reanálise, conforme a tela do Google.
- [PENDENTE] Nova informação concreta. O Google pede informação nova; sem ela, a recusa se repete. Regra do STATUS: não antes de 7 dias desde o último envio (09/12).

## Campo: o que o Google indicou
A página de destino `https://store.alna.sale/atacado` (Grupo de recursos 1 da campanha Alna | Utilidades Domésticas) foi indicada como inacessível ou com problema, na verificação de 08/10/2026 03:27.

## Fatos verificados em 10/12/2026 (com prova no painel)
- `https://store.alna.sale/atacado` responde 200 para navegador comum, AdsBot-Google, AdsBot-Google-Mobile e Googlebot, em 0,1 a 0,4 s (medição repetida).
- O HTML inicial da página já traz título, oferta (5% acima de R$ 250, frete grátis acima de R$ 150), formas de pagamento, a seção "Quem somos" e o CNPJ da empresa, sem depender de script.
- O HTML inicial não tem formulário nem campo de senha.
- `https://store.alna.sale/robots.txt` libera o site inteiro, exceto `/admin/`.
- Os 40 endereços do sitemap respondem 200; rotas inexistentes respondem 404.
- `https://alna.sale` e `https://www.alna.sale` respondem 200; `https://alnacommerce.com` faz 301 para `https://alna.sale/`.

## Não verificado (não afirmar)
- A causa da verificação de 08/10/2026 03:27.
- Se houve queda, erro 5xx ou limitação de taxa naquele horário.
- Regras de firewall ou desafio do Cloudflare (não consultadas no painel).
- Que a tela "Conferir problemas" já reflete a correção (o Google não reverificou).

## Correções aplicadas
- Nenhuma nesta data. Ver as recomendações abaixo, que dependem de decisão do dono.

## Monitoramento
- Cron `keep-warm-atacado` (verificação a cada 5 minutos, registrada em `docs/DECISOES.md` desde 08/10): conferir se segue ativo antes de citar.

## Recomendações ao dono (nenhuma aplicada sem o "ok")
1. Hostnet: pedir a restauração do registro A de `alna.cc` e `www.alna.cc` (hoje sem resposta DNS) e o redirecionamento 301 para `https://alna.sale/`.
2. Páginas de produto inexistentes respondem 200 com "Produto não encontrado" (erro suave). Podem ser marcadas como 404 real. É uma alteração de código pequena, a ser avaliada.
