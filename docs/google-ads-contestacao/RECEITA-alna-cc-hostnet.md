# Receita: restaurar alna.cc na Hostnet (levantada em 10/12/2026)

## O que foi medido hoje (10/12/2026)
- Zona de `alna.cc` (servidores de nomes nsa1 a nsa6.hostnet.com.br):
  - **Sem registro A** para `alna.cc`. **Sem registro A** para `www.alna.cc` (resposta NXDOMAIN).
  - MX: `10 smtpzin1.f1.k8.com.br` (manter).
  - TXT (SPF): `v=spf1 a:mxz.f1.k8.com.br -all` (manter).
  - Sem AAAA.
- Os três IPs que hospedavam o site (medidos em 05/11) **ainda respondem** para `Host: alna.cc`:
  - 104.156.247.183, 108.61.89.136 e 45.55.107.236.
  - Respondem 301 para `https://www.alna.cc/` e apresentam certificado válido para `alna.cc` e `*.alna.cc` até 17/01/2027.
- Com `Host: www.alna.cc`, esses mesmos IPs respondem **301 para `https://congelado.k8.com.br/`**, outro site. Por isso o www não cai em alna.sale.
- 187.73.33.31 (era o www em 05/11) responde 403 e certificado de `*.f1.k8.com.br`: não usar.
- Destino: `alna.sale` responde 200 (Cloudflare).

## Receita (o que mudar)

### 1. Zona DNS de alna.cc (Hostnet)
| Tipo | Nome | Valor | TTL |
|---|---|---|---|
| A | `@` (alna.cc) | 104.156.247.183 | 3600 |
| A | `@` (alna.cc) | 108.61.89.136 | 3600 |
| A | `@` (alna.cc) | 45.55.107.236 | 3600 |
| A | `www` | 104.156.247.183 | 3600 |
| A | `www` | 108.61.89.136 | 3600 |
| A | `www` | 45.55.107.236 | 3600 |

- TTL 3600 é uma escolha minha, não um dado da Hostnet.
- Não alterar MX nem TXT.
- **Não confirmado:** que esses três IPs continuam sendo os da hospedagem atual. Confirmar com a Hostnet antes de criar.

### 2. Redirecionamento 301 (no servidor do alna.cc, não no DNS)
- `alna.cc` e `www.alna.cc` → `https://alna.sale/` (um único salto), código 301.
- Forma mais segura: regra `.htaccess` na pasta do site alna.cc (a pasta deve ser confirmada no painel):

```
RewriteEngine On
RewriteCond %{HTTP_HOST} ^(www\.)?alna\.cc$ [NC]
RewriteRule ^(.*)$ https://alna.sale/$1 [L,R=301]
```

- Se o site alna.cc for WordPress, o WordPress pode sobrescrever o `.htaccess` ao salvar permalinks: ver com a Hostnet.
- Alternativa: no painel, Site > Redirecionamentos (ver abaixo).

### 3. Onde ler / quem faz
- **Tabela de DNS** no painel: Site > Tabela de DNS. Segundo a Central de Ajuda, hoje é só visualização e a edição "em breve"; a alteração pode ser pedida ao HelpDesk ([fonte](https://ajuda.hostnet.com.br/dns/)).
- **Redirecionamentos** no painel: Site > Redirecionamentos > Novo redirecionamento. A ajuda não diz se é 301 ou 302; confirmar antes de depender para SEO ([fonte](https://ajuda.hostnet.com.br/redirecionamento-de-dominios-e-subdominios/)).
- **Redirecionamento 301 via .htaccess**: [fonte](https://ajuda.hostnet.com.br/htaccess/) e [fonte](https://ajuda.hostnet.com.br/scripts-para-redirecionamento-de-url/).
- Os artigos têm entre 900 e 1270 dias: os caminhos do painel podem ter mudado.

### 4. Perguntas para a Hostnet (HelpDesk)
1. Quais IPs estão hoje configurados para `alna.cc` e `www.alna.cc` na hospedagem?
2. Por que `www.alna.cc` redireciona para `congelado.k8.com.br`? Trocar para `https://alna.sale/`.
3. Restaurar os registros A acima (ou confirmar que a zona deve ser editada pelo HelpDesk).
4. Confirmar que o certificado de `alna.cc` e `*.alna.cc` será renovado antes de 17/01/2027.

## Verificação depois da correção
```
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" http://alna.cc/
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" https://alna.cc/
curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" https://www.alna.cc/
```
Esperado: 301 para `https://alna.sale/` nos três casos. Conferir também DNS público: `nslookup alna.cc 8.8.8.8`.
