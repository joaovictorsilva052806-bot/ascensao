// Abrir o app no celular sem trabalho à toa (16/12, Lighthouse no celular: desempenho 65/68, LCP 5,3 s, bloqueio 380 ms).
// 1) Abertura (a Torre): o timer de reserva contava 2 s a partir do FIM do carregamento. No celular lento a animação da Torre
//    já tinha acabado antes do script terminar (ninguém ouviu o animationend) e o app, pronto, ficava coberto mais 2 s.
//    Agora conta do 1º quadro da abertura (s._t0, gravado pelo script inline do tools/base.html): passou de 2 s, sai na hora.
// 2) Logo depois de abrir, o tools/noite.js fazia um 2º render() inteiro só para a linha do Sistema pegar o embrulho dele.
//    Era a maior tarefa depois do carregamento. Agora reescreve só a linha (typeSys) e a régua dos painéis (hxRegua).
// Antes da mudança: 6 de 11 falhavam. Sem navegador. Rode com: node qa/abertura-leve.test.js
const fs=require('fs'),path=require('path'),vm=require('vm');
const ROOT=path.join(__dirname,'..');const ler=f=>fs.readFileSync(path.join(ROOT,f),'utf8');
const res=[];const ok=(n,c,d)=>{res.push([n,!!c]);console.log((c?'PASS ':'FAIL ')+n+(c||!d?'':' · '+d));};

// ---- 1) abertura: roda a função v13Splash de verdade num DOM de mentira ----
const v13=ler('tools/v13.js');const ini=v13.indexOf('function v13Splash(){');const fimF=v13.indexOf('\nfunction ',ini+10);
const fonte=ini>=0&&fimF>ini?v13.slice(ini,fimF):'';
ok('tools/v13.js tem a função da abertura',!!fonte);
function abertura({t0,agora}){
  const timers=[];const s={_t0:t0,isConnected:true,classList:{add(){}},addEventListener(){},querySelector(){return {addEventListener(){}};},remove(){}};
  if(t0===undefined)delete s._t0;
  const ctx={document:{getElementById:id=>id==='v13Splash'?s:null,body:{classList:{add(){},remove(){}}}},
    performance:{now:()=>agora},setTimeout:(f,ms)=>{timers.push(ms);return timers.length;}};
  vm.runInNewContext(fonte+'\n;v13Splash();',ctx);return timers[0];}
if(fonte){
  const lento=abertura({t0:100,agora:4100});
  ok('celular lento (script acabou 4 s depois da abertura): a abertura sai na hora',lento!=null&&lento<=50,'timer de '+lento+' ms');
  const rapido=abertura({t0:100,agora:300});
  ok('celular rápido: a Torre continua com os ~2 s dela',rapido>=1700&&rapido<=2000,'timer de '+rapido+' ms');
  const semMarca=abertura({t0:undefined,agora:300});
  ok('sem a marca do 1º quadro (página velha em cache): reserva de 2 s como antes',semMarca===2000,'timer de '+semMarca+' ms');
}
for(const pg of ['index.html','comecar/index.html']){const t=ler(pg);
  ok(pg+': a abertura marca o 1º quadro antes de animar',/s\._t0=performance\.now\(\);s\.className="v13go"/.test(t));}

// ---- 2) depois de abrir: o embrulho do sysLine do noite.js não redesenha o app inteiro ----
const noite=ler('tools/noite.js');const a=noite.indexOf('setTimeout(()=>{if(typeof sysLine!=="function")return;');
const b=a>=0?noite.indexOf('},0);',a):-1;const bloco=a>=0&&b>a?noite.slice(a,b+5):'';
ok('tools/noite.js tem o embrulho do sysLine',!!bloco);
if(bloco){
  const ev={render:0,typed:[],regua:0};const el={id:'sysLine'};let tarefa=null;
  const ctx={setTimeout:f=>{tarefa=f;},sysLine:()=>'Bom dia. Suas missões libera às 9h.',ntFreeMs:()=>0,
    document:{querySelector:q=>q===".zapc:not(.done)"?{}:null},$:id=>id==='sysLine'?el:null,
    render:()=>{ev.render++;},typeSys:(e,t)=>{ev.typed.push([e,t]);},hxRegua:()=>{ev.regua++;}};
  vm.runInNewContext(bloco,ctx);if(tarefa)tarefa();
  ok('o passe depois de abrir não chama um 2º render() inteiro',ev.render===0,ev.render+' render()');
  ok('a linha do Sistema é reescrita com o embrulho (desafio relâmpago)',ev.typed.length===1&&ev.typed[0][0]===el&&/desafio relâmpago/.test(ev.typed[0][1]),JSON.stringify(ev.typed.map(x=>x[1])));
  ok('a régua dos painéis remontados volta no mesmo passe',ev.regua===1,ev.regua+' vezes');
}
ok('tools/holo.js entrega a régua (hxRegua) para o noite.js',/\nlet hxRegua=\(\)=>\{\};/.test(ler('tools/holo.js'))&&/\nhxRegua=hxDeco;/.test(ler('tools/holo.js')));

const f=res.filter(x=>!x[1]).length;console.log(`${res.length-f}/${res.length} PASS`);process.exit(f?1:0);
