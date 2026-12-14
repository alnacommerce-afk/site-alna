import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DADOS_VAZIOS,
  cepValido,
  formatarCepExibicao,
  formatarTelefoneExibicao,
  emailValido,
  maskCep,
  maskTelefone,
  pendenciasOrcamento,
  quantidadeValida,
  telefoneValido,
} from "./validacao.ts";

test("telefone: mascara celular e fixo, limita a 11 dígitos", () => {
  assert.equal(maskTelefone("51994911125"), "(51) 99491-1125");
  assert.equal(maskTelefone("5133334444"), "(51) 3333-4444");
  assert.equal(maskTelefone("519949111259999"), "(51) 99491-1125");
  assert.equal(maskTelefone("5"), "(5");
  assert.equal(maskTelefone(""), "");
});

test("telefone válido exige DDD (11 a 99) e 10 ou 11 dígitos", () => {
  assert.equal(telefoneValido("(51) 99491-1125"), true);
  assert.equal(telefoneValido("(51) 3333-4444"), true);
  assert.equal(telefoneValido("(01) 99491-1125"), false, "DDD que começa com 0");
  assert.equal(telefoneValido("(51) 9949-112"), false, "curto demais");
  assert.equal(telefoneValido(""), false);
});

test("exibição: CEP vira XXXXX-XXX e telefone vira (XX) 9XXXX-XXXX ou (XX) XXXX-XXXX", () => {
  assert.equal(formatarCepExibicao("88352553"), "88352-553");
  assert.equal(formatarCepExibicao("88352-553"), "88352-553");
  assert.equal(formatarCepExibicao("8835"), "8835", "incompleto volta como foi");
  assert.equal(formatarTelefoneExibicao("51994911125"), "(51) 99491-1125");
  assert.equal(formatarTelefoneExibicao("(51) 99491-1125"), "(51) 99491-1125");
  assert.equal(formatarTelefoneExibicao("5133334444"), "(51) 3333-4444");
  assert.equal(formatarTelefoneExibicao("519949"), "519949", "incompleto volta como foi");
});

test("CEP: máscara e validade de 8 dígitos", () => {
  assert.equal(maskCep("88352553"), "88352-553");
  assert.equal(maskCep("8835"), "8835");
  assert.equal(cepValido("88352-553"), true);
  assert.equal(cepValido("88352-55"), false);
});

test("e-mail: formato básico", () => {
  assert.equal(emailValido("cliente@loja.com.br"), true);
  assert.equal(emailValido("cliente@loja"), false);
  assert.equal(emailValido("cliente loja@x.com"), false);
  assert.equal(emailValido(""), false);
});

test("pendências: formulário vazio lista tudo, inclusive produto", () => {
  assert.deepEqual(pendenciasOrcamento(DADOS_VAZIOS, 0), [
    "nome completo",
    "cidade",
    "UF",
    "CEP",
    "telefone com DDD",
    "e-mail",
    "pelo menos 1 produto selecionado",
  ]);
});

test("pendências: com tudo válido e 1 produto, nada falta", () => {
  const dados = {
    ...DADOS_VAZIOS,
    nome: "Maria Silva",
    cidade: "Brusque",
    uf: "SC",
    cep: "88352-553",
    telefone: "(51) 99491-1125",
    email: "maria@exemplo.com",
  };
  assert.deepEqual(pendenciasOrcamento(dados, 1), []);
  assert.deepEqual(pendenciasOrcamento(dados, 0), ["pelo menos 1 produto selecionado"]);
});

test("quantidade: inteiro de 1 a 9999; vazio ou inválido vira 1", () => {
  assert.equal(quantidadeValida(""), 1);
  assert.equal(quantidadeValida("0"), 1);
  assert.equal(quantidadeValida("-4"), 1);
  assert.equal(quantidadeValida("12"), 12);
  assert.equal(quantidadeValida(7.9), 7);
  assert.equal(quantidadeValida("99999"), 9999);
});
