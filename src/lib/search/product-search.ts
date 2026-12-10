// Busca interna da loja. Módulo puro (sem React nem banco), usado pelo cabeçalho e pela página /loja.
//
// Para cada produto são indexados: título, nome de cada variação (inclusive a primária que agrupa as
// secundárias), SKU de produto e de variação, slug, palavras-chave e sinônimos cadastrados.
// Regras:
// - Sem acento e sem maiúsculas: "salmao" acha "Salmão", "BANHAO" acha "Banhão".
// - Parcial: "collor" acha "Collore". Erro de uma letra só em termos com 5+ letras: "colore" acha "Collore".
// - Cada palavra digitada precisa casar com alguma parte do produto (ex.: "toalha azul").
// - Variação só conta se for comprável (folha, com preço válido, custo e estoque). Assim, nenhum
//   produto sem venda possível aparece como comprável nem é achado por uma variação esgotada.
// - Um produto aparece uma única vez. Se a busca casou com uma variação comprável, ela é indicada.
// - O título tem prioridade na ordenação.

export type SearchVariantRow = {
  id: string;
  name: string | null;
  sku: string | null;
  parent_variant_id: string | null;
  price_cents: number | null;
  cost_cents: number | null;
  stock_quantity: number | null;
};

export type SearchProductRow = {
  id: string;
  title: string;
  slug: string;
  seo_keywords?: string | string[] | null;
  focus_keyword?: string | null;
  product_images?: { storage_path: string; position: number }[] | null;
  product_variants?: SearchVariantRow[] | null;
};

export type SearchEntry = {
  id: string;
  title: string;
  slug: string;
  thumbnailPath: string | null;
  priceCents: number;
  /** Nome da variação comprável que casou com a busca (quando faz sentido indicar). */
  fields: { kind: FieldKind; text: string; words: string[] }[];
  /** Variações compráveis, para indicar a que casou. */
  buyableVariants: { id: string; name: string; words: string[] }[];
  titleNorm: string;
};

export type SearchHit = { id: string; score: number; matchedVariant: string | null };

type FieldKind = "title" | "variant" | "keyword" | "code";
const WEIGHT: Record<FieldKind, number> = { title: 3, variant: 2, keyword: 2, code: 1 };

export function normalizeText(value: string | null | undefined): string {
  return (value ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

export function splitWords(value: string | null | undefined): string[] {
  return normalizeText(value)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur: number[] = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j]! + 1, cur[j - 1]! + 1, prev[j - 1]! + cost);
    }
    prev = cur;
  }
  return prev[b.length]!;
}

/** Uma palavra digitada casa com uma palavra do produto? */
export function wordMatches(token: string, word: string): boolean {
  // Termos curtos (ex.: "G", "P", "1") só casam a palavra inteira, senão "g" acharia tudo com G.
  if (token.length <= 2) return word === token;
  if (word.startsWith(token)) return true;
  if (token.length >= 5) {
    if (levenshtein(token, word) <= 1) return true;
    if (levenshtein(token, word.slice(0, token.length)) <= 1) return true;
  }
  return false;
}

function bestFieldWeight(token: string, fields: SearchEntry["fields"]): number {
  let best = 0;
  for (const field of fields) {
    if (WEIGHT[field.kind] <= best) continue;
    if (field.words.some((w) => wordMatches(token, w))) best = WEIGHT[field.kind];
  }
  return best;
}

function isBuyable(v: SearchVariantRow, parentIds: Set<string>): boolean {
  return (
    !parentIds.has(v.id) &&
    Number(v.price_cents) > 0 &&
    v.cost_cents != null &&
    Number(v.stock_quantity) > 0
  );
}

/** Monta o índice a partir das linhas do banco. Produto sem variação comprável fica de fora. */
export function buildSearchIndex(rows: SearchProductRow[]): SearchEntry[] {
  const entries: SearchEntry[] = [];
  for (const p of rows) {
    const variants = p.product_variants ?? [];
    const parentIds = new Set(
      variants.map((v) => v.parent_variant_id).filter((x): x is string => Boolean(x)),
    );
    const buyable = variants.filter((v) => isBuyable(v, parentIds));
    if (buyable.length === 0) continue;

    const fields: SearchEntry["fields"] = [];
    const add = (kind: FieldKind, text: string | null | undefined) => {
      const words = splitWords(text);
      if (words.length) fields.push({ kind, text: text ?? "", words });
    };

    add("title", p.title);
    add("code", p.slug);
    add("keyword", p.focus_keyword);
    const keywords = Array.isArray(p.seo_keywords)
      ? p.seo_keywords
      : String(p.seo_keywords ?? "").split(/[,;]/);
    for (const k of keywords) add("keyword", k);
    for (const v of variants) {
      const isParent = parentIds.has(v.id);
      if (isParent || isBuyable(v, parentIds)) add("variant", v.name);
      if (isParent || isBuyable(v, parentIds)) add("code", v.sku);
    }

    const images = [...(p.product_images ?? [])].sort((a, b) => a.position - b.position);
    const cheapest = Math.min(...buyable.map((v) => Number(v.price_cents)));

    entries.push({
      id: p.id,
      title: p.title,
      slug: p.slug,
      thumbnailPath: images[0]?.storage_path ?? null,
      priceCents: cheapest,
      fields,
      buyableVariants: buyable
        .filter((v) => splitWords(v.name).length > 0)
        .map((v) => ({ id: v.id, name: (v.name ?? "").trim(), words: splitWords(v.name) })),
      titleNorm: normalizeText(p.title),
    });
  }
  return entries;
}

/** Busca no índice. Retorna os produtos em ordem de relevância, cada um uma única vez. */
export function searchProducts(index: SearchEntry[], query: string): SearchHit[] {
  const tokens = splitWords(query);
  if (tokens.length === 0) return [];
  const phrase = normalizeText(query).trim();

  const hits: { hit: SearchHit; order: number }[] = [];
  index.forEach((entry, order) => {
    let score = 0;
    const titleMissing: string[] = [];
    for (const token of tokens) {
      const weight = bestFieldWeight(token, entry.fields);
      if (weight === 0) return;
      score += weight;
      if (
        !entry.fields.some((f) => f.kind === "title" && f.words.some((w) => wordMatches(token, w)))
      ) {
        titleMissing.push(token);
      }
    }
    if (phrase && entry.titleNorm.includes(phrase)) score += 4;

    // Indica a variação só quando ela é a razão do resultado: termos que o título não cobre.
    let matchedVariant: string | null = null;
    if (titleMissing.length > 0) {
      const variant = entry.buyableVariants.find((v) =>
        titleMissing.every((t) => v.words.some((w) => wordMatches(t, w))),
      );
      matchedVariant = variant?.name ?? null;
    }

    hits.push({ hit: { id: entry.id, score, matchedVariant }, order });
  });

  return hits.sort((a, b) => b.hit.score - a.hit.score || a.order - b.order).map((h) => h.hit);
}
