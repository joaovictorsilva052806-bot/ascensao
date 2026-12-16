// LAB 37: a "casca" do servidor (lab37/server/Code.gs) rodando contra uma PLANILHA GOOGLE SIMULADA, sem navegador.
// Antes: Code.gs nunca tinha rodado em lugar nenhum (só o núcleo era testado, com um banco de mentira em memória).
// Aqui o arquivo real do servidor + o núcleo real rodam como rodam no Apps Script (mesmo escopo global), e os serviços
// do Google (planilha, propriedades, trava, e-mail, hash) são imitações que erram do lado ruim de propósito:
//  - célula SEM formato texto transforma "0123" em número, "2026-12-13" em data e "=x" em fórmula quebrada;
//  - escrever fora das linhas que existem dá erro; linha nova nasce sem formato;
//  - no modo "pessimista", até em célula de texto um "=" inicial vira fórmula e um "'" inicial some.
// É SIMULAÇÃO: prova a lógica do Code.gs, não substitui o 1º teste com a planilha de verdade (passos em lab37/DIVISAO.md).
// Rode com: node qa/lab37-servidor.test.js
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto');
const raiz=path.join(__dirname,'..','lab37');
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x!==undefined&&!c?' · '+JSON.stringify(x):''));

const a_leituras={n:0}; // quantas vezes alguma aba foi lida INTEIRA (getDataRange)
function mundo(modo,linhasIniciais){
  const sheets={},props={},caixa=[],trava={pega:0,solta:0},cache=new Map();a_leituras.n=0;
  class Aba{
    constructor(nome){this.nome=nome;this.max=linhasIniciais;this.cols=26;this.c=[];this.congeladas=0}
    cel(r,c){const l=this.c[r-1]||(this.c[r-1]=[]);return l[c-1]||(l[c-1]={v:'',f:''})}
    getMaxRows(){return this.max}
    setFrozenRows(n){this.congeladas=n}
    grava(r,c,val){const x=this.cel(r,c);let v=val;
      if(typeof v==='string'){
        const texto=x.f==='@';
        if((!texto||modo==='pessimista')&&v[0]==='=')v='#ERROR!';
        else if((!texto||modo==='pessimista')&&v[0]==="'")v=v.slice(1);
        else if(!texto&&/^[+-]?\d+(\.\d+)?$/.test(v))v=Number(v);
        else if(!texto&&/^\d{4}-\d\d-\d\d$/.test(v))v=new Date(v+'T12:00:00-03:00');
        else if(!texto&&/^[+-]/.test(v))v='#NAME?';}
      if(String(v).length>50000)throw new Error('célula passa de 50 mil caracteres');
      x.v=v}
    getRange(r,c,nr,nc){nr=nr||1;nc=nc||1;const a=this;
      if(r<1||c<1||r+nr-1>a.max||c+nc-1>a.cols)throw new Error('intervalo fora dos limites da aba '+a.nome+' (linha '+r+' de '+a.max+')');
      return{setNumberFormat(f){for(let i=0;i<nr;i++)for(let j=0;j<nc;j++)a.cel(r+i,c+j).f=f;return this},
        setValues(m){if(m.length!==nr||m.some(l=>l.length!==nc))throw new Error('setValues com tamanho diferente do intervalo');
          for(let i=0;i<nr;i++)for(let j=0;j<nc;j++)a.grava(r+i,c+j,m[i][j]);return this},
        getValues(){const o=[];for(let i=0;i<nr;i++){o.push([]);for(let j=0;j<nc;j++)o[i].push(a.cel(r+i,c+j).v)}return o},
        createTextFinder(txt){const q={inteira:false,caixa:false};a.buscas=(a.buscas||0)+1; // imita o TextFinder do Apps Script (conta quantas buscas a aba recebeu)
          return{matchEntireCell(b){q.inteira=b;return this},matchCase(b){q.caixa=b;return this},
            findNext(){for(let i=0;i<nr;i++)for(let j=0;j<nc;j++){let v=String(a.cel(r+i,c+j).v),t=String(txt);if(!q.caixa){v=v.toLowerCase();t=t.toLowerCase()}
              if(q.inteira?v===t:v.includes(t))return{getRow:()=>r+i,getColumn:()=>c+j}}return null}}}}}
    getLastRow(){let lr=0;this.c.forEach((l,i)=>(l||[]).forEach(x=>{if(x&&x.v!=='')lr=i+1}));return lr}
    getDataRange(){a_leituras.n++;let lr=1,lc=1;this.c.forEach((l,i)=>(l||[]).forEach((x,j)=>{if(x&&x.v!==''){lr=Math.max(lr,i+1);lc=Math.max(lc,j+1)}}));return this.getRange(1,1,lr,lc)}
    deleteRow(r){if(r<1||r>this.max)throw new Error('linha fora dos limites');if(this.max-this.congeladas<=1)throw new Error('não dá para apagar todas as linhas não congeladas');
      while(this.c.length<r)this.c.push([]);this.c.splice(r-1,1);this.max--}
    insertRowsAfter(depois,n){if(depois<1||depois>this.max)throw new Error('linha fora dos limites');
      while(this.c.length<depois)this.c.push([]);for(let i=0;i<n;i++)this.c.splice(depois,0,[]);this.max+=n} // linha nova nasce SEM formato
    todas(){const o=[];this.c.forEach((l,i)=>(l||[]).forEach((x,j)=>{if(x&&x.v!=='')o.push({r:i+1,c:j+1,v:x.v,f:x.f})}));return o}
    linha(r){return (this.c[r-1]||[]).map(x=>x?x.v:'')}
  }
  const ss={getSheetByName:n=>sheets[n]||null,insertSheet:n=>(sheets[n]=new Aba(n))};
  const g={console:{error(){},log(){}},JSON,Math,Date,String,Number,Array,Object,parseInt,
    SpreadsheetApp:{getActiveSpreadsheet:()=>modo==='avulso'?null:ss, // projeto avulso: não há planilha "ativa"
      openById:id=>{if(modo!=='avulso')throw new Error('openById no projeto da planilha');if(id!==props.PLANILHA)throw new Error('planilha errada: '+id);return ss}},
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>k in props?props[k]:null,setProperty:(k,v)=>{props[k]=String(v)}})},
    LockService:{getScriptLock:()=>({waitLock(){trava.pega++},releaseLock(){trava.solta++}})},
    CacheService:{getScriptCache:()=>({get:k=>cache.has(k)?cache.get(k):null,put:(k,v)=>{cache.set(k,String(v))},remove:k=>{cache.delete(k)}})},
    MailApp:{sendEmail:(para,assunto,corpo)=>caixa.push({para,assunto,corpo})},
    ContentService:{MimeType:{JSON:'json'},createTextOutput:t=>({t,setMimeType(){return this},getContent(){return this.t}})},
    Utilities:{DigestAlgorithm:{SHA_256:'sha256'},Charset:{UTF_8:'utf8'},getUuid:()=>crypto.randomUUID(),
      computeDigest:(alg,txt)=>Array.from(crypto.createHash('sha256').update(String(txt),'utf8').digest()).map(b=>b>127?b-256:b), // bytes com sinal, como no Apps Script
      base64EncodeWebSafe:b=>Buffer.from(b.map(x=>x&255)).toString('base64').replace(/\+/g,'-').replace(/\//g,'_'),
      formatDate:(d,tz,f)=>{if(f!=='yyyy-MM-dd')throw new Error('formato não imitado');return new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(d)}}};
  vm.createContext(g); // no Apps Script todos os arquivos dividem o mesmo escopo global: nucleo.gs + Code.gs
  if(modo==='avulso')vm.runInContext(require(path.join(raiz,'server','juntar.js'))('avulso'),g,{filename:'avulso.gs'}); // o arquivo único que vai colado no projeto avulso
  else{vm.runInContext(fs.readFileSync(path.join(raiz,'nucleo.js'),'utf8'),g,{filename:'nucleo.gs'});
    vm.runInContext(fs.readFileSync(path.join(raiz,'server','Code.gs'),'utf8'),g,{filename:'Code.gs'})}
  const post=d=>JSON.parse(g.doPost({postData:{contents:typeof d==='string'?d:JSON.stringify(d)}}).getContent()); // cada pedido abre a planilha do zero, como no servidor
  return{post,g,sheets,props,caixa,trava,cache};
}

function roteiro(modo){
  const T=n=>'['+modo+'] '+n,M=mundo(modo,6),{post,sheets,props,caixa}=M; // abas nascem com só 6 linhas: obriga o servidor a abrir espaço
  props.ADMINS='Dono@Exemplo.com, dudu.admin@exemplo.com';if(modo==='avulso')props.PLANILHA='id-da-planilha';
  const hoje=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const entrar=email=>{caixa.length=0;post({acao:'equipe.pedir',email});const m=caixa[0]&&caixa[0].corpo.match(/\b\d{6}\b/);return{r:post({acao:'equipe.entrar',email,codigo:m&&m[0]}),codigo:m&&m[0]}};
  const tudo=()=>JSON.stringify(Object.keys(sheets).map(n=>sheets[n].todas().map(x=>x.v)));

  ok(T('planilha vazia: o 1º pedido cria a aba com cabeçalho e responde'),post({acao:'config'}).ok===true&&sheets.config.linha(1).join()==='k,v');
  ok(T('doGet responde sem abrir dado nenhum'),JSON.parse(M.g.doGet().getContent()).ok===true);
  const fora=post({acao:'equipe.pedir',email:'curioso@exemplo.com'});
  ok(T('e-mail de fora: resposta igual, nenhum e-mail, nenhuma linha gravada'),fora.ok===true&&caixa.length===0&&(!sheets.falhas||sheets.falhas.todas().length<=3),fora);
  const dono=entrar('dono@exemplo.com');
  ok(T('dono (e-mail da propriedade ADMINS, com maiúscula) recebe o código por e-mail e entra como admin'),dono.r.ok===true&&dono.r.eu.papel==='admin'&&caixa[0].para==='dono@exemplo.com',dono.r);
  ok(T('o sal do hash nasce sozinho nas Propriedades e não vai para a planilha'),typeof props.SAL==='string'&&props.SAL.length>=60&&!tudo().includes(props.SAL));
  ok(T('nem o código do e-mail nem o token da sessão ficam em claro na planilha'),!tudo().includes(dono.codigo)&&!tudo().includes(dono.r.token));
  ok(T('admin cadastra o professor'),post({acao:'admin.equipe',token:dono.r.token,email:'dudu@exemplo.com',nome:'Dudu',papel:'professor'}).ok===true);
  const prof=entrar('dudu@exemplo.com');
  ok(T('professor entra em outro pedido (a sessão está na planilha, não na memória)'),prof.r.ok===true&&prof.r.eu.papel==='professor'&&post({acao:'equipe.painel',token:prof.r.token}).ok===true,prof.r);

  // 12 alunos numa aba que nasceu com 6 linhas: o servidor abre espaço sozinho e nada se perde
  const al=[];for(let i=0;i<12;i++)al.push(post({acao:'equipe.aluno.criar',token:prof.r.token,nome:i===3?"='Zeca":'Aluno'+i,turma:i%2?'2026-12-13':'0123',autorizado:true}));
  let painel=post({acao:'equipe.painel',token:prof.r.token});
  ok(T('12 alunos criados numa aba de 6 linhas: todos guardados'),al.every(a=>a.ok)&&painel.alunos.length===12&&sheets.alunos.getMaxRows()>=13,[sheets.alunos.getMaxRows(),painel.alunos.length]);
  ok(T('turma "0123" e turma "2026-12-13" voltam como texto (não viram número nem data)'),painel.alunos.filter(a=>a.turma==='0123').length===6&&painel.alunos.filter(a=>a.turma==='2026-12-13').length===6,painel.alunos.map(a=>a.turma));
  ok(T('nome que começava com = e apóstrofo chega limpo'),painel.alunos.some(a=>a.nome==='Zeca'),painel.alunos.map(a=>a.nome));

  // aluno entra, treina, o professor vê
  const s0=post({acao:'aluno.entrar',codigo:al[0].codigo}),s5=post({acao:'aluno.entrar',codigo:al[5].codigo});
  const P={nome:'Aluno0',nivel:2,obj:'Trabalho',xp:120,feitos:[hoje],acertos:2,falas:[{d:hoje,p:80},{d:hoje,p:60}],dificeis:{through:3},cefr:'B1'};
  ok(T('aluno entra com o código e sobe o progresso'),s0.ok===true&&s0.progresso===null&&post({acao:'aluno.sync',token:s0.token,progresso:P}).ok===true,s0);
  painel=post({acao:'equipe.painel',token:prof.r.token});const a0=painel.alunos.find(a=>a.id===al[0].aluno.id);
  ok(T('painel lê da planilha: semana, ofensiva, pronúncia e a data do último acesso como data'),a0.r.semana===1&&a0.r.ofensiva===1&&a0.r.pronuncia===70&&a0.r.xp===120&&a0.visto===hoje&&a0.criado===hoje,a0);
  ok(T('progresso menor não apaga o maior'),post({acao:'aluno.sync',token:s0.token,progresso:Object.assign({},P,{xp:5,feitos:[]})}).progresso.xp===120);

  // progresso grande: 3 células, cada uma dentro do limite da planilha (a imitação recusa célula acima de 50 mil)
  const G=Object.assign({},P,{nome:'Aluno5',xp:9,deck:{}});for(let i=0;i<1500;i++)G.deck['=palavra '+i]={pt:"-tradução '"+i,cx:i%4,due:hoje};
  const sg=post({acao:'aluno.sync',token:s5.token,progresso:G});
  ok(T('progresso de 100 mil caracteres cabe (3 células) e volta inteiro'),sg.ok===true&&JSON.stringify(post({acao:'aluno.entrar',codigo:al[5].codigo}).progresso)===JSON.stringify(G),sg);

  // o dono mexe na planilha à mão: apaga o conteúdo de uma linha no meio. As outras não podem trocar de dono.
  const A=sheets.alunos,lin=id=>{for(let r=2;r<=A.getMaxRows();r++)if(String(A.linha(r)[0])===id)return r;return 0};
  const r2=lin(al[2].aluno.id);A.c[r2-1]=[];
  const antes=id=>JSON.stringify(A.linha(lin(id)));const a7=antes(al[7].aluno.id),a9=antes(al[9].aluno.id);
  ok(T('linha apagada à mão: aluno some da turma, os outros 11 seguem'),post({acao:'equipe.painel',token:prof.r.token}).alunos.length===11);
  const des=post({acao:'equipe.aluno.ativo',token:prof.r.token,id:al[8].aluno.id,ativo:false}),l8=A.linha(lin(al[8].aluno.id));
  ok(T('desativar o aluno depois do buraco grava na linha DELE e não encosta nos vizinhos'),des.ok===true&&String(l8[4])==='0'&&antes(al[7].aluno.id)===a7&&antes(al[9].aluno.id)===a9,l8);
  const novo=post({acao:'equipe.aluno.criar',token:prof.r.token,nome:'Depois',turma:'T',autorizado:true});
  ok(T('aluno criado depois do buraco não cai em cima de ninguém'),novo.ok===true&&post({acao:'equipe.painel',token:prof.r.token}).alunos.length===12&&antes(al[9].aluno.id)===a9&&antes(al[11].aluno.id).includes('Aluno11'));

  // apagar linhas (sessões): código novo derruba os 2 aparelhos daquele aluno e mais nenhum
  const s0b=post({acao:'aluno.entrar',codigo:al[0].codigo}),nc=post({acao:'equipe.aluno.codigo',token:prof.r.token,id:al[0].aluno.id});
  ok(T('código novo: as 2 sessões do aluno caem, a do colega e a do professor continuam'),nc.ok===true&&post({acao:'aluno.sync',token:s0.token}).erro==='sessao'&&post({acao:'aluno.sync',token:s0b.token}).erro==='sessao'&&
    post({acao:'aluno.sync',token:s5.token}).ok===true&&post({acao:'equipe.painel',token:prof.r.token}).ok===true);
  ok(T('...e o código novo entra com o progresso guardado'),(x=>x.ok&&x.progresso.xp===120)(post({acao:'aluno.entrar',codigo:nc.codigo})));
  for(let i=0;i<5;i++)post({acao:'aluno.entrar',codigo:al[4].codigo.slice(0,4)+'AAAAA'+(i+2)});
  ok(T('5 erros travam só aquele aluno, e a trava está na planilha (vale no pedido seguinte)'),post({acao:'aluno.entrar',codigo:al[4].codigo}).erro==='travado'&&post({acao:'aluno.entrar',codigo:al[6].codigo}).ok===true);

  // planilha criada por uma versão mais antiga (aba progresso sem as colunas novas): o cabeçalho é completado, o dado fica
  const Pg=sheets.progresso;Pg.cel(1,4).v='';Pg.cel(1,5).v='';
  const dep=post({acao:'aluno.entrar',codigo:al[5].codigo});
  ok(T('aba antiga sem as colunas novas: cabeçalho completado e progresso intacto'),Pg.linha(1).join()===M.g.ABAS.progresso.join()&&JSON.stringify(dep.progresso)===JSON.stringify(G));

  // ajustes do admin e planos do professor passam pela planilha
  post({acao:'admin.config',token:dono.r.token,config:{professor:'Dudu',whatsappProfessor:'+55 (37) 99999-0000',metaGuildaSemana:'40'}});
  post({acao:'equipe.planos',token:prof.r.token,planos:[{nome:'Guilda',preco:'R$ 149/mês',inclui:'=tudo'}]});
  const cfg=post({acao:'config'}).config;
  ok(T('ajustes e planos gravados na planilha voltam certos (telefone com zeros, meta como número)'),cfg.professor==='Dudu'&&cfg.whatsappProfessor==='5537999990000'&&cfg.metaGuildaSemana===40&&cfg.planos[0].preco==='R$ 149/mês'&&cfg.planos[0].inclui==='tudo',cfg);

  // turma grande (16/12): sincronizar não relê a planilha inteira; ranking vem do cache de 2 min; missão inventada não conta
  const tk=post({acao:'aluno.entrar',codigo:al[7].codigo});post({acao:'aluno.sync',token:tk.token,progresso:G}); // 1ª sincronia monta o ranking
  a_leituras.n=0;const bs=sheets.progresso.buscas||0;
  const s2=post({acao:'aluno.sync',token:tk.token,progresso:G});
  ok(T('sincronia com o ranking em cache: nenhuma aba lida inteira, só buscas de uma linha'),s2.ok===true&&a_leituras.n===0&&(sheets.progresso.buscas||0)>bs&&Array.isArray(s2.guilda)&&s2.guilda.length>0,[a_leituras.n,s2.erro]);
  const fake=Object.assign({},G,{xp:G.xp+1,feitos:G.feitos.concat(['2099-01-01','2099-01-02','x','x',hoje,hoje,hoje])});
  post({acao:'aluno.sync',token:tk.token,progresso:fake});M.cache.clear();
  const pn=post({acao:'equipe.painel',token:dono.r.token}),eu7=pn.alunos.find(a=>a.id===al[7].aluno.id);
  ok(T('missão no futuro, repetida ou sem data não conta no ranking nem no painel'),eu7&&eu7.r.missoes===new Set(G.feitos.filter(d=>/^\d{4}-\d\d-\d\d$/.test(d)&&d<=hoje).concat([hoje])).size,eu7&&eu7.r);
  const grande=Object.assign({},G,{xp:G.xp+2,deck:{}});for(let i=0;i<1700;i++)grande.deck['palavra '+i+' '+'x'.repeat(20)]={pt:'tradução '+i+' '+'y'.repeat(20),cx:1,due:hoje};
  const gj=JSON.stringify(grande).length,sgr=post({acao:'aluno.sync',token:tk.token,progresso:grande});
  const volta=post({acao:'aluno.entrar',codigo:al[7].codigo});
  ok(T('progresso grande (mais de 3 células) cabe: até 6 pedaços de 45 mil, e volta inteiro'),gj>3*45000&&gj<6*45000&&sgr.ok===true&&Object.keys(volta.progresso.deck).length===1700,[gj,sgr.erro]);

  // erros não deixam a trava presa nem derrubam o servidor
  ok(T('pedido que não é JSON: resposta de erro limpa'),post('isto não é json').erro==='servidor'&&post('null').erro==='servidor');
  ok(T('pedido gigante é recusado antes de abrir a planilha'),post(JSON.stringify({acao:'config',x:'y'.repeat(200001)})).erro==='grande');
  ok(T('ação desconhecida é recusada'),post({acao:'apagar.tudo'}).erro==='acao');
  ok(T('toda trava pega foi solta'),M.trava.pega>0&&M.trava.pega===M.trava.solta,M.trava);

  // nada do que foi gravado virou número, data ou fórmula quebrada; toda célula escrita está em formato texto
  const cel=[];Object.keys(sheets).forEach(n=>sheets[n].todas().forEach(x=>cel.push(Object.assign({aba:n},x))));
  const ruins=cel.filter(x=>typeof x.v!=='string'||x.v==='#ERROR!'||x.v==='#NAME?'||x.f!=='@');
  ok(T('toda célula gravada é texto, em formato texto, sem fórmula'),cel.length>100&&ruins.length===0,ruins.slice(0,3));
  ok(T('as 7 abas existem com o cabeçalho certo'),['alunos','progresso','sessoes','equipe','codigos','falhas','config'].every(n=>sheets[n]&&sheets[n].linha(1).join()===M.g.ABAS[n].join()),Object.keys(sheets));
}
// autorização mínima: no projeto da planilha o servidor só pede ESTA planilha e o envio de e-mail; o avulso pede as planilhas, mas só abre a da propriedade PLANILHA
(function(){
  const casca=fs.readFileSync(path.join(raiz,'server','Code.gs'),'utf8'),nuc=fs.readFileSync(path.join(raiz,'nucleo.js'),'utf8');
  const largos=/openById|openByUrl|DriveApp|UrlFetchApp|GmailApp|DocumentApp|ScriptApp|SpreadsheetApp\.(create|open)/;
  const reserva='SpreadsheetApp.getActiveSpreadsheet()||SpreadsheetApp.openById(PropertiesService.getScriptProperties().getProperty("PLANILHA"))';
  ok('Code.gs abre com @OnlyCurrentDoc e nada no servidor pede acesso além da planilha e do e-mail (openById só como reserva do projeto avulso)',casca.startsWith('/** @OnlyCurrentDoc */\n')&&casca.split(reserva).length===2&&!largos.test(casca.split(reserva).join(''))&&!largos.test(nuc));
  const av=require(path.join(raiz,'server','juntar.js'))('avulso');
  ok('arquivo do projeto avulso não cita OnlyCurrentDoc em lugar nenhum (o Apps Script lê a palavra até em comentário e corta a permissão)',!/OnlyCurrentDoc/.test(av)&&av.includes(reserva));
  const junto=require(path.join(raiz,'server','juntar.js'))(),g2={console};vm.createContext(g2);
  let sobe=false;try{vm.runInContext(junto,g2,{filename:'colado.gs'});sobe=typeof g2.doPost==='function'&&typeof g2.doGet==='function'&&typeof g2.ABAS==='object'}catch(e){sobe=String(e)}
  ok('arquivo único de colar (server/juntar.js): abre com @OnlyCurrentDoc, traz núcleo e casca e carrega sem erro',junto.startsWith('/** @OnlyCurrentDoc */\n')&&junto.includes(nuc)&&sobe===true,sobe);
})();
try{roteiro('texto-protege');roteiro('pessimista');roteiro('avulso')}catch(e){ok('o teste chegou até o fim (parou depois de '+R.length+' checagens)',false,String(e&&e.stack||e).split('\n').slice(0,3).join(' | '))}
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log(`\n${R.length-f}/${R.length} PASS`);process.exit(f?1:0);
