// Valor mostrado em cada parcela (sem "última de"). Arredonda para cima, em centavos, para o cliente ver um valor
// simples (ex.: 170,96 em 12x = "de R$ 14,25"). O valor realmente cobrado é definido pela Asaas: ela divide o
// `totalValue` e joga a diferença de centavos na última parcela, então a soma cobrada é exatamente o total.
// Este módulo não tem imports de propósito, para ser testado sem o restante do site.
export function installmentDisplayCents(totalCents: number, n: number): number {
  if (n <= 1) return totalCents;
  return Math.ceil(totalCents / n);
}

/** Asaas: parcelas 1..n de `totalCents`; a última recebe o que sobrar (soma sempre igual ao total). */
export function asaasInstallmentAmounts(totalCents: number, n: number): number[] {
  const per = Math.floor(totalCents / n);
  const amounts = Array.from({ length: n - 1 }, () => per);
  amounts.push(totalCents - per * (n - 1));
  return amounts;
}
