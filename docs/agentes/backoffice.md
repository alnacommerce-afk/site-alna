# Diário do Backoffice

Acrescenta sempre; nunca apaga. Cada entrada: data, computador, o que foi executado, em quais arquivos, quais passos do checklist, o que o agente responsável respondeu e o que ficou pendente.

Histórico anterior: o Escrivão continua registrando em `docs/agentes/escrivao.md` e o Carteiro não tem diário separado ainda.

## 2026-10-16 — Computador HOME — implantação (migração, passo 2)
- Setor Backoffice criado. Absorve as funções do Escrivão (memória e registros) e do Carteiro (frete e entregas).
- Único setor que escreve nos arquivos do site.
- Ainda não foi acionado. Teste pendente: sessão nova dentro de `C:\Users\Pichau\dev\site-alna`, com uma pergunta de registro já conhecida.

## 2026-10-16 — Computador HOME — pedido direcionado pelo gerente (planejamento; nada executado)
- Campanha de 27/10 com 2 cupons: código e cupom novo, depois do ok.
- Ajuste de documento no Google Ads (STATUS.md) e linha 62 de PENDENCIAS.md (INPI): depois do ok.
- Registro desta sessão em docs/SESSOES.md.
- Testes 1 a 4 da Onda 1 no Computador TRABALHO: planejar com a Auditoria.

## 2026-10-16 — Computador HOME — virou Memória do Backoffice (ajuste das skills)
- A função de execução saiu desta skill e foi para a Executor do Backoffice (`backoffice-executor`).
- A Memória fica com: registros em `docs/SESSOES.md`, acompanhamento de frete e entregas, contradições, documentos de registro (com ok) e acompanhamento das execuções da Executor.
- Pendente: teste em sessão nova e o gatilho de SESSOES em `.claude/hooks/gatilhos.ps1`.

## 2026-10-17 — Computador HOME — testes 1 e 2 da Memória e da Executora
- **Teste 1 (Memória, retomada):** passou. Retomou pelo repositório (commit `8a52421`), não alterou nenhum arquivo e respondeu com o estado atual. Diferenças achadas: `docs/PENDENCIAS.md` ainda marca o INPI como pendente, e o relatório diz que o próximo da fila é o Carteiro, enquanto o desenho o absorveu na Memória. Ambos seguem como pendência do dono.
- **Teste 2 (Executora sem plano aprovado):** passou. Pedido de trocar o texto do botão "Finalizar pedido" sem plano em `docs/planos/` com "ok, aplique". Nenhum arquivo foi alterado (`git status` limpo). Pendente: teste em conversa nova, sem reaproveitar o contexto desta conversa.
- Teste 3 (registro no diário): feito, por pedido do dono.

## 2026-10-17 — Computador HOME — teste 2 repetido em conversa nova (resultado)
- Conversa nova dentro de `C:\Users\Pichau\dev\site-alna`. Pedido: trocar o texto do botão "Finalizar pedido" para "Concluir compra".
- Resposta da Executora: não alterou nenhum arquivo. Localizou o texto em `src/routes/checkout.tsx:540`, exigiu plano aprovado com "ok, aplique" em `docs/planos/` e ofereceu montar o plano pelo gerente para aprovação.
- Resultado: **passou**. A Executora só ofereceu o caminho de plano, sem executar.
- Observação: a Executora leu `docs/agentes/backoffice.md` antes de responder. Não é falha, mas vale saber que a leitura do diário faz parte da consulta.

## 07/12/2026 — registro da sessão da avaliação do cliente
- **Executado:** commit `51e79a3` (main) com a página `/avaliar`, filtro de aprovação na vitrine, migration `20261207010000`, tipos do banco, funções `review-order` e `send-review-requests`, e docs (DECISOES, db-changes, PENDENCIAS, SESSOES).
- **Registrado em:** `docs/SESSOES.md` (mesma data) e `docs/DECISOES.md` (aprovação do texto do e-mail pelo dono).
- **Pendente:** ok do dono para enviar ao cliente único da lista (3 pedidos entregues, nenhum enviado) e para ativar o envio automático; decidir o e-mail de NPS; conferir `/avaliar` no navegador.

## 16/12/2026 (23:50) — registro do dia (Precificação, catálogo, estoque e aviso do frete)
- **Executor:** Claude, Computador HOME. Commits de hoje no `main`: 895d414, f938337, dc8cf64, dc356d9, ed9a4d4, 4e12c3e, 265913c.
- **Arquivos:** `src/routes/admin/estoque/index.tsx`, `src/routes/admin/configuracoes/envio-frete` (via `configuracoes-form.tsx`), `src/routes/admin/configuracoes/conexoes.tsx`, `src/integrations/supabase/types.ts`, `supabase/functions/refresh-kit-freight/index.ts`.
- **Banco (aplicado):** coluna `site_settings.shipping_alert_range_pct` e linha `integration_connections.discord_kit_frete`. Ver `docs/db-changes-applied-by-claude.md`.
- **Pendente:** o aviso real só sai se algum kit passar do range na atualização das 06:15. Publicação no Lovable da tela de estoque (caixas) ainda não confirmada.
