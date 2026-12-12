// Carrega server/ponte.gs + os arquivos pedidos num "Apps Script" de mentira (Node puro, sem navegador nem Google).
// Uso: const P=require('./ponte-mock')(['ponte-saude.gs'],{hoje:'2026-12-07',agenda:{...},planilha:[[...]]});
const fs=require('fs'),path=require('path'),vm=require('vm');
module.exports=function(arquivos,op={}){const props={},hoje=op.hoje||'2026-12-07';
  const ctx={console,JSON,Math,Date,Object,String,Number,Array,parseFloat,isFinite,
    PropertiesService:{getScriptProperties:()=>({getProperty:k=>k in props?props[k]:null,setProperty:(k,v)=>{props[k]=String(v);}})},
    ContentService:{MimeType:{JSON:'json'},createTextOutput:t=>({t,setMimeType(){return this;}})},
    LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},
    Session:{getScriptTimeZone:()=>'America/Sao_Paulo'},
    Utilities:{getUuid:()=>'u'+Math.random().toString(36).slice(2)+'-'+Math.random().toString(36).slice(2),
      formatDate:(d,tz,f)=>{const p=n=>String(n).padStart(2,'0');if(f==='yyyy-MM-dd')return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate());if(f==='HH:mm')return p(d.getHours())+':'+p(d.getMinutes());return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+' '+p(d.getHours())+':'+p(d.getMinutes());}},
    Logger:{log(){}},CalendarApp:op.CalendarApp,SpreadsheetApp:op.SpreadsheetApp};
  vm.createContext(ctx);
  for(const f of ['ponte.gs'].concat(arquivos))vm.runInContext(fs.readFileSync(path.join(__dirname,'..','server',f),'utf8'),ctx,{filename:f});
  vm.runInContext('pt_hoje_=function(){return '+JSON.stringify(hoje)+';};',ctx);
  const post=b=>JSON.parse(ctx.doPost({postData:{contents:JSON.stringify(b)}}).t);
  return {ctx,props,post,get:()=>JSON.parse(ctx.doGet().t)};};
