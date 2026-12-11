// Dados de checkout que o cliente já digitou. Regra (pedido do dono, 10/12/2026): um visitante novo
// nunca vê CEP ou endereço preenchidos. Por isso há duas gavetas:
// - rascunho (sessionStorage): o que foi digitado nesta sessão (produto, carrinho, checkout). Some ao fechar a aba.
// - após pedido concluído (localStorage): nome, CPF, contato e endereço só depois de um pedido real deste navegador.
// A versão antiga guardava tudo no localStorage e podia manter um CEP de teste; essa chave é apagada na leitura.
export type SavedCheckoutInfo = {
  name: string;
  cpf: string;
  email: string;
  phone: string;
  zip: string;
  // CEP a que street/number/complement/... pertencem. A página do produto e o carrinho gravam só o
  // `zip`; sem isto, um CEP novo ficaria colado no endereço de uma compra anterior.
  addressZip: string;
  street: string;
  number: string;
  complement: string;
  neighborhood: string;
  city: string;
  state: string;
  // Forma de pagamento escolhida (Pix ou cartão). Fica guardada para não voltar ao Pix na página seguinte.
  paymentMethod: "pix" | "cartao";
};

const DRAFT_KEY = "alna_checkout_draft";
const AFTER_ORDER_KEY = "alna_customer_after_order";
const LEGACY_KEY = "alna_checkout_info";

function readJson(storage: Storage | undefined, key: string): Partial<SavedCheckoutInfo> {
  try {
    const raw = storage?.getItem(key);
    return raw ? (JSON.parse(raw) as Partial<SavedCheckoutInfo>) : {};
  } catch {
    return {};
  }
}

function writeJson(storage: Storage | undefined, key: string, value: object) {
  try {
    storage?.setItem(key, JSON.stringify(value));
  } catch {
    // ignore write failures (private browsing, quota, etc.)
  }
}

function localStore(): Storage | undefined {
  return typeof window === "undefined" ? undefined : window.localStorage;
}

function sessionStore(): Storage | undefined {
  return typeof window === "undefined" ? undefined : window.sessionStorage;
}

/** Remove a chave antiga, que podia manter dados digitados em teste como se fossem do cliente. */
function purgeLegacy() {
  try {
    localStore()?.removeItem(LEGACY_KEY);
  } catch {
    // ignore
  }
}

export function getSavedCheckoutInfo(): Partial<SavedCheckoutInfo> {
  purgeLegacy();
  // O rascunho desta sessão vence o que veio de um pedido anterior.
  return { ...readJson(localStore(), AFTER_ORDER_KEY), ...readJson(sessionStore(), DRAFT_KEY) };
}

/** Digitação na sessão atual (CEP, e-mail, etc.). Não sobrevive ao fechar a aba. */
export function saveCheckoutInfo(patch: Partial<SavedCheckoutInfo>) {
  const draft = readJson(sessionStore(), DRAFT_KEY);
  writeJson(sessionStore(), DRAFT_KEY, { ...draft, ...patch });
}

/** Chamar só depois de um pedido concluído: guarda os dados para a próxima compra deste cliente neste navegador. */
export function saveCompletedOrderInfo(patch: Partial<SavedCheckoutInfo>) {
  const existing = readJson(localStore(), AFTER_ORDER_KEY);
  writeJson(localStore(), AFTER_ORDER_KEY, { ...existing, ...patch });
}
