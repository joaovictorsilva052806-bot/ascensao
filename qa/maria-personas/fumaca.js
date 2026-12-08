// Fumaça de hora em hora do app Maria Maria (roda junto com a persona em .github/workflows/qa-maria-personas.yml).
// Em ~20 s confere os 4 fluxos que dão dinheiro ou que o Sandro pediu: pedido de retirada, entrega R$ 8 para qualquer
// bairro, chave Pix (CNPJ) com Copiar e comanda com "Café coado" de R$ 3 como 1º botão. Também confere o cache do app.
// Nunca envia nada: todo link wa.me/WhatsApp é interceptado e abortado. Sem dado de cliente: nome e endereço de teste.
// Uso: node qa/maria-personas/fumaca.js [URL]   (padrão: localhost:8000) · saída 0 = ok, 1 = algo quebrou (lista no stdout)
const { chromium, devices } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:8000/cardapio/maria-maria/';
const F = [], ok = (n, c, x) => { console.log((c ? 'ok   ' : 'FALHA ') + n + (c || !x ? '' : ' · ' + String(x).slice(0, 200))); if (!c) F.push(n) };
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...devices['iPhone 13'], locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
  const wa = [];
  await ctx.route(/wa\.me|whatsapp/i, r => { wa.push(decodeURIComponent((r.request().url().split('text=')[1] || '').replace(/\+/g, ' '))); r.abort() });
  await ctx.addInitScript(() => { window.__cp = []; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: t => { window.__cp.push(t); return Promise.resolve() } }, configurable: true }) } catch (e) { }
    const o = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (/wa\.me/.test(this.href)) { window.__wa = (window.__wa || []).concat(decodeURIComponent((this.href.split('text=')[1] || '').replace(/\+/g, ' '))); return } return o.apply(this, arguments) } });
  const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message));
  const W = (t = 300) => p.waitForTimeout(t);
  const center = async s => p.evaluate(s => { const e = document.querySelector(s); e && e.scrollIntoView({ block: 'center' }) }, s);
  const last = async () => (await p.evaluate(() => (window.__wa || []).slice(-1)[0])) || wa.slice(-1)[0] || '';
  try {
    const sw = await (await ctx.request.get(BASE + 'sw.js')).text();
    ok('service worker no ar (' + ((sw.match(/mm-v\d+/) || [])[0] || '?') + ')', /mm-v\d+/.test(sw));
    await p.goto(BASE, { waitUntil: 'load', timeout: 60000 }); await W(800);
    // 1) pedido de retirada com café coado
    const add = p.locator('#menu .item').filter({ has: p.locator('.t b', { hasText: /^Café coado$/ }) }).locator('.add');
    ok('cardápio tem "Café coado"', await add.count() === 1);
    if (await add.count()) { await add.evaluate(e => e.scrollIntoView({ block: 'center' })); await add.click(); await W() }
    await p.fill('#cNome', 'Teste QA'); await center('#send'); await p.click('#send'); await W();
    const m1 = await last();
    ok('pedido de retirada sai com código e total', /Pedido #[A-Z0-9]{4}/.test(m1) && /Total: R\$ 3,00/.test(m1), m1 || await p.textContent('#cErr'));
    // 2) entrega R$ 8 para qualquer bairro
    await p.goto(BASE + '?q=' + Date.now(), { waitUntil: 'load' }); await W(500);
    if (await add.count()) { await add.evaluate(e => e.scrollIntoView({ block: 'center' })); await add.click(); await W() }
    await center('#mEnt'); await p.click('#mEnt'); await W();
    ok('entrega mostra R$ 8,00 para qualquer bairro', /R\$ 8,00 para qualquer bairro/.test(await p.textContent('#taxaUnica').catch(() => '')));
    await p.fill('#cNome', 'Teste QA'); await p.fill('#cBairroTx', 'Bairro Teste').catch(() => { }); await p.fill('#cEnd', 'Rua Teste, 1');
    await center('#send'); await p.click('#send'); await W();
    const m2 = await last();
    ok('pedido de entrega soma R$ 8 (total R$ 11,00) e traz o bairro', /Entrega: R\$ 8,00/.test(m2) && /Total: R\$ 11,00/.test(m2) && /Bairro: Bairro Teste/.test(m2), m2 || await p.textContent('#cErr'));
    // 3) Pix: chave CNPJ e Copiar
    ok('chave Pix (CNPJ) aparece com Pix', await p.isVisible('#pixBox') && /26\.969\.109\/0001-25/.test(await p.textContent('#pixBox')));
    await p.click('#pixCp').catch(() => { }); await W();
    ok('Copiar leva o CNPJ', (await p.evaluate(() => window.__cp.slice(-1)[0])) === '26969109000125');
    // 4) comanda: café coado é o 1º botão e soma R$ 3
    await p.goto(BASE + '#comanda', { waitUntil: 'load' }); await W(500);
    await center('#balcao'); await p.click('#balcao'); await W();
    const q1 = p.locator('#quick button').first();
    ok('1º botão da comanda é "Café coado"', /Café coado/.test(await q1.textContent()));
    await q1.click(); await W();
    ok('comanda soma R$ 3,00', /R\$ 3,00/.test(await p.textContent('#comSum')));
    ok('mesas de 1 a 5', (await p.$$eval('#mesas [data-m]', a => a.map(x => x.dataset.m).filter(x => /^Mesa \d/.test(x)))).join(',') === 'Mesa 1,Mesa 2,Mesa 3,Mesa 4,Mesa 5');
  } catch (e) { ok('roteiro rodou até o fim', false, e.message.split('\n')[0]) }
  ok('sem erro de JavaScript na página', !errs.length, errs.join(' | '));
  await b.close();
  console.log(F.length ? `\n${F.length} falha(s)` : '\nTudo ok');
  process.exit(F.length ? 1 : 0);
})();
