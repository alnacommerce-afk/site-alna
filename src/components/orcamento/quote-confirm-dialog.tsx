import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  type DadosOrcamento,
  formatarCepExibicao,
  formatarTelefoneExibicao,
} from "@/lib/orcamento/validacao";

export type EnvioStatus = "editando" | "enviando" | "ok" | "erro";

type ItemResumo = { id: string; title: string; quantidade: number };

type Props = {
  open: boolean;
  status: EnvioStatus;
  erro: string;
  dados: DadosOrcamento;
  itens: ItemResumo[];
  onEditar: () => void;
  onEnviar: () => void;
  onFechar: () => void;
};

export function QuoteConfirmDialog({
  open,
  status,
  erro,
  dados,
  itens,
  onEditar,
  onEnviar,
  onFechar,
}: Props) {
  const enviando = status === "enviando";

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        // Enquanto envia, o popup não fecha (evita enviar duas vezes ou perder a resposta).
        if (!next && !enviando) {
          if (status === "ok") onFechar();
          else onEditar();
        }
      }}
    >
      <DialogContent className="max-h-[90vh] w-[calc(100vw-2rem)] max-w-md overflow-y-auto bg-white text-[#12294f]">
        {status === "ok" ? (
          <>
            <DialogHeader>
              <DialogTitle className="text-lg">Orçamento recebido</DialogTitle>
              <DialogDescription className="pt-2 text-base text-[#12294f]">
                Obrigado pelo envio, nosso time vai analisar e entrar em contato o mais breve
                possível.
              </DialogDescription>
            </DialogHeader>
            <Button
              type="button"
              onClick={onFechar}
              className="mt-4 h-12 w-full bg-[#15803d] text-base font-bold text-white hover:bg-[#15803d]/90"
            >
              Fechar
            </Button>
          </>
        ) : status === "erro" ? (
          <>
            <DialogHeader>
              <DialogTitle className="text-lg">Não foi possível enviar</DialogTitle>
              <DialogDescription className="pt-2 text-base text-[#12294f]">
                {erro}
              </DialogDescription>
            </DialogHeader>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <Button
                type="button"
                variant="outline"
                onClick={onEditar}
                className="h-12 border-[#12294f]/30 text-base text-[#12294f]"
              >
                Editar
              </Button>
              <Button
                type="button"
                onClick={onEnviar}
                className="h-12 bg-[#15803d] text-base font-bold text-white hover:bg-[#15803d]/90"
              >
                Tentar de novo
              </Button>
            </div>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="text-lg">Confirma as informações?</DialogTitle>
              <DialogDescription className="sr-only">
                Confira os dados antes de enviar.
              </DialogDescription>
            </DialogHeader>
            <dl className="mt-2 space-y-2 text-sm">
              <Linha rotulo="Nome" valor={dados.nome.trim()} />
              <Linha rotulo="Telefone" valor={formatarTelefoneExibicao(dados.telefone)} />
              <Linha rotulo="E-mail" valor={dados.email.trim()} />
              <Linha
                rotulo="Cidade/UF/CEP"
                valor={`${dados.cidade.trim()}/${dados.uf} · CEP ${formatarCepExibicao(dados.cep)}`}
              />
              {dados.observacoes.trim() ? (
                <Linha rotulo="Observações" valor={dados.observacoes.trim()} />
              ) : null}
            </dl>
            <div className="mt-3">
              <p className="text-sm font-semibold">Produtos ({itens.length})</p>
              <ul className="mt-1 max-h-40 space-y-1 overflow-y-auto text-sm">
                {itens.map((item) => (
                  <li key={item.id} className="flex justify-between gap-3">
                    <span className="min-w-0 flex-1">{item.title}</span>
                    <span className="shrink-0 text-[#12294f]/70">× {item.quantidade}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              <Button
                type="button"
                variant="outline"
                onClick={onEditar}
                disabled={enviando}
                className="h-12 border-[#12294f]/30 text-base text-[#12294f]"
              >
                Editar
              </Button>
              <Button
                type="button"
                onClick={onEnviar}
                disabled={enviando}
                className="h-12 bg-[#15803d] text-base font-bold text-white hover:bg-[#15803d]/90"
              >
                {enviando ? "Enviando…" : "Enviar"}
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Linha({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="flex flex-col gap-0.5 sm:flex-row sm:gap-3">
      <dt className="w-32 shrink-0 font-semibold">{rotulo}</dt>
      <dd className="min-w-0 break-words">{valor}</dd>
    </div>
  );
}
