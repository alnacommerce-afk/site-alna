// Busca interna da loja. Módulo puro (sem React nem banco), usado pelo cabeçalho, pela página /loja,
// pela grade e pela página do produto (preço).
import { kitDisplay } from "../variant-kits.ts";
//
// Para cada produto são indexados: título, nome de cada variação (inclusive a primária que agrupa as
// secundárias), SKU de produto e de variação, slug, palavras-chave e sinônimos cadastrados.
// Regras:
// - Sem acento e sem maiúsculas: "salmao" acha "Salmão", "BANHAO" acha "Banhão".
// - Termo exato (ou início de palavra) tem prioridade. Se algum produto casa com todos os termos
//   exatamente, os parecidos (erro de uma letra) saem da lista: "banhao" não traz "banho" genérico.
// - Parcial: "collor" acha "Collore". Erro de uma letra só em termos com 5+ letras: "colore" acha "Collore".
// - Cada palavra digitada precisa casar com alguma parte do produto (ex.: "toalha azul").
// - Variação só conta se for comprável (folha, com preço válido, custo e estoque). Assim, nenhum
//   produto sem venda possível aparece como comprável nem é achado por uma variação esgotada.
// - Preço: sempre a variação comprável mais barata (cheapestBuyable). A grade, as sugestões e os
//   relacionados usam a mesma função, para não mostrar números diferentes.
// - Um produto aparece uma única vez. Se a busca casou com uma linha, variação ou SKU que o título não
//   cobre, isso é indicado (matchedLabel).
// - O título tem prioridade na ordenação.

export type SearchVariantRow = {
  id: string;
  name: string | null;
  sku: string | null;
  parent_variant_id: string | null;
  price_cents: number | null;
  cost_cents: number | null;
  stock_quantity: number | null;
  /** Foto própria da variação (caminho no bucket product-media). Vazio = usa a foto do produto. */
  cover_image_path?: string | null;
  /** Kit (várias unidades da variação base): não é motivo de busca nem tem foto própria. */
  kit_of_variant_id?: string | null;
  kit_units?: number | null;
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

export type MatchKind = "variant" | "line";

export type SearchEntry = {
  id: string;
  title: string;
  slug: string;
  thumbnailPath: string | null;
  priceCents: number;
  /** Há variação comprável mais cara que o preço exibido ("a partir de"). */
  pricier: boolean;
  fields: { kind: FieldKind; text: string; words: string[] }[];
  /** Nomes que podem ser indicados como motivo do resultado: linha (primária) e variações compráveis. */
  candidates: {
    id: string | null;
    name: string;
    kind: MatchKind;
    words: string[];
    coverPath: string | null;
    priceCents: number | null;
  }[];
  titleNorm: string;
};

export type SearchHit = {
  id: string;
  score: number;
  matchedVariant: string | null;
  matchedKind: MatchKind | null;
  /** Variação comprável que casou (para abrir o produto já com ela selecionada). */
  matchedVariantId: string | null;
  /** Foto da variação que casou; null = usar a foto principal do produto. */
  matchedImagePath: string | null;
  /** Preço da variação que casou (o card mostra o preço dela). */
  matchedPriceCents: number | null;
  /** Sem variação que casou: o preço é o mais barato do produto, e pode haver opções mais caras ("a partir de"). */
  pricier: boolean;
};

type FieldKind = "title" | "variant" | "keyword" | "code";
const WEIGHT: Record<FieldKind, number> = { title: 3, variant: 2, keyword: 2, code: 1 };

export function normalizeText(value: string | null | undefined): string {
  return (value ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
}

/** Forma básica da palavra: tira plural (s) e a vogal final de gênero (o/a). "branco" e "branca" viram "branc". */
function stemWord(word: string): string {
  let s = word;
  if (s.length > 4 && s.endsWith("s")) s = s.slice(0, -1);
  if (s.length > 3 && (s.endsWith("o") || s.endsWith("a"))) s = s.slice(0, -1);
  return s;
}

export function splitWords(value: string | null | undefined): string[] {
  return normalizeText(value)
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .map(stemWord);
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

/** Termo casa a palavra exatamente, ou a palavra começa com o termo (ex.: "collor" → "collore"). */
function exactMatch(token: string, word: string): boolean {
  // Termos curtos (ex.: "G", "P", "1") só casam a palavra inteira, senão "g" acharia tudo com G.
  if (token.length <= 2) return word === token;
  return word.startsWith(token);
}

/** Uma palavra digitada casa com uma palavra do produto? (exato, ou erro de uma letra em termo de 5+) */
export function wordMatches(token: string, word: string): boolean {
  if (exactMatch(token, word)) return true;
  if (token.length < 5) return false;
  return levenshtein(token, word) <= 1 || levenshtein(token, word.slice(0, token.length)) <= 1;
}

function bestFieldWeight(token: string, fields: SearchEntry["fields"], exact: boolean): number {
  let best = 0;
  for (const field of fields) {
    if (WEIGHT[field.kind] <= best) continue;
    const ok = exact
      ? field.words.some((w) => exactMatch(token, w))
      : field.words.some((w) => wordMatches(token, w));
    if (ok) best = WEIGHT[field.kind];
  }
  return best;
}

function parentIdsOf(variants: SearchVariantRow[]): Set<string> {
  return new Set(variants.map((v) => v.parent_variant_id).filter((x): x is string => Boolean(x)));
}

/** Variação-folha que o cliente pode comprar agora: preço válido, custo preenchido e estoque. */
export function isBuyableVariant(v: SearchVariantRow, parentIds: Set<string>): boolean {
  return (
    !parentIds.has(v.id) &&
    Number(v.price_cents) > 0 &&
    v.cost_cents != null &&
    Number(v.stock_quantity) > 0
  );
}

/**
 * Fonte única do preço mostrado (grade, sugestões, relacionados): a variação comprável mais barata.
 * Devolve null se o produto não tem nenhuma variação comprável.
 */
export function cheapestBuyable<T extends SearchVariantRow>(variants: T[]): T | null {
  const parentIds = parentIdsOf(variants);
  let best: T | null = null;
  for (const v of variants) {
    if (!isBuyableVariant(v, parentIds)) continue;
    if (!best || Number(v.price_cents) < Number(best.price_cents)) best = v;
  }
  return best;
}

/**
 * "A partir de": true quando o preço exibido é o da variação comprável mais barata e existe outra
 * variação comprável mais cara (inclusive kit). Com uma única opção de preço, não há "a partir de".
 */
/** Menor preço por unidade entre os kits compráveis do produto (ex.: 817 = R$ 8,17); null se não há kit. */
export function cheapestKitUnitCents<T extends SearchVariantRow>(variants: T[]): number | null {
  const parentIds = parentIdsOf(variants);
  const kitRows = variants.map((v) => ({
    id: v.id,
    price_cents: Number(v.price_cents ?? 0),
    kit_of_variant_id: v.kit_of_variant_id ?? null,
    kit_units: v.kit_units ?? null,
  }));
  let best: number | null = null;
  variants.forEach((v, i) => {
    const row = kitRows[i];
    if (!row || !v.kit_of_variant_id || !isBuyableVariant(v, parentIds)) return;
    // Só kit mais barato por unidade que o avulso entra no selo (regra de 21/12/2026).
    const view = kitDisplay(row, kitRows, null);
    if (view && view.mode === "per_unit" && (best === null || view.unitCents < best)) best = view.unitCents;
  });
  return best;
}

export function hasPricierBuyable<T extends SearchVariantRow>(variants: T[]): boolean {
  const best = cheapestBuyable(variants);
  if (!best) return false;
  const parentIds = parentIdsOf(variants);
  return variants.some(
    (v) => isBuyableVariant(v, parentIds) && Number(v.price_cents) > Number(best.price_cents),
  );
}

/** Texto curto para indicar o motivo do resultado, ex.: "Linha: Toalha Collore" ou "Variação: Azul". */
export function matchedLabel(hit: {
  matchedVariant: string | null;
  matchedKind: MatchKind | null;
}): string | null {
  if (!hit.matchedVariant) return null;
  return hit.matchedKind === "line"
    ? `Linha: ${hit.matchedVariant}`
    : `Variação: ${hit.matchedVariant}`;
}

/** Dados de exibição do resultado: motivo, variação para abrir já selecionada, foto e preço dela. */
export function matchInfo(hit: SearchHit): {
  label: string | null;
  variantId: string | null;
  imagePath: string | null;
  priceCents: number | null;
} {
  return {
    label: matchedLabel(hit),
    variantId: hit.matchedVariantId,
    imagePath: hit.matchedImagePath,
    priceCents: hit.matchedPriceCents,
  };
}

/** Monta o índice a partir das linhas do banco. Produto sem variação comprável fica de fora. */
export function buildSearchIndex(rows: SearchProductRow[]): SearchEntry[] {
  const entries: SearchEntry[] = [];
  for (const p of rows) {
    const variants = p.product_variants ?? [];
    const parentIds = parentIdsOf(variants);
    const best = cheapestBuyable(variants);
    if (!best) continue;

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
      const buyable = isBuyableVariant(v, parentIds) && !v.kit_of_variant_id;
      if (isParent || buyable) add("variant", v.name);
      if ((isParent || buyable) && v.sku) add("code", v.sku);
    }

    // Linha (primária) vem antes das variações: "collore" indica a linha, não uma cor com SKU TOA_COLLORE_*.
    const lines: SearchEntry["candidates"] = [];
    const leaves: SearchEntry["candidates"] = [];
    for (const v of variants) {
      const name = (v.name ?? "").trim();
      if (!name) continue;
      if (parentIds.has(v.id)) {
        lines.push({
          id: null,
          name,
          kind: "line",
          words: splitWords(name),
          coverPath: null,
          priceCents: null,
        });
      } else if (isBuyableVariant(v, parentIds) && !v.kit_of_variant_id) {
        // Kit fica de fora: a cor "Rosa" deve mostrar a foto e o preço da unidade, não de "Rosa · 5 unid".
        leaves.push({
          id: v.id,
          name,
          kind: "variant",
          words: splitWords(`${name} ${v.sku ?? ""}`),
          coverPath: v.cover_image_path ?? null,
          priceCents: Number(v.price_cents),
        });
      }
    }

    const images = [...(p.product_images ?? [])].sort((a, b) => a.position - b.position);
    entries.push({
      id: p.id,
      title: p.title,
      slug: p.slug,
      thumbnailPath: images[0]?.storage_path ?? null,
      priceCents: Number(best.price_cents),
      pricier: hasPricierBuyable(variants),
      fields,
      candidates: [...lines, ...leaves].filter((c) => c.words.length > 0),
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

  const rows: { hit: SearchHit; order: number; exact: boolean }[] = [];
  index.forEach((entry, order) => {
    let score = 0;
    let exact = true;
    const titleMissing: string[] = [];
    for (const token of tokens) {
      const weightExact = bestFieldWeight(token, entry.fields, true);
      const weight = weightExact || bestFieldWeight(token, entry.fields, false);
      if (weight === 0) return;
      if (weightExact === 0) exact = false;
      score += weight;
      if (
        !entry.fields.some((f) => f.kind === "title" && f.words.some((w) => wordMatches(token, w)))
      ) {
        titleMissing.push(token);
      }
    }
    if (phrase && entry.titleNorm.includes(phrase)) score += 4;

    // Indica o motivo só quando ele existe: termos que o título não cobre (linha, cor, tamanho ou SKU).
    let matchedVariant: string | null = null;
    let matchedKind: MatchKind | null = null;
    let matchedVariantId: string | null = null;
    let matchedImagePath: string | null = null;
    let matchedPriceCents: number | null = null;
    if (titleMissing.length > 0) {
      const found = entry.candidates.find((c) =>
        titleMissing.every((t) => c.words.some((w) => wordMatches(t, w))),
      );
      if (found) {
        matchedVariant = found.name;
        matchedKind = found.kind;
        matchedVariantId = found.id;
        matchedImagePath = found.coverPath;
        matchedPriceCents = found.priceCents;
      }
    }

    rows.push({
      hit: {
        id: entry.id,
        score,
        matchedVariant,
        matchedKind,
        matchedVariantId,
        matchedImagePath,
        matchedPriceCents,
        pricier: entry.pricier,
      },
      order,
      exact,
    });
  });

  // Se algum produto casa com todos os termos exatamente, os que só casam de forma parecida saem.
  const anyExact = rows.some((r) => r.exact);
  const kept = anyExact ? rows.filter((r) => r.exact) : rows;
  return kept.sort((a, b) => b.hit.score - a.hit.score || a.order - b.order).map((r) => r.hit);
}
