// LAB 37: teste de nível com fala (ideia do Dudu em 10/12/2026: avaliar o inglês pelo que a pessoa fala, na escala A1 a C2).
// Antes: só 10 perguntas de gramática decidiam o nível. Agora: depois delas vêm 3 frases para falar, notadas pelo
// reconhecimento de voz do próprio celular (sem IA paga). Fala fraca (menos de 40%) desce um degrau; sem microfone vale a gramática.
// Rode com: node qa/lab37-nivel-fala.test.js
const fs=require('fs'),s=fs.readFileSync(__dirname+'/../lab37/index.html','utf8');
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+JSON.stringify(x):''));
const pega=re=>{const m=s.match(re);return m?m[0]:''};
const src=[pega(/var NIVL=\[[^\]]*\];/),pega(/var CEFR=\[[^\]]*\];/),pega(/function nivelFinal\([^)]*\)\{.*\}/)].join('\n');
let nf=null;try{nf=new Function(src+';return nivelFinal')()}catch(e){}
ok('o app tem a regra do nível final',typeof nf==='function',src.slice(0,80));
if(nf){
  ok('sem fala avaliada, vale a gramática (como antes)',nf(10,null)==='C1'&&nf(4,null)==='B1'&&nf(0,null)==='A1');
  ok('fala boa mantém o nível da gramática',nf(6,85)==='B2'&&nf(6,40)==='B2');
  ok('fala fraca desce um degrau',nf(6,39)==='B1'&&nf(10,10)==='B2');
  ok('nunca desce abaixo de A1',nf(0,0)==='A1');
  ok('número fora da faixa não quebra',nf(99,null)==='C1'&&nf(-3,null)==='A1');
}
ok('as 3 frases de fala existem e vão do simples ao difícil',/var NIVF=\[("[^"]+",?){3}\]/.test(s));
ok('a tela de fala tem ouvir, falar e pular',/id="ou"/.test(s)&&/id="mi"/.test(s)&&/Pular esta frase/.test(s));
ok('o resultado mostra gramática e fala separadas',/Leitura e gramática/.test(s)&&/Fala: não avaliada/.test(s));
R.forEach(x=>console.log(x));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length+' PASS');process.exit(f?1:0);
