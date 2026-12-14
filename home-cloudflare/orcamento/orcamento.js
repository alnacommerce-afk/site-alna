/* Formulário de orçamento de alna.sale/orcamento. Script simples, sem framework, carregado com defer.
   Regras iguais às de src/lib/orcamento/validacao.ts da loja (a função submit-quote revalida no servidor).
   O catálogo só é buscado quando a seção do formulário chega à tela, para não pesar na primeira dobra. */
(function () {
  var U = 'https://ogxsdptftgxrujkfscvi.supabase.co';
  var K = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9neHNkcHRmdGd4cnVqa2ZzY3ZpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODg5ODE2NTgsImV4cCI6MjEwNDU1NzY1OH0.eC3EFZat4294qTfiggxwbxCyKzGLSTaJjoT284EwRM4';
  var H = { apikey: K, Authorization: 'Bearer ' + K };
  var SEL_KEY = 'orc_selecao';
  var ERRO_PADRAO = 'Não foi possível enviar agora. Seus dados continuam preenchidos; tente de novo.';

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function dig(x) { return String(x || '').replace(/\D/g, ''); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function maskTel(v) {
    var d = dig(v).slice(0, 11);
    if (d.length <= 2) return d.length ? '(' + d : '';
    if (d.length <= 6) return '(' + d.slice(0, 2) + ') ' + d.slice(2);
    if (d.length <= 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
  }
  function maskCep(v) {
    var d = dig(v).slice(0, 8);
    return d.length > 5 ? d.slice(0, 5) + '-' + d.slice(5) : d;
  }
  function fmtCep(v) { var d = dig(v); return d.length === 8 ? d.slice(0, 5) + '-' + d.slice(5) : v; }
  function fmtTel(v) {
    var d = dig(v);
    if (d.length === 11) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 7) + '-' + d.slice(7);
    if (d.length === 10) return '(' + d.slice(0, 2) + ') ' + d.slice(2, 6) + '-' + d.slice(6);
    return v;
  }
  function telOk(v) { return /^[1-9][1-9]\d{8,9}$/.test(dig(v)); }
  function emailOk(v) { var e = v.trim(); return e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e); }
  function cepOk(v) { return dig(v).length === 8; }
  function qtdOk(v) { var n = parseInt(v, 10); if (!isFinite(n) || n < 1) return 1; return Math.min(n, 9999); }
  function brl(c) { return 'R$ ' + (c / 100).toFixed(2).replace('.', ','); }

  var campos = {
    nome: $('#f-nome'), cidade: $('#f-cidade'), uf: $('#f-uf'), cep: $('#f-cep'),
    telefone: $('#f-telefone'), email: $('#f-email'), obs: $('#f-obs')
  };
  var btnEnviar = $('#btn-enviar');
  var listaResumo = $('#resumo-lista');
  var ajuda = $('#ajuda');
  var pop = $('#pop');
  var selecao = {}; // productId -> { title, qty }
  var catalogo = null; // lista de categorias já montada
  var rotulos = { nome: 'nome', cidade: 'cidade', uf: 'UF', cep: 'CEP', telefone: 'telefone', email: 'e-mail' };

  function dados() {
    return {
      nome: campos.nome.value, cidade: campos.cidade.value, uf: campos.uf.value,
      cep: campos.cep.value, telefone: campos.telefone.value, email: campos.email.value,
      obs: campos.obs.value
    };
  }

  function pendencias() {
    var d = dados(), falta = [];
    if (d.nome.trim().length < 3) falta.push('nome completo');
    if (d.cidade.trim().length < 2) falta.push('cidade');
    if (!d.uf) falta.push('UF');
    if (!cepOk(d.cep)) falta.push('CEP');
    if (!telOk(d.telefone)) falta.push('telefone com DDD');
    if (!emailOk(d.email)) falta.push('e-mail');
    if (Object.keys(selecao).length < 1) falta.push('pelo menos 1 produto selecionado');
    return falta;
  }

  function mensagemCampo(nome) {
    var d = dados();
    if (nome === 'nome' && d.nome.trim().length < 3) return 'Informe o nome completo.';
    if (nome === 'cidade' && d.cidade.trim().length < 2) return 'Informe a cidade.';
    if (nome === 'uf' && !d.uf) return 'Escolha a UF.';
    if (nome === 'cep' && !cepOk(d.cep)) return 'O CEP tem 8 números.';
    if (nome === 'telefone' && !telOk(d.telefone)) return 'Informe o DDD e o número.';
    if (nome === 'email' && !emailOk(d.email)) return 'Confira o e-mail.';
    return '';
  }

  function mostrarErroCampo(nome) {
    var el = $('[data-erro="' + nome + '"]');
    if (el) el.textContent = mensagemCampo(nome);
  }

  function atualizarResumo() {
    var ids = Object.keys(selecao);
    if (!ids.length) {
      listaResumo.innerHTML = '<li class="vazio" style="border:0">Nenhum produto selecionado ainda.</li>';
    } else {
      listaResumo.innerHTML = ids.map(function (id) {
        return '<li><span>' + esc(selecao[id].title) + '</span><strong>× ' + selecao[id].qty + '</strong></li>';
      }).join('');
    }
    var falta = pendencias();
    btnEnviar.disabled = falta.length > 0;
    ajuda.className = 'ajuda' + (falta.length ? '' : ' ok');
    ajuda.textContent = falta.length ? 'Falta: ' + falta.join(', ') + '.' : 'Tudo certo. Confira as informações antes de enviar.';
    try { sessionStorage.setItem(SEL_KEY, JSON.stringify(selecao)); } catch (e) { /* armazenamento indisponível */ }
  }

  function marcarProduto(id, titulo, botao, linha) {
    if (selecao[id]) {
      delete selecao[id];
      linha.classList.remove('sel');
      botao.setAttribute('aria-pressed', 'false');
      botao.querySelector('.tk').textContent = '+';
      var q = linha.querySelector('.qtd');
      if (q) q.remove();
    } else {
      selecao[id] = { title: titulo, qty: 1 };
      linha.classList.add('sel');
      botao.setAttribute('aria-pressed', 'true');
      botao.querySelector('.tk').textContent = '✓';
      var input = document.createElement('input');
      input.type = 'number'; input.min = '1'; input.max = '9999'; input.step = '1';
      input.value = '1'; input.className = 'qtd'; input.setAttribute('aria-label', 'Quantidade de ' + titulo);
      input.addEventListener('change', function () {
        selecao[id].qty = qtdOk(input.value);
        input.value = selecao[id].qty;
        atualizarResumo();
      });
      linha.appendChild(input);
    }
    atualizarResumo();
  }

  function montarCatalogo(categorias) {
    var box = $('#catalogo');
    box.innerHTML = '';
    if (!categorias.length) {
      box.innerHTML = '<p class="carregando">Nenhum produto disponível para orçamento agora. Fale com a gente pelo e-mail contato@alna.sale.</p>';
      return;
    }
    categorias.forEach(function (cat, i) {
      var item = document.createElement('div');
      item.className = 'acc-item';
      var panelId = 'painel-' + i;
      item.innerHTML =
        '<button class="acc-btn" type="button" aria-expanded="false" aria-controls="' + panelId + '">' +
        '<span>' + esc(cat.name) + ' <span class="n">(' + cat.produtos.length + ')</span></span>' +
        '<svg class="ic chev" aria-hidden="true"><use href="#i-chev"/></svg></button>' +
        '<div class="acc-panel" id="' + panelId + '" hidden><div class="prods"></div></div>';
      var botao = item.querySelector('.acc-btn');
      var painel = item.querySelector('.acc-panel');
      var grade = item.querySelector('.prods');
      var preenchido = false;
      botao.addEventListener('click', function () {
        var abrir = painel.hidden;
        // uma categoria aberta por vez
        $$('.acc-panel', box).forEach(function (p) { p.hidden = true; });
        $$('.acc-btn', box).forEach(function (b) { b.setAttribute('aria-expanded', 'false'); });
        if (abrir) {
          painel.hidden = false;
          botao.setAttribute('aria-expanded', 'true');
          if (!preenchido) {
            preenchido = true;
            cat.produtos.forEach(function (p) { grade.appendChild(montarProduto(p)); });
          }
        }
      });
      box.appendChild(item);
    });
  }

  function montarProduto(p) {
    var linha = document.createElement('div');
    linha.className = 'prod' + (selecao[p.id] ? ' sel' : '');
    var img = document.createElement('img');
    img.className = 'th'; img.width = 52; img.height = 52; img.loading = 'lazy'; img.decoding = 'async';
    img.alt = ''; if (p.imageUrl) img.src = p.imageUrl;
    var botao = document.createElement('button');
    botao.type = 'button'; botao.className = 'tt';
    botao.setAttribute('aria-pressed', selecao[p.id] ? 'true' : 'false');
    botao.innerHTML = '<span class="tk">' + (selecao[p.id] ? '✓' : '+') + '</span> ' + esc(p.title);
    botao.querySelector('.tk').style.cssText = 'display:inline-flex;margin-right:.4rem';
    linha.appendChild(img);
    linha.appendChild(botao);
    botao.addEventListener('click', function () { marcarProduto(p.id, p.title, botao, linha); });
    if (selecao[p.id]) {
      var input = document.createElement('input');
      input.type = 'number'; input.min = '1'; input.max = '9999'; input.step = '1';
      input.value = String(selecao[p.id].qty); input.className = 'qtd';
      input.setAttribute('aria-label', 'Quantidade de ' + p.title);
      input.addEventListener('change', function () {
        selecao[p.id].qty = qtdOk(input.value); input.value = selecao[p.id].qty; atualizarResumo();
      });
      linha.appendChild(input);
    }
    return linha;
  }

  function carregarCatalogo() {
    if (catalogo) return;
    catalogo = true;
    Promise.all([
      fetch(U + '/rest/v1/categories?select=id,name,slug,position&order=position.asc', { headers: H }).then(function (r) { if (!r.ok) throw r; return r.json(); }),
      fetch(U + '/rest/v1/products?select=id,title,category_id,product_images(storage_path,position)&status=eq.published&order=title.asc', { headers: H }).then(function (r) { if (!r.ok) throw r; return r.json(); })
    ]).then(function (res) {
      var cats = res[0] || [], prods = res[1] || [];
      var porCat = {}, idsValidos = {};
      prods.forEach(function (p) {
        if (!p.category_id) return;
        var imgs = (p.product_images || []).slice().sort(function (a, b) { return a.position - b.position; });
        var caminho = imgs.length ? imgs[0].storage_path : null;
        var url = caminho ? U + '/storage/v1/object/public/product-media/' + caminho.split('/').map(encodeURIComponent).join('/') : null;
        idsValidos[p.id] = true;
        (porCat[p.category_id] = porCat[p.category_id] || []).push({ id: p.id, title: p.title, imageUrl: url });
      });
      // remove da seleção o que saiu do catálogo
      Object.keys(selecao).forEach(function (id) { if (!idsValidos[id]) delete selecao[id]; });
      var lista = cats.map(function (c) {
        return { id: c.id, name: c.name, produtos: porCat[c.id] || [] };
      }).filter(function (c) { return c.produtos.length > 0; });
      montarCatalogo(lista);
      atualizarResumo();
    }).catch(function () {
      catalogo = null;
      $('#catalogo').innerHTML = '<p class="carregando">Não foi possível carregar os produtos agora. Atualize a página ou escreva para contato@alna.sale.</p>';
    });
  }

  // Pronto: frete a partir da configuração da loja (sem valor escrito à mão).
  fetch(U + '/rest/v1/site_settings?id=eq.default&select=free_shipping_threshold_cents', { headers: { apikey: K, Accept: 'application/json' } })
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (rows) {
      var c = rows && rows[0] && rows[0].free_shipping_threshold_cents;
      if (typeof c === 'number' && c > 0) {
        var el = $('[data-frete]');
        if (el) el.textContent = 'Frete grátis a partir de ' + brl(c);
      }
    }).catch(function () { /* fica o texto genérico */ });

  // Máscaras e validação enquanto digita
  campos.cep.addEventListener('input', function () { campos.cep.value = maskCep(campos.cep.value); atualizarResumo(); });
  campos.telefone.addEventListener('input', function () { campos.telefone.value = maskTel(campos.telefone.value); atualizarResumo(); });
  ['nome', 'cidade', 'uf', 'cep', 'telefone', 'email'].forEach(function (n) {
    campos[n].addEventListener('input', atualizarResumo);
    campos[n].addEventListener('change', atualizarResumo);
    campos[n].addEventListener('blur', function () { mostrarErroCampo(n); });
  });
  campos.obs.addEventListener('input', atualizarResumo);

  // Restaura a seleção salva na sessão (produtos são revalidados ao carregar o catálogo)
  try {
    var salvo = JSON.parse(sessionStorage.getItem(SEL_KEY) || '{}');
    if (salvo && typeof salvo === 'object') selecao = salvo;
  } catch (e) { selecao = {}; }
  atualizarResumo();

  // Catálogo só quando a seção do formulário aparece
  var secao = $('#formulario');
  if ('IntersectionObserver' in window) {
    var obs = new IntersectionObserver(function (entradas) {
      if (entradas.some(function (e) { return e.isIntersecting; })) { obs.disconnect(); carregarCatalogo(); }
    }, { rootMargin: '200px 0px' });
    obs.observe(secao);
  } else {
    carregarCatalogo();
  }

  // Popup
  function painel(id) {
    ['pop-confirma', 'pop-enviando', 'pop-ok', 'pop-erro'].forEach(function (x) { $('#' + x).hidden = x !== id; });
  }
  function abrirConfirmacao() {
    var d = dados();
    var itens = Object.keys(selecao).map(function (id) {
      return '<li>' + esc(selecao[id].title) + ' × ' + selecao[id].qty + '</li>';
    }).join('');
    $('#pop-dados').innerHTML =
      '<dt>Nome</dt><dd>' + esc(d.nome.trim()) + '</dd>' +
      '<dt>Telefone</dt><dd>' + esc(fmtTel(d.telefone)) + '</dd>' +
      '<dt>E-mail</dt><dd>' + esc(d.email.trim()) + '</dd>' +
      '<dt>Cidade/UF/CEP</dt><dd>' + esc(d.cidade.trim()) + '/' + esc(d.uf) + ' · CEP ' + esc(fmtCep(d.cep)) + '</dd>' +
      (d.obs.trim() ? '<dt>Observações</dt><dd>' + esc(d.obs.trim()) + '</dd>' : '') +
      '<dt>Produtos (' + Object.keys(selecao).length + ')</dt><dd><ul>' + itens + '</ul></dd>';
    painel('pop-confirma');
    if (pop.showModal) pop.showModal(); else pop.setAttribute('open', '');
  }

  var ultimoCorpo = null;
  function enviar() {
    var d = dados();
    ultimoCorpo = {
      nome: d.nome.trim(), telefone: dig(d.telefone), email: d.email.trim(), cidade: d.cidade.trim(),
      uf: d.uf, cep: dig(d.cep), observacoes: d.obs.trim(), website: $('#f-website').value,
      itens: Object.keys(selecao).map(function (id) { return { product_id: id, quantidade: qtdOk(selecao[id].qty) }; })
    };
    painel('pop-enviando');
    fetch(U + '/functions/v1/submit-quote', {
      method: 'POST',
      headers: { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json' },
      body: JSON.stringify(ultimoCorpo)
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, j: j }; });
    }).then(function (res) {
      if (res.ok && res.j && res.j.ok) {
        try { window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: 'orcamento_enviado' }); } catch (e) { /* sem analytics */ }
        try { sessionStorage.removeItem(SEL_KEY); } catch (e) { /* ignora */ }
        painel('pop-ok');
      } else {
        $('#pop-erro-msg').textContent = (res.j && res.j.erro) || ERRO_PADRAO;
        painel('pop-erro');
      }
    }).catch(function () {
      $('#pop-erro-msg').textContent = ERRO_PADRAO;
      painel('pop-erro');
    });
  }

  btnEnviar.addEventListener('click', function () { if (!btnEnviar.disabled) abrirConfirmacao(); });
  $('#orc-form').addEventListener('submit', function (e) { e.preventDefault(); if (!btnEnviar.disabled) abrirConfirmacao(); });
  pop.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-acao]');
    if (!b) return;
    var acao = b.getAttribute('data-acao');
    if (acao === 'editar') pop.close();
    else if (acao === 'enviar') enviar();
    else if (acao === 'fechar') window.location.href = 'https://alna.sale/';
  });
})();
