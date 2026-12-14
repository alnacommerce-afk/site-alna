import { useState } from "react";
import { ChevronDown, Minus } from "lucide-react";

import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useCatalogoOrcamento } from "@/lib/orcamento/catalogo";
import {
  DADOS_VAZIOS,
  UFS,
  type DadosOrcamento,
  maskCep,
  maskTelefone,
  pendenciasOrcamento,
  quantidadeValida,
  somenteDigitos,
} from "@/lib/orcamento/validacao";
import { QuoteConfirmDialog, type EnvioStatus } from "@/components/orcamento/quote-confirm-dialog";

type ItemSelecionado = { title: string; imageUrl: string | null; quantidade: string };

const ERRO_PADRAO =
  "Não foi possível enviar agora. Seus dados continuam preenchidos; tente de novo.";

const inputClass =
  "mt-1 w-full rounded-md border border-[#12294f]/20 bg-white px-3 py-2.5 text-base text-[#12294f] outline-none focus:border-[#15803d] focus:ring-2 focus:ring-[#15803d]/20";

async function mensagemDeErro(error: unknown): Promise<string> {
  // Erros da função (400/429/500) trazem a mensagem em JSON no corpo da resposta.
  try {
    const context = (error as { context?: Response }).context;
    const json = (await context?.json()) as { erro?: string } | undefined;
    if (json?.erro) return json.erro;
  } catch {
    // sem corpo legível: usa a mensagem padrão
  }
  return ERRO_PADRAO;
}

export function QuoteForm() {
  const catalogo = useCatalogoOrcamento();
  const [dados, setDados] = useState<DadosOrcamento>(DADOS_VAZIOS);
  const [website, setWebsite] = useState(""); // honeypot: campo escondido, humano não preenche
  const [selecionados, setSelecionados] = useState<Record<string, ItemSelecionado>>({});
  const [aberta, setAberta] = useState<string | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [envio, setEnvio] = useState<EnvioStatus>("editando");
  const [erroEnvio, setErroEnvio] = useState<string>(ERRO_PADRAO);

  const itens = Object.entries(selecionados);
  const pendencias = pendenciasOrcamento(dados, itens.length);
  const podeEnviar = pendencias.length === 0;

  const set = <K extends keyof DadosOrcamento>(campo: K, valor: DadosOrcamento[K]) =>
    setDados((d) => ({ ...d, [campo]: valor }));

  function alternar(produto: { id: string; title: string; imageUrl: string | null }) {
    setSelecionados((atual) => {
      const proximo = { ...atual };
      if (proximo[produto.id]) delete proximo[produto.id];
      else
        proximo[produto.id] = { title: produto.title, imageUrl: produto.imageUrl, quantidade: "1" };
      return proximo;
    });
  }

  function mudarQuantidade(id: string, valor: string) {
    setSelecionados((atual) =>
      atual[id] ? { ...atual, [id]: { ...atual[id], quantidade: valor } } : atual,
    );
  }

  function abrirConfirmacao() {
    if (!podeEnviar) return;
    setEnvio("editando");
    setConfirmando(true);
  }

  async function enviar() {
    setEnvio("enviando");
    const body = {
      nome: dados.nome.trim(),
      telefone: somenteDigitos(dados.telefone),
      email: dados.email.trim(),
      cidade: dados.cidade.trim(),
      uf: dados.uf,
      cep: somenteDigitos(dados.cep),
      observacoes: dados.observacoes.trim(),
      website,
      itens: itens.map(([product_id, s]) => ({
        product_id,
        quantidade: quantidadeValida(s.quantidade),
      })),
    };
    try {
      const { data, error } = await supabase.functions.invoke("submit-quote", { body });
      if (error) {
        setErroEnvio(await mensagemDeErro(error));
        setEnvio("erro");
        return;
      }
      if (data?.ok) {
        // Medição: só o fato de o envio ter sido concluído. Nenhum dado pessoal.
        const w = window as unknown as { dataLayer?: unknown[] };
        w.dataLayer?.push({ event: "orcamento_enviado" });
        setEnvio("ok");
        return;
      }
      setErroEnvio((data as { erro?: string } | null)?.erro || ERRO_PADRAO);
      setEnvio("erro");
    } catch {
      setErroEnvio(ERRO_PADRAO);
      setEnvio("erro");
    }
  }

  const resumoProdutos = itens.map(([id, s]) => ({
    id,
    title: s.title,
    quantidade: quantidadeValida(s.quantidade),
  }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        abrirConfirmacao();
      }}
      noValidate
      className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start"
    >
      {/* Campo escondido para robôs. Fica fora da tela e fora da leitura de leitores de tela. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Site
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(e) => setWebsite(e.target.value)}
          />
        </label>
      </div>

      <div className="space-y-8">
        <fieldset className="space-y-4">
          <legend className="text-lg font-bold text-[#12294f]">1. Seus dados</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="text-sm font-semibold text-[#12294f]">Nome completo *</span>
              <input
                className={inputClass}
                value={dados.nome}
                onChange={(e) => set("nome", e.target.value)}
                autoComplete="name"
                maxLength={120}
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-[#12294f]">Cidade *</span>
              <input
                className={inputClass}
                value={dados.cidade}
                onChange={(e) => set("cidade", e.target.value)}
                autoComplete="address-level2"
                maxLength={80}
              />
            </label>
            <div className="grid grid-cols-[90px_1fr] gap-4">
              <label className="block">
                <span className="text-sm font-semibold text-[#12294f]">UF *</span>
                <select
                  className={inputClass}
                  value={dados.uf}
                  onChange={(e) => set("uf", e.target.value)}
                  autoComplete="address-level1"
                >
                  <option value="">—</option>
                  {UFS.map((uf) => (
                    <option key={uf} value={uf}>
                      {uf}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-sm font-semibold text-[#12294f]">CEP *</span>
                <input
                  className={inputClass}
                  inputMode="numeric"
                  autoComplete="postal-code"
                  placeholder="00000-000"
                  value={dados.cep}
                  onChange={(e) => set("cep", maskCep(e.target.value))}
                />
              </label>
            </div>
            <label className="block">
              <span className="text-sm font-semibold text-[#12294f]">Telefone com DDD *</span>
              <input
                className={inputClass}
                inputMode="tel"
                autoComplete="tel"
                placeholder="(51) 99999-9999"
                value={dados.telefone}
                onChange={(e) => set("telefone", maskTelefone(e.target.value))}
              />
            </label>
            <label className="block">
              <span className="text-sm font-semibold text-[#12294f]">E-mail *</span>
              <input
                className={inputClass}
                type="email"
                inputMode="email"
                autoComplete="email"
                value={dados.email}
                onChange={(e) => set("email", e.target.value)}
              />
            </label>
            <label className="block sm:col-span-2">
              <span className="text-sm font-semibold text-[#12294f]">Observações (opcional)</span>
              <textarea
                className={`${inputClass} min-h-[88px]`}
                maxLength={1000}
                value={dados.observacoes}
                onChange={(e) => set("observacoes", e.target.value)}
                placeholder="Ex.: uso em restaurante, prazo desejado, dúvidas sobre algum item"
              />
            </label>
          </div>
        </fieldset>

        <section className="space-y-3" aria-labelledby="titulo-produtos">
          <h2 id="titulo-produtos" className="text-lg font-bold text-[#12294f]">
            2. Escolha os produtos
          </h2>
          <p className="text-sm text-[#12294f]/75">
            Toque no produto para selecionar e informe a quantidade estimada. Abra uma categoria por
            vez.
          </p>

          {catalogo.isLoading ? (
            <p className="text-sm text-[#12294f]/70">Carregando produtos…</p>
          ) : null}
          {catalogo.isError ? (
            <p className="text-sm text-red-700">
              Não foi possível carregar os produtos. Atualize a página.
            </p>
          ) : null}

          <div className="space-y-2">
            {(catalogo.data ?? []).map((cat) => {
              const open = aberta === cat.id;
              const qtdNaCategoria = cat.produtos.filter((p) => selecionados[p.id]).length;
              const painelId = `painel-${cat.id}`;
              return (
                <div
                  key={cat.id}
                  className="overflow-hidden rounded-lg border border-[#12294f]/15 bg-white"
                >
                  <button
                    type="button"
                    aria-expanded={open}
                    aria-controls={painelId}
                    onClick={() => setAberta(open ? null : cat.id)}
                    className="flex min-h-[52px] w-full items-center justify-between gap-3 px-4 py-3 text-left font-semibold text-[#12294f] transition-colors hover:bg-[#12294f]/[0.03]"
                  >
                    <span>
                      {cat.name}{" "}
                      <span className="font-normal text-[#12294f]/60">({cat.produtos.length})</span>
                    </span>
                    <span className="flex items-center gap-2">
                      {qtdNaCategoria > 0 ? (
                        <span className="rounded-full bg-[#15803d] px-2 py-0.5 text-xs text-white">
                          {qtdNaCategoria} selecionado{qtdNaCategoria > 1 ? "s" : ""}
                        </span>
                      ) : null}
                      <ChevronDown
                        aria-hidden="true"
                        className={`h-5 w-5 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
                      />
                    </span>
                  </button>
                  <div
                    id={painelId}
                    inert={!open}
                    className="grid transition-[grid-template-rows,opacity] duration-300 ease-out"
                    style={{ gridTemplateRows: open ? "1fr" : "0fr", opacity: open ? 1 : 0 }}
                  >
                    <div className="overflow-hidden">
                      <ul className="grid gap-2 bg-gradient-to-b from-[#12294f]/[0.08] via-[#12294f]/[0.02] to-white p-3">
                        {cat.produtos.map((p) => {
                          const sel = selecionados[p.id];
                          return (
                            <li
                              key={p.id}
                              className={`rounded-md border bg-white p-2 transition-colors ${
                                sel ? "border-[#15803d]" : "border-[#12294f]/10"
                              }`}
                            >
                              <div className="flex items-center gap-3">
                                <button
                                  type="button"
                                  aria-pressed={!!sel}
                                  onClick={() => alternar(p)}
                                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                                >
                                  {p.imageUrl ? (
                                    <img
                                      src={p.imageUrl}
                                      alt=""
                                      loading="lazy"
                                      width={56}
                                      height={56}
                                      className="h-14 w-14 shrink-0 rounded bg-neutral-100 object-cover"
                                    />
                                  ) : (
                                    <span className="h-14 w-14 shrink-0 rounded bg-neutral-100" />
                                  )}
                                  <span className="min-w-0 flex-1 text-sm font-medium text-[#12294f]">
                                    {p.title}
                                  </span>
                                  <span
                                    aria-hidden="true"
                                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border-2 text-xs font-bold ${
                                      sel
                                        ? "border-[#15803d] bg-[#15803d] text-white"
                                        : "border-[#12294f]/30 text-transparent"
                                    }`}
                                  >
                                    ✓
                                  </span>
                                </button>
                              </div>
                              {sel ? (
                                <label className="mt-2 flex items-center justify-end gap-2 text-sm text-[#12294f]">
                                  <span>Quantidade estimada</span>
                                  <input
                                    type="number"
                                    inputMode="numeric"
                                    min={1}
                                    max={9999}
                                    value={sel.quantidade}
                                    onChange={(e) => mudarQuantidade(p.id, e.target.value)}
                                    onBlur={(e) =>
                                      mudarQuantidade(
                                        p.id,
                                        String(quantidadeValida(e.target.value)),
                                      )
                                    }
                                    className="w-24 rounded-md border border-[#12294f]/20 px-2 py-1.5 text-right text-base outline-none focus:border-[#15803d]"
                                  />
                                </label>
                              ) : null}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      <aside className="space-y-4 lg:sticky lg:top-24" aria-label="Resumo do orçamento">
        <div className="rounded-lg border border-[#12294f]/15 bg-white p-4">
          <h2 className="text-base font-bold text-[#12294f]">Seu orçamento</h2>
          {resumoProdutos.length === 0 ? (
            <p className="mt-2 text-sm text-[#12294f]/70">Nenhum produto selecionado ainda.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {resumoProdutos.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-2 text-sm text-[#12294f]"
                >
                  <span className="min-w-0 flex-1">
                    {item.title} <span className="text-[#12294f]/60">× {item.quantidade}</span>
                  </span>
                  <button
                    type="button"
                    aria-label={`Remover ${item.title}`}
                    onClick={() => alternar({ id: item.id, title: item.title, imageUrl: null })}
                    className="rounded p-1 text-[#12294f]/60 hover:bg-red-50 hover:text-red-700"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <Button
          type="submit"
          disabled={!podeEnviar}
          className="h-12 w-full bg-[#15803d] text-base font-bold text-white hover:bg-[#15803d]/90 disabled:bg-neutral-300 disabled:text-neutral-600"
        >
          Enviar orçamento
        </Button>
        <p className="text-sm text-[#12294f]/80" aria-live="polite">
          {podeEnviar
            ? "Tudo certo. Confira as informações antes de enviar."
            : `Falta: ${pendencias.join(", ")}.`}
        </p>

        <p className="text-xs leading-relaxed text-[#12294f]/65">
          Ao enviar, você autoriza a ALNA a usar seus dados apenas para responder a este orçamento.
          Você não receberá e-mails de marketing.{" "}
          <a href="/politica-de-privacidade" className="underline">
            Veja a Política de Privacidade
          </a>
          .
        </p>
      </aside>

      <QuoteConfirmDialog
        open={confirmando}
        status={envio}
        erro={erroEnvio}
        dados={dados}
        itens={resumoProdutos}
        onEditar={() => setConfirmando(false)}
        onEnviar={enviar}
        onFechar={() => {
          setConfirmando(false);
          if (envio === "ok") window.location.href = "https://alna.sale/";
        }}
      />
    </form>
  );
}
