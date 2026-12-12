// Ponte · Agenda (server/ponte-agenda.gs): compromissos de hoje da agenda "Ascension" e o Treino seg/qua/sex 19h.
// ANTES: não existia. Testa: só a agenda Ascension (a principal, com cliente, nunca é lida), formato e criarTreino.
// Node puro: node qa/ponte-agenda-gs.test.js
const R=[];const ok=(n,c,x)=>R.push((c?'PASS ':'FAIL ')+n+(x&&!c?' · '+x:''));
const lidas=[],criadas=[],series=[];
const ev=(id,t,h,m,dur,dia)=>{const s=new Date(2026,11,7,h,m),e=new Date(s.getTime()+dur*6e4);return {getId:()=>id,getTitle:()=>t,isAllDayEvent:()=>!!dia,getStartTime:()=>s,getEndTime:()=>e};};
const cal=nome=>({getName:()=>nome,getEvents:(a,b)=>{lidas.push(nome);return [ev('a','Treino',19,0,60),ev('b','Aniversário',0,0,1440,true)];},createEventSeries:(t,i,f,r)=>{series.push({t,i,f,r});}});
let existe=false;
const rec={addWeeklyRule(){return this;},onlyOnWeekdays(d){this.d=d;return this;}};
const CalendarApp={getCalendarsByName:n=>(n==='Ascension'&&existe)?[cal(n)]:[],createCalendar:n=>{criadas.push(n);existe=true;return cal(n);},
  newRecurrence:()=>rec,Weekday:{MONDAY:'SEG',WEDNESDAY:'QUA',FRIDAY:'SEX'}};
const P=require('./ponte-mock')(['ponte-agenda.gs'],{CalendarApp});P.props.ASC_CHAVE='chave-teste-123456';const K='chave-teste-123456';
let r=P.post({k:K,acao:'agenda'});
ok('sem agenda Ascension: lista vazia e aviso, sem criar nada',r.ok&&r.eventos.length===0&&/sem agenda/.test(r.aviso)&&criadas.length===0);
P.ctx.criarTreino();
ok('criarTreino cria a agenda Ascension',criadas[0]==='Ascension');
ok('Treino seg/qua/sex às 19h, 1 hora',series.length===1&&series[0].t==='Treino'&&series[0].i.getHours()===19&&(series[0].f-series[0].i)===36e5&&rec.d.join()==='SEG,QUA,SEX'&&[1,3,5].includes(series[0].i.getDay()));
r=P.post({k:K,acao:'agenda'});
ok('lê só a agenda Ascension',lidas.length===1&&lidas.every(n=>n==='Ascension'));
ok('evento com hora e duração',r.eventos[0].t==='Treino'&&r.eventos[0].h==='19:00'&&r.eventos[0].min===60&&/^a\|/.test(r.eventos[0].id),JSON.stringify(r.eventos[0]));
ok('dia inteiro sem hora',r.eventos[1].h===''&&r.eventos[1].min===0);
P.props.AGENDA_NOME='Outra';ok('AGENDA_NOME troca a agenda lida',P.post({k:K,acao:'agenda'}).eventos.length===0);
ok('sem chave: recusa',P.post({acao:'agenda'}).ok===false);
console.log(R.join('\n'));const f=R.filter(x=>x.startsWith('FAIL')).length;console.log((R.length-f)+'/'+R.length);process.exit(f?1:0);
