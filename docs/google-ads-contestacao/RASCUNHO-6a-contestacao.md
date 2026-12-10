# RASCUNHO — 6ª contestação (NÃO ENVIADO; aguarda aprovação do dono)

Status: rascunho preparado em 10/12/2026 pelo Jurídico. **Não enviar.** Só uma contestação por vez; sem fato novo, o Google recusa de novo (5ª recusada em 10/12, ID 6453492924).

Pendências que bloqueiam o envio (marcadas em [PENDENTE]):
- [PENDENTE] alna.cc sem registro DNS (zona da Hostnet). Corrigir na Hostnet e reverificar com DNS público e `curl` antes de citar o domínio.
- [PENDENTE] Logs do Cloudflare de 08/10/2026 03:27 (queda, 5xx, bloqueio ou limitação). Sem acesso até agora; sem isso não afirmamos a causa.
- [PENDENTE] Confirmação do dono sobre a tela "Conferir problemas" (verificação de 08/10), que pode exigir nova verificação ou pedido de reanálise, conforme a tela do Google.
- [PENDENTE] Texto do e-mail/tela de recusa da 5ª (ID 6453492924) para citar exatamente o que o Google disse.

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
