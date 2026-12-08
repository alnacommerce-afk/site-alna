-- Avaliações ligadas ao pedido (pedido entregue) e aprovação pelo dono.
-- Já aplicada em produção. Avaliações antigas (sem pedido) ficam aprovadas para não sumirem da vitrine.

alter table public.product_reviews
  add column if not exists order_id uuid references public.orders(id) on delete set null,
  add column if not exists approved boolean not null default false;

update public.product_reviews set approved = true where order_id is null;

create unique index if not exists product_reviews_order_product_uniq
  on public.product_reviews (order_id, product_id)
  where order_id is not null;

alter table public.orders
  add column if not exists review_request_sent_at timestamptz;

insert into public.email_templates (id, subject, html_body)
values (
  'review_request',
  'Como foi sua compra, {{nome}}? Conte para a gente',
  '<p>Oi, {{nome}}! Seu pedido <strong>#{{pedido_curto}}</strong> chegou. Esperamos que você tenha gostado.</p><p>Leva menos de 1 minuto avaliar o que você comprou. Seu comentário ajuda outras pessoas a comprar com segurança.</p><p><a href="{{link_avaliar}}" style="display:inline-block;background:#15803d;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;">Avaliar minha compra</a></p><p>Obrigado por comprar na ALNA!</p>'
)
on conflict do nothing;
