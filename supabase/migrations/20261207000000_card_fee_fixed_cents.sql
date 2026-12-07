-- Cobertura de taxa em R$ por unidade (substitui o % de cartão na precificação).
-- Padrão R$ 1,00 (100 centavos) para todas as variações; o dono ajusta produto a produto na precificação.
-- O preço de venda passa a embutir este valor; no checkout, o "Desconto da loja" = cobertura − taxa real da Asaas.
ALTER TABLE public.product_variants
  ADD COLUMN IF NOT EXISTS card_fee_fixed_cents integer NOT NULL DEFAULT 100 CHECK (card_fee_fixed_cents >= 0);

-- Dois números por pedido, para o financeiro: quanto de cobertura entrou no preço e quanto virou desconto da loja.
ALTER TABLE public.order_payment_snapshot
  ADD COLUMN IF NOT EXISTS coverage_cents integer,
  ADD COLUMN IF NOT EXISTS store_discount_cents integer;
