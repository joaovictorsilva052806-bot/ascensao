// QA por personas do app Maria Maria (cardapio/maria-maria): 12 clientes/equipe em rodízio, celular real.
// Uso: node qa/maria-personas/runner.js <persona 1-12> <pasta-prints> [URL]   (URL padrão: localhost:8000)
// Roda de hora em hora no Actions (.github/workflows/qa-maria-personas.yml) contra a página publicada.
// Nunca envia nada: todo link wa.me/WhatsApp é interceptado e abortado; o texto do pedido fica só no resultado.json.
// Saída: 0 = limpo · 1 = achado alto/médio · 2 = o roteiro quebrou (seletor mudou: ajuste aqui, não no app).
const { chromium, devices } = require('playwright');
const fs = require('fs');
const P = +process.argv[2], OUT = process.argv[3], BASE = process.argv[4] || 'http://localhost:8000/cardapio/maria-maria/';
fs.mkdirSync(OUT, { recursive: true });
const R = { persona: P, achados: [], passos: [], wa: [], consoleErr: [], tempos: {} };
const ach = (grav, passo, txt) => R.achados.push({ grav, passo, txt });
const passo = t => R.passos.push(t);
const VP = {
  moto: { viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices['Galaxy S8'].userAgent },
  a10: { viewport: { width: 360, height: 760 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices['Galaxy S8'].userAgent },
  ip13: devices['iPhone 13'], se1: { viewport: { width: 320, height: 568 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: devices['iPhone SE'].userAgent },
  se2: devices['iPhone SE'], pixel: devices['Pixel 7'],
};
const PERS = {
  1: ['Dona Cida, 70 anos, Moto antigo, letra grande, CPU lenta', 'moto'],
  2: ['Lucas, 22, com pressa: retirada rápida pelo zap', 'ip13'],
  3: ['Renata, mãe: encomenda de bolo pro Natal (24/12)', 'pixel'],
  4: ['Seu Zé, internet 3G ruim, Galaxy A10', 'a10'],
  5: ['Marta: paga em dinheiro com troco pra R$ 100', 'se2'],
  6: ['Kelly, outro bairro: entrega, taxa e pedido mínimo', 'pixel'],
  7: ['Germano no balcão: cola pedido, aceita, fecha conta', 'a10'],
  8: ['Bernardo, dono: olha o dia e ajusta horário', 'ip13'],
  9: ['Ana, iPhone SE 1ª geração (320 px)', 'se1'],
  10: ['Paulo, cego: leitor de tela e teclado', 'pixel'],
  11: ['Cliente do Café Fiel: confere o cartão', 'se2'],
  12: ['Notívago às 23h40: padaria fechada, pedido agendado', 'ip13'],
};
(async () => {
  const [nome, vp] = PERS[P]; R.nome = nome; R.aparelho = vp;
  const browser = await chromium.launch();
  const opts = { ...VP[vp], locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' };
  const ctx = await browser.newContext(opts);
  await ctx.route('**/*', r => {
    const u = r.request().url();
    if (/wa\.me|whatsapp/i.test(u)) { R.wa.push(decodeURIComponent((u.split('text=')[1] || '').replace(/\+/g, ' '))); return r.abort(); }
    if (u.startsWith('http://localhost') || !BASE.startsWith('http://localhost')) return r.continue();
    return r.abort(); // teste local: externos (fontes) fora, o app tem de aguentar sem eles
  });
  if (P === 12) await ctx.addInitScript(() => { const T = new Date(); T.setHours(23, 40, 0, 0); const off = T - Date.now(); const D = Date; class F extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + off) } static now() { return D.now() + off } } globalThis.Date = F; });
  if (P === 8) await ctx.addInitScript(() => { if (!localStorage.getItem('pad_perfil')) localStorage.setItem('pad_perfil', '"dono"'); }); // 08/12: persona do dono entra com o perfil Dono (celular novo começa como Balcão)
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|net::|fonts\.g/.test(m.text())) R.consoleErr.push(m.text()) });
  page.on('pageerror', e => R.consoleErr.push('pageerror: ' + e.message));
  const cdp = await ctx.newCDPSession(page);
  if (P === 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  if (P === 4) { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 400, downloadThroughput: 50 * 1024, uploadThroughput: 20 * 1024 }); }
  let n = 0; const shot = async t => { n++; await page.screenshot({ path: `${OUT}/${String(n).padStart(2, '0')}-${t}.png` }); };
  const t0 = Date.now();
  const hash = P === 7 ? '#pedidos' : P === 8 ? '#dono' : '';
  await page.goto(BASE + hash, { waitUntil: 'load', timeout: 60000 });
  R.tempos.carregar_ms = Date.now() - t0; passo(`abriu em ${R.tempos.carregar_ms} ms`);
  if (P === 4 && R.tempos.carregar_ms > 8000) ach('média', 'abrir', `Com 3G ruim levou ${(R.tempos.carregar_ms / 1000).toFixed(1)} s para carregar`);
  await page.waitForTimeout(600);
  // checagens gerais de tela
  const geral = async onde => {
    const g = await page.evaluate(() => {
      const W = innerWidth, o = { overflow: document.documentElement.scrollWidth - W, pequenos: [], letra: [], cortados: [] };
      document.querySelectorAll('button,a,select,input,textarea,[role=button]').forEach(e => {
        const r = (e.type==='checkbox'||e.type==='radio')&&e.closest('label') ? e.closest('label').getBoundingClientRect() : e.getBoundingClientRect(); if (!r.width || e.closest('[hidden]') || getComputedStyle(e).visibility === 'hidden') return;
        if (r.height < 36 || r.width < 36) o.pequenos.push(((e.getAttribute('aria-label') || e.textContent || e.id || e.tagName).trim().slice(0, 30)) + ` ${Math.round(r.width)}x${Math.round(r.height)}`);
        const sc = (()=>{let a=e.parentElement;while(a){const ox=getComputedStyle(a).overflowX;if(ox==='auto'||ox==='scroll')return true;a=a.parentElement}return false})(); if (r.right > W + 1 && !sc) o.cortados.push((e.textContent || e.id).trim().slice(0, 30));
      });
      const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let x;
      while ((x = tw.nextNode())) { const el = x.parentElement; if (!x.textContent.trim() || !el || el.closest('[hidden]')) continue; const r = el.getBoundingClientRect(); if (!r.width) continue; const fs = parseFloat(getComputedStyle(el).fontSize); if (fs < 12) o.letra.push(x.textContent.trim().slice(0, 25) + ` ${fs}px`); }
      o.letra = [...new Set(o.letra)].slice(0, 8); o.pequenos = [...new Set(o.pequenos)].slice(0, 10); return o;
    });
    if (g.overflow > 2) ach('alta', onde, `Rolagem lateral: a tela passa ${g.overflow}px da largura`);
    if (g.cortados.length) ach('média', onde, 'Elemento sai da tela: ' + g.cortados.join(' | '));
    if (g.pequenos.length) R.passos.push(`[${onde}] alvos <36px: ` + g.pequenos.join(' | '));
    if (g.letra.length) R.passos.push(`[${onde}] letra <12px: ` + g.letra.join(' | '));
    return g;
  };
  const addItens = async k => { const b = page.locator('#menu .add:not([disabled])'); const c = await b.count(); for (let i = 0; i < Math.min(k, c); i++) await b.nth(i).click(); return c; };
  const enviar = async () => {
    // Onde o cliente para ao rolar: botão logo acima da barra de abas. Nada além da barra pode estar por cima dele.
    const tampa = await page.evaluate(async () => { const s = document.getElementById('send'), nav = document.querySelector('nav.tabs'); const navH = nav ? nav.getBoundingClientRect().height : 0;
      const b0 = s.getBoundingClientRect(); window.scrollBy(0, b0.bottom - (innerHeight - navH) + 4); await new Promise(r => setTimeout(r, 450));
      const b = s.getBoundingClientRect(); const e = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
      return e && !e.closest('#send') && !e.closest('nav.tabs') ? (e.id || e.className || e.tagName) + ': ' + (e.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40) : ''; });
    await page.evaluate(() => document.getElementById('send').scrollIntoView({ block: 'center' })); await page.waitForTimeout(300);
    if (tampa) ach('alta', 'enviar', 'Botão de enviar coberto por outro elemento: ' + tampa);
    await page.click('#send'); await page.waitForTimeout(700); const e = await page.locator('#cErr').isVisible() ? await page.locator('#cErr').textContent() : ''; return e; };
  await shot('inicio'); await geral('início');

  if (P === 1) {
    await page.click('#bigBtn'); await page.waitForTimeout(300); await shot('letra-grande'); await geral('letra grande');
    const t1 = Date.now(); await addItens(2); R.tempos.toque_ms = Date.now() - t1;
    await page.fill('#cNome', 'Cida'); const e = await enviar(); if (e) ach('média', 'enviar', 'Erro inesperado: ' + e);
    await shot('fim');
  }
  if ([2, 5, 9, 11, 12].includes(P)) {
    const toques0 = Date.now(); await addItens(P === 5 ? 3 : 1); passo('pôs itens');
    if (await page.locator('#bagBtn').isVisible()) { await page.click('#bagBtn'); await page.waitForTimeout(500); }
    await shot('sacola');
    let e = await enviar(); if (!/nome/i.test(e)) ach('média', 'enviar sem nome', 'Não pediu o nome: ' + e);
    await page.fill('#cNome', 'Teste QA');
    if (P === 5) { await page.selectOption('#cPag', 'Dinheiro'); if (!(await page.locator('#lTroco').isVisible())) ach('alta', 'troco', 'Campo de troco não apareceu ao escolher Dinheiro'); await page.fill('#cTroco', '100'); }
    if (P === 12) { const s = await page.textContent('#status'); passo('status às 23h40: ' + s); if (/aberto/i.test(s) && !/fechad|abre/i.test(s)) ach('alta', 'status', 'Mostra aberto às 23h40: ' + s); }
    await shot('form'); await geral('formulário');
    e = await enviar(); if (e) ach('alta', 'enviar', 'Erro ao enviar com tudo preenchido: ' + e);
    R.tempos.pedido_ms = Date.now() - toques0;
    if (!R.wa.length) ach('alta', 'enviar', 'Botão não abriu o WhatsApp');
    else { const m = R.wa.at(-1); if (P === 5 && !/troco para R\$\s?100/.test(m)) ach('alta', 'troco', 'Mensagem sem "troco para R$ 100"'); if (P === 12 && !/agendado/.test(m)) ach('média', 'agendado', 'Mensagem fora do horário sem aviso de agendado'); if (!/#\w{3,}/.test(m)) ach('média', 'mensagem', 'Mensagem sem código do pedido'); }
    await shot('enviado');
  }
  if (P === 6) {
    await addItens(1); await page.click('#mEnt'); await page.waitForTimeout(300);
    const opts2 = await page.$$eval('#cBairro option', o => o.map(x => x.textContent)); passo('bairros: ' + opts2.join(' / '));
    if (opts2.length > 1) await page.selectOption('#cBairro', { index: opts2.length - 1 });
    if (await page.isVisible('#cBairroTx').catch(() => false)) { passo('taxa única: ' + await page.textContent('#taxaUnica')); await page.fill('#cBairroTx', 'Bairro novo'); }
    await page.fill('#cNome', 'Kelly'); let e = await enviar(); if (!/endere/i.test(e)) ach('média', 'entrega sem endereço', 'Não pediu endereço: ' + e);
    await page.fill('#cEnd', 'Rua Teste, 10'); e = await enviar(); passo('envio entrega: ' + (e || 'ok'));
    if (/mínimo/i.test(e)) { passo('bloqueou pelo mínimo (esperado)'); await addItens(6); e = await enviar(); }
    await shot('entrega'); await geral('entrega');
    if (R.wa.length && !/Bairro:/.test(R.wa.at(-1))) ach('alta', 'mensagem', 'Pedido de entrega sem bairro');
  }
  if (P === 3 && !(await page.locator('[data-go="encomendas"]').count())) {
    // Aba Encomendas só aparece com itens de encomenda cadastrados. Sem ela, a mãe procura "bolo" na busca e pede pelo cardápio.
    passo('aba Encomendas desligada (sem itens de encomenda cadastrados): pedindo bolo pela busca');
    if (await page.locator('#busca').count()) { await page.fill('#busca', 'bolo'); await page.waitForTimeout(500); }
    const n = await page.locator('#menu .item:visible').count(); passo('itens achados com "bolo": ' + n);
    if (!n) { const v = await page.locator('#menu .vazio').count(); await shot('busca-vazia'); if (!v) ach('média', 'busca', 'Busca sem resultado e sem orientação pro cliente'); else ach('baixa', 'busca', 'Sem bolo no cardápio nem aba Encomendas: a cliente só vê "manda no WhatsApp"'); }
    else { await addItens(1); await page.fill('#cNome', 'Renata'); await page.fill('#cObs', 'Pra Véspera de Natal, 24/12'); await shot('bolo-busca'); await geral('busca bolo'); const e = await enviar(); if (e) ach('alta', 'enviar', 'Erro ao enviar: ' + e); if (!R.wa.length) ach('alta', 'enviar', 'Pedido do bolo não abriu o WhatsApp'); }
  } else if (P === 3) {
    await page.locator('[data-go="encomendas"]').click(); await page.waitForTimeout(400); await shot('encomendas'); await geral('encomendas');
    const dias = await page.$$eval('#eDia option', o => o.map(x => x.textContent)); if (!dias.some(d => /Natal/.test(d))) ach('alta', 'data', 'Sem opção "Véspera de Natal" nas datas'); else await page.selectOption('#eDia', { label: dias.find(d => /Natal/.test(d)) });
    await page.click('#bAdd'); await page.waitForTimeout(300); await page.fill('#eNome', 'Renata');
    await page.locator('#eSend').scrollIntoViewIfNeeded(); await page.click('#eSend'); await page.waitForTimeout(600);
    const e = await page.locator('#eErr').isVisible() ? await page.locator('#eErr').textContent() : ''; if (e) passo('erro encomenda: ' + e);
    await shot('encomenda-fim'); if (!R.wa.length) ach('alta', 'encomenda', 'Encomenda não abriu o WhatsApp ' + e); else if (!/Sinal|50%/i.test(R.wa.at(-1))) ach('média', 'encomenda', 'Mensagem sem o sinal de 50%');
  }
  if (P === 4) {
    await addItens(2); await page.fill('#cNome', 'Zé'); const e = await enviar(); if (e || !R.wa.length) ach('alta', 'enviar', 'Pedido não saiu com 3G ruim ' + e);
    await shot('3g');
  }
  if (P === 7) {
    await shot('pedidos'); const msg = '*Pedido #A1B2 · Maria Maria Padaria*\n2× Pão francês · R$ 2,00\n\n🏪 Retirar no balcão · 08:30\nPagamento: Dinheiro · troco para R$ 50,00\n*Total: R$ 2,00*\nNome: Teste QA';
    await page.fill('#pdTxt', msg); await page.click('#pdAdd'); await page.waitForTimeout(500); await shot('fila'); await geral('pedidos');
    const card = await page.locator('#pdList').innerText(); if (!/A1B2/.test(card)) ach('alta', 'colar pedido', 'Pedido colado não virou cartão com o código');
    const btns = await page.$$eval('#pdList button', b => b.map(x => x.textContent.trim())); passo('botões do cartão: ' + btns.join(' | '));
    const ac = page.locator('#pdList button', { hasText: /Aceitar/i }).first(); if (await ac.count()) { await ac.click(); await page.waitForTimeout(500); await shot('aceito'); }
    await page.locator('[data-go="comanda"]').click().catch(() => {}); await page.waitForTimeout(400); await shot('comanda'); await geral('comanda');
  }
  if (P === 8) { await shot('dono'); await geral('dono'); const t = await page.locator('#tab-dono').innerText(); passo('painel: ' + t.slice(0, 300).replace(/\n+/g, ' · ')); }
  if (P === 10) {
    const a = await page.evaluate(() => { const o = []; document.querySelectorAll('button,a,input,select,textarea').forEach(e => { if (e.closest('[hidden]')) return; const nm = (e.getAttribute('aria-label') || e.textContent || e.title || (e.labels && e.labels[0] && e.labels[0].textContent) || e.placeholder || '').trim(); if (!nm) o.push(e.outerHTML.slice(0, 80)); }); const imgs = [...document.querySelectorAll('img:not([alt])')].length; return { semNome: o.slice(0, 8), imgs, h1: document.querySelectorAll('h1').length }; });
    if (a.semNome.length) ach('média', 'leitor de tela', 'Controles sem nome: ' + a.semNome.join(' || '));
    if (!a.h1) passo('sem <h1> na página'); if (a.imgs) ach('baixa', 'leitor de tela', a.imgs + ' imagens sem alt');
    for (let i = 0; i < 6; i++) await page.keyboard.press('Tab'); const foco = await page.evaluate(() => { const e = document.activeElement; const s = getComputedStyle(e); return e.tagName + ':' + (e.getAttribute('aria-label') || e.textContent).trim().slice(0, 20) + ' outline=' + s.outlineStyle + '/' + s.boxShadow.slice(0, 20); }); passo('foco após 6 Tabs: ' + foco);
    if (/outline=none\/none/.test(foco)) ach('média', 'teclado', 'Foco do teclado invisível: ' + foco);
    await shot('foco');
  }
  if (P === 11) { await page.locator('[data-go="fidelidade"]').click(); await page.waitForTimeout(400); await shot('fiel'); await geral('fidelidade'); }
  R.consoleErr = [...new Set(R.consoleErr)]; if (R.consoleErr.length) ach('alta', 'console', R.consoleErr.slice(0, 3).join(' | '));
  await browser.close();
  fs.writeFileSync(`${OUT}/resultado.json`, JSON.stringify(R, null, 1));
  console.log(JSON.stringify(R, null, 1));
  process.exit(R.achados.some(a => a.grav !== 'baixa') ? 1 : 0);
})().catch(e => { console.error('FALHA DO ROTEIRO', e.message); fs.writeFileSync(`${OUT}/resultado.json`, JSON.stringify({ ...R, falhaRoteiro: e.message }, null, 1)); process.exit(2); });
