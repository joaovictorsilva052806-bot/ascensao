// 1.3 (08/12): na Hoje, Desafios relâmpago, Corpo de hoje, Quadro de missões, Forja e Quebrar correntes viraram linha que abre
// com um toque (tools/simple.js). Os testes que exercitam o CONTEÚDO desses painéis chegam com eles já abertos, como quem tocou
// na linha antes: a memória de "aberto" da sessão (sessionStorage asc-ui-open) é a mesma que o app usa. O dobrar em si é testado
// em qa/v13.test.js.
const pw=require('playwright');
const ABERTOS={zapPanel:"hoje",cpPanel:"hoje",mqPanel:"hoje",chPanel:"hoje",fjCard:"hoje"};
const _l=pw.chromium.launch.bind(pw.chromium);
pw.chromium.launch=async(...a)=>{const b=await _l(...a);const _n=b.newContext.bind(b);
  b.newContext=async(...c)=>{const ctx=await _n(...c);await ctx.addInitScript(o=>{try{if(!sessionStorage.getItem("asc-ui-open"))sessionStorage.setItem("asc-ui-open",JSON.stringify(o));}catch(e){}},ABERTOS);return ctx;};
  return b;};
