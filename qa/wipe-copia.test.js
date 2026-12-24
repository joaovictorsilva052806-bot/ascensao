// "Começar do zero": a cópia de segurança tirada antes de apagar não pode se perder.
// Antes: raiz e /comecar/ (mesma origem, mesmo localStorage) gravavam a cópia na MESMA chave asc-wipe-bk: apagar num app
// jogava fora a cópia do outro. E apagar de novo o perfil já vazio (quem volta ao botão sem entender) trocava a cópia boa
// por uma sem nenhum Feito. Agora: /comecar/ = asc-wipe-bk, raiz = asc-wipe-bk-raiz, e cópia sem Feito não sobrescreve a boa.
// Rode com: python3 -m http.server 8000 --bind 127.0.0.1 & node qa/wipe-copia.test.js
const {chromium}=require('playwright');const U=(process.env.QA_URL||'http://localhost:8000')+'/';
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const CFG={version:3,name:'Teste',startDate:'2026-11-20',quests:[{id:'q1',title:'Ler 10 min',xp:10,stat:'mente',main:true}]};
const E=d=>({q:'q1',kind:'full',xp:10,stat:'mente',bonus:0,t:d+'T10:00:00'});
const P=n=>{const log={};for(let i=0;i<n;i++){const d='2026-11-'+String(20+i).padStart(2,'0');log[d]=[E(d)];}
  return {log,extra:{},faith:{},energy:{},mit:{},reviews:{},money:[],rest:{},ach:{a_first:'2026-11-20'},rpg:{cls:{id:'mago',style:'fant',name:'Mago'}},simple:{off:1},velho:'fica'};};
const tem=(s,n)=>{try{const g=JSON.parse(s);for(let i=0;i<n;i++)if(!(g.log||{})['2026-11-'+String(20+i).padStart(2,'0')])return false;return true;}catch(e){return false;}};
(async()=>{const b=await chromium.launch();
const ctx=await b.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
await ctx.route(/fonts\.(googleapis|gstatic)/,r=>r.abort());
const p=await ctx.newPage();const errs=[];await p.clock.install({time:new Date('2026-12-09T10:00:00-03:00')});
p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|ERR_|vibrate/.test(m.text()))errs.push(m.text())});
await p.goto(U+'privacidade/');
await p.evaluate(([c,r,u])=>{for(const [pre,o] of [['ascensao',r],['asc-u',u]]){localStorage.setItem(pre+'-cfg',JSON.stringify(c));localStorage.setItem(pre+'-prog',JSON.stringify(o));localStorage.setItem(pre+'-season','2');localStorage.setItem(pre+'-tele','{"asked":1}');}
  localStorage.setItem('asc-u-perm','1');localStorage.setItem('asc-u-intro','1');localStorage.setItem('asc-d1-qa','1');localStorage.setItem('asc-gate-qa','1');},[CFG,P(5),P(3)]);
const LS=k=>p.evaluate(k=>localStorage.getItem(k),k);
async function apaga(route){await p.goto(U+route);await p.waitForTimeout(1500);
  await p.evaluate(()=>document.getElementById('wipe').click());await p.waitForTimeout(200);
  await Promise.all([p.waitForNavigation({timeout:8000}).catch(()=>{}),p.evaluate(()=>document.getElementById('wipe').click())]);await p.waitForTimeout(1200);}
const copia=async k=>{const s=await LS(k);if(!s)return null;const j=JSON.parse(s);return j.keys;};
// 1) apaga na raiz: a cópia da raiz vai para asc-wipe-bk-raiz, o /comecar/ fica intacto
await apaga('');
let c=await copia('asc-wipe-bk-raiz');
ok('raiz: cópia em asc-wipe-bk-raiz com os 5 dias de Feito',c&&tem(c['ascensao-prog'],5),JSON.stringify(c&&Object.keys(c)));
ok('raiz: cópia guarda o campo antigo (velho)',c&&JSON.parse(c['ascensao-prog']).velho==='fica');
ok('raiz: progresso da raiz apagado',!tem(await LS('ascensao-prog')||'{}',1));
ok('raiz: /comecar/ intacto (3 dias de Feito)',tem(await LS('asc-u-prog'),3));
// 2) apaga no /comecar/: cópia própria; a da raiz continua lá
await apaga('comecar/');
c=await copia('asc-wipe-bk');
ok('/comecar/: cópia em asc-wipe-bk com os 3 dias de Feito',c&&tem(c['asc-u-prog'],3),JSON.stringify(c&&Object.keys(c)));
let cr=await copia('asc-wipe-bk-raiz');
ok('/comecar/: apagar aqui não estraga a cópia da raiz',cr&&tem(cr['ascensao-prog'],5));
// 3) apaga de novo os perfis já vazios: a cópia boa fica
await apaga('comecar/');await apaga('');
c=await copia('asc-wipe-bk');cr=await copia('asc-wipe-bk-raiz');
ok('/comecar/: 2º apagar (vazio) não troca a cópia boa',c&&tem(c['asc-u-prog'],3),JSON.stringify(c&&Object.keys(c)));
ok('raiz: 2º apagar (vazio) não troca a cópia boa',cr&&tem(cr['ascensao-prog'],5));
ok('sem erro de console',!errs.length,errs.join(' | '));
await b.close();const f=R.filter(x=>x.startsWith('FAIL'));console.log(R.join('\n'));console.log((R.length-f.length)+'/'+R.length+' PASS');process.exit(f.length?1:0);})();
