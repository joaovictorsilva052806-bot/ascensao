// Carregado com NODE_OPTIONS="--require ./qa/hora/bloqueio.js" no teste de hora em hora (página publicada).
// Garante que NENHUM teste toque em dado real: o navegador não resolve os hosts do Google
// (planilha de sync do JV, Form do ranking, Apps Script). Os mocks dos testes (route.fulfill) seguem funcionando.
const pw = require('playwright');
const REGRA = 'MAP script.google.com 0.0.0.0, MAP script.googleusercontent.com 0.0.0.0, MAP docs.google.com 0.0.0.0, MAP forms.gle 0.0.0.0, MAP sheets.googleapis.com 0.0.0.0';
const BLOQ = /script\.google(usercontent)?\.com|docs\.google\.com|forms\.gle|googleapis\.com\/.*sheets/i;
for (const t of [pw.chromium, pw.webkit, pw.firefox]) {
  if (!t) continue;
  const launch = t.launch.bind(t);
  t.launch = async (o = {}) => {
    o = { ...o, args: [...(o.args || []), '--host-resolver-rules=' + REGRA] };
    const b = await launch(o);
    const nc = b.newContext.bind(b);
    b.newContext = async (...a) => { const c = await nc(...a); await c.route(BLOQ, r => r.abort()); return c; };
    const np = b.newPage.bind(b);
    b.newPage = async (...a) => { const p = await np(...a); await p.route(BLOQ, r => r.abort()); return p; };
    return b;
  };
}
