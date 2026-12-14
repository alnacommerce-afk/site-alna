// Regras do formulário de orçamento (/orcamento). Funções puras: a mesma regra roda no navegador
// (feedback imediato) e na função submit-quote (validação final). Nada aqui depende do React.

export const UFS = [
  "AC",
  "AL",
  "AP",
  "AM",
  "BA",
  "CE",
  "DF",
  "ES",
  "GO",
  "MA",
  "MT",
  "MS",
  "MG",
  "PA",
  "PB",
  "PR",
  "PE",
  "PI",
  "RJ",
  "RN",
  "RS",
  "RO",
  "RR",
  "SC",
  "SP",
  "SE",
  "TO",
] as const;

export type DadosOrcamento = {
  nome: string;
  telefone: string;
  email: string;
  cidade: string;
  uf: string;
  cep: string;
  observacoes: string;
};

export const DADOS_VAZIOS: DadosOrcamento = {
  nome: "",
  telefone: "",
  email: "",
  cidade: "",
  uf: "",
  cep: "",
  observacoes: "",
};

/** Só dígitos. */
export function somenteDigitos(valor: string): string {
  return valor.replace(/\D/g, "");
}

/** "51994911125" → "(51) 99491-1125". Aceita fixo (10 dígitos) e celular (11). */
export function maskTelefone(valor: string): string {
  const d = somenteDigitos(valor).slice(0, 11);
  if (d.length <= 2) return d.length ? `(${d}` : "";
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/** "88352553" → "88352-553". */
export function maskCep(valor: string): string {
  const d = somenteDigitos(valor).slice(0, 8);
  return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d;
}

/**
 * Exibição para leitura (e-mail, popup, Admin). Não altera o valor salvo no banco.
 * CEP: "88352553" → "88352-553". Telefone: 11 dígitos → "(51) 99491-1125"; 10 → "(51) 3333-4444".
 * Se o valor não tiver o tamanho esperado, volta como foi digitado.
 */
export function formatarCepExibicao(valor: string): string {
  const d = somenteDigitos(valor);
  return d.length === 8 ? `${d.slice(0, 5)}-${d.slice(5)}` : valor;
}

export function formatarTelefoneExibicao(valor: string): string {
  const d = somenteDigitos(valor);
  if (d.length === 11) return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  if (d.length === 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return valor;
}

export function telefoneValido(valor: string): boolean {
  return /^[1-9][1-9]\d{8,9}$/.test(somenteDigitos(valor));
}

export function emailValido(valor: string): boolean {
  const e = valor.trim();
  return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e);
}

export function cepValido(valor: string): boolean {
  return somenteDigitos(valor).length === 8;
}

/**
 * Lista, em português, o que ainda falta para o botão "Enviar orçamento" habilitar.
 * Vazia = pode enviar. A ordem segue a ordem do formulário.
 */
export function pendenciasOrcamento(dados: DadosOrcamento, produtosSelecionados: number): string[] {
  const falta: string[] = [];
  if (dados.nome.trim().length < 3) falta.push("nome completo");
  if (!dados.cidade.trim() || dados.cidade.trim().length < 2) falta.push("cidade");
  if (!dados.uf) falta.push("UF");
  if (!cepValido(dados.cep)) falta.push("CEP");
  if (!telefoneValido(dados.telefone)) falta.push("telefone com DDD");
  if (!emailValido(dados.email)) falta.push("e-mail");
  if (produtosSelecionados < 1) falta.push("pelo menos 1 produto selecionado");
  return falta;
}

/** Quantidade digitada: inteiro entre 1 e 9999. Vazio ou inválido vira 1. */
export function quantidadeValida(valor: string | number): number {
  const n = typeof valor === "number" ? valor : Number.parseInt(valor, 10);
  if (!Number.isFinite(n) || n < 1) return 1;
  return Math.min(Math.floor(n), 9999);
}
